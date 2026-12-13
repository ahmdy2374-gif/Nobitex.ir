'use strict';
const { decisionEngine, normalize } = require('./decision');

function mean(xs) { return xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : null; }
function summarize(trades, initialCapital, finalCapital, equityCurve) {
  const wins=trades.filter(t=>t.netPnl>0), losses=trades.filter(t=>t.netPnl<0);
  const grossProfit=wins.reduce((s,t)=>s+t.netPnl,0), grossLoss=Math.abs(losses.reduce((s,t)=>s+t.netPnl,0));
  let peak=initialCapital,maxDrawdown=0;
  for(const p of equityCurve){peak=Math.max(peak,p.equity);if(peak>0)maxDrawdown=Math.max(maxDrawdown,(peak-p.equity)/peak);}
  return {tradeCount:trades.length,wins:wins.length,losses:losses.length,winRate:trades.length?wins.length/trades.length:null,initialCapital,finalCapital,netPnl:finalCapital-initialCapital,netReturn:finalCapital/initialCapital-1,profitFactor:grossLoss?grossProfit/grossLoss:grossProfit?null:0,grossProfit,grossLoss,averageTrade:trades.length?mean(trades.map(t=>t.netPnl)):null,maxDrawdown,averageBarsHeld:trades.length?mean(trades.map(t=>t.barsHeld)):null,feesPaid:trades.reduce((s,t)=>s+t.entryFee+t.exitFee,0)};
}
function runWindow(candles, options, startIndex, endIndex) {
  const fee=options.feeBps/10000, slip=options.slippageBps/10000;
  let cash=options.initialCapital, position=null, skippedGapSignals=0, signals=0;
  const trades=[],equityCurve=[];
  function closeTrade(i,rawPrice,reason,isTarget=false,gapFill=false){
    const exitPrice=rawPrice*(isTarget?1:1-slip),proceeds=position.qty*exitPrice,exitFee=proceeds*fee;
    const netPnl=proceeds-exitFee-position.entryCost-position.entryFee;cash+=proceeds-exitFee;
    trades.push({entryTime:Number(candles[position.entryIndex][0]),exitTime:Number(candles[i][0]),entryPrice:position.entryPrice,exitPrice,stopPrice:position.stopPrice,targetPrice:position.targetPrice,quantity:position.qty,barsHeld:i-position.entryIndex,exitReason:reason,grossPnl:(exitPrice-position.entryPrice)*position.qty,entryFee:position.entryFee,exitFee,netPnl,returnPct:netPnl/(position.entryCost+position.entryFee),gapFill:!!gapFill});
    position=null;
  }
  for(let i=Math.max(startIndex,100);i<=endIndex;i++){
    const row=candles[i],open=+row[1],high=+row[2],low=+row[3],close=+row[4];let closed=false;
    if(position){
      if(open<=position.stopPrice){closeTrade(i,open,'حد ضرر؛ گپ نزولی',false,true);closed=true;}
      else if(low<=position.stopPrice&&high>=position.targetPrice){closeTrade(i,position.stopPrice,'حد ضرر؛ برخورد هم‌زمان');closed=true;}
      else if(low<=position.stopPrice){closeTrade(i,position.stopPrice,'حد ضرر');closed=true;}
      else if(high>=position.targetPrice){closeTrade(i,position.targetPrice,'حد سود',true);closed=true;}
      else {
        const assessment=decisionEngine(candles.slice(0,i),{capital:Math.max(cash,1),riskPct:options.riskPct});
        if(assessment.status==='ok'&&Number.isFinite(assessment.metrics.ema20)&&+candles[i-1][4]<assessment.metrics.ema20){closeTrade(i,open,'ابطال روند؛ بسته‌شدن زیر EMA20');closed=true;}
      }
    }
    if(!position&&!closed){
      const assessment=decisionEngine(candles.slice(0,i),{capital:cash,riskPct:options.riskPct});
      if(assessment.status==='ok'&&assessment.action==='LONG_SETUP'){
        signals++;
        const atr=assessment.metrics.atr14,prevClose=+candles[i-1][4];
        if(open>prevClose+0.5*atr){skippedGapSignals++;}
        else {
          const entryPrice=open*(1+slip),stopDistance=1.5*atr,stopPrice=entryPrice-stopDistance;
          const riskBudget=cash*options.riskPct/100,qtyByRisk=riskBudget/stopDistance,qtyByCash=cash/(entryPrice*(1+fee)),qty=Math.min(qtyByRisk,qtyByCash);
          if(stopPrice>0&&Number.isFinite(qty)&&qty>0){const entryCost=qty*entryPrice,entryFee=entryCost*fee;cash-=entryCost+entryFee;position={entryIndex:i,entryPrice,qty,entryCost,entryFee,stopPrice,targetPrice:entryPrice+3*atr};}
        }
      }
    }
    equityCurve.push({time:Number(row[0]),equity:cash+(position?position.qty*close:0)});
  }
  if(position){closeTrade(endIndex,+candles[endIndex][4],'پایان بازه آزمون');if(equityCurve.length)equityCurve[equityCurve.length-1].equity=cash;}
  return {trades,equityCurve,summary:summarize(trades,options.initialCapital,cash,equityCurve),signals,skippedGapSignals};
}
function decisionBacktest(rows,input={}){
  const candles=normalize(rows).sort((a,b)=>+a[0]-+b[0]);
  const options={initialCapital:Number(input.initialCapital??1000),riskPct:Number(input.riskPct??1),feeBps:Number(input.feeBps??10),slippageBps:Number(input.slippageBps??5)};
  if(candles.length<180)return{status:'insufficient',error:'برای آزمون تصمیم‌یار حداقل ۱۸۰ کندل تأییدشده لازم است.',candleCount:candles.length};
  if(!(options.initialCapital>0)||!(options.riskPct>0&&options.riskPct<=5)||!(options.feeBps>=0&&options.feeBps<=200)||!(options.slippageBps>=0&&options.slippageBps<=200))return{status:'invalid',error:'پارامترهای آزمون تصمیم‌یار خارج از محدوده مجاز هستند.'};
  const splitIndex=Math.floor(candles.length*.7);
  const all=runWindow(candles,options,100,candles.length-1),outOfSample=runWindow(candles,options,splitIndex,candles.length-1);
  const warmupEnd=Math.floor(candles.length*.5),testLength=Math.floor((candles.length-warmupEnd)/3),folds=[];
  for(let f=0;f<3;f++){const start=warmupEnd+f*testLength,end=f===2?candles.length-1:start+testLength-1;const r=runWindow(candles,options,start,end);folds.push({fold:f+1,testCandles:end-start+1,testStart:+candles[start][0],testEnd:+candles[end][0],signals:r.signals,skippedGapSignals:r.skippedGapSignals,...r.summary});}
  const sorted=folds.map(f=>f.netReturn).sort((a,b)=>a-b),medianFoldReturn=sorted.length%2?sorted[1]:((sorted[0]+sorted[1])/2);
  return {status:'ok',strategy:'decision-engine-long-only-v1',symbol:input.symbol||null,timeframe:input.timeframe||null,candleCount:candles.length,split:{trainingCandles:splitIndex,outOfSampleCandles:candles.length-splitIndex,method:'chronological 70/30; fixed rules; no parameter fitting'},assumptions:['در هر کندل فقط داده‌های بسته‌شده تا کندل قبلی برای تولید سیگنال استفاده می‌شود؛ اجرا در بازشدن کندل بعدی است.','ورود فقط وقتی انجام می‌شود که هر ۶ شرط تصمیم‌یار تأیید و هیچ عامل بازدارنده‌ای فعال نباشد.','حد ضرر ۱٫۵ برابر ATR14 و هدف ۳ برابر ATR14 است؛ نسبت سود به ریسک ۲ به ۱.','اگر قیمت بازشدن با گپ صعودی بیش از ۰٫۵ ATR بالاتر از بسته‌شدن کندل سیگنال باشد، ورود به‌عنوان تعقیب قیمت رد می‌شود.','خروج با حد ضرر، حد سود، یا بسته‌شدن کندل زیر EMA20 در ارزیابی کندل بعدی انجام می‌شود.','کارمزد و لغزش روی ورود و خروج اعمال می‌شوند؛ funding، مالیات، spread واقعی و partial fills لحاظ نشده‌اند.','این شبیه‌سازی فقط خرید نقدی است و سفارش واقعی ارسال نمی‌کند.'],all:{...all.summary,signals:all.signals,skippedGapSignals:all.skippedGapSignals,trades:all.trades.slice(-50)},outOfSample:{...outOfSample.summary,signals:outOfSample.signals,skippedGapSignals:outOfSample.skippedGapSignals,trades:outOfSample.trades.slice(-50)},walkForward:{foldCount:folds.length,positiveFolds:folds.filter(f=>f.netReturn>0).length,medianFoldReturn,folds}};
}
module.exports={decisionBacktest};
