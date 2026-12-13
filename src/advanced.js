'use strict';

const finite = n => Number.isFinite(n) ? n : null;
const mean = a => a.length ? a.reduce((s,n)=>s+n,0)/a.length : null;
const sum = a => a.reduce((s,n)=>s+n,0);
const pct = (a,b) => b ? (a/b-1)*100 : null;
function ema(a,p){if(a.length<p)return null;let x=mean(a.slice(0,p));const k=2/(p+1);for(let i=p;i<a.length;i++)x=a[i]*k+x*(1-k);return x;}
function sma(a,p){return a.length>=p?mean(a.slice(-p)):null;}
function rsi(a,p){if(a.length<=p)return null;let g=0,l=0;for(let i=1;i<=p;i++){const d=a[i]-a[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=p;l/=p;for(let i=p+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;}return l===0?(g===0?50:100):100-100/(1+g/l);}
function tr(c,i){const h=+c[i][2],l=+c[i][3],pc=+c[i-1][4];return Math.max(h-l,Math.abs(h-pc),Math.abs(l-pc));}
function atr(c,p=14){if(c.length<=p)return null;return mean(c.slice(-p).map((_,j)=>tr(c,c.length-p+j)));}
function stdev(a){const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)));}
function rollingHighest(a,p){return a.length>=p?Math.max(...a.slice(-p)):null;}
function rollingLowest(a,p){return a.length>=p?Math.min(...a.slice(-p)):null;}
function adx(c,p=14){
  if(c.length<2*p+1)return {adx:null,plus:null,minus:null};
  const trs=[],pdm=[],mdm=[];
  for(let i=1;i<c.length;i++){const up=+c[i][2]-+c[i-1][2],dn=+c[i-1][3]-+c[i][3];trs.push(tr(c,i));pdm.push(up>dn&&up>0?up:0);mdm.push(dn>up&&dn>0?dn:0);}
  let smoothTr=sum(trs.slice(0,p)),smoothPlus=sum(pdm.slice(0,p)),smoothMinus=sum(mdm.slice(0,p));
  const dxValues=[];let plus=null,minus=null;
  for(let i=p-1;i<trs.length;i++){
    if(i>=p){smoothTr=smoothTr-smoothTr/p+trs[i];smoothPlus=smoothPlus-smoothPlus/p+pdm[i];smoothMinus=smoothMinus-smoothMinus/p+mdm[i];}
    plus=smoothTr?100*smoothPlus/smoothTr:0;minus=smoothTr?100*smoothMinus/smoothTr:0;
    dxValues.push(plus+minus?100*Math.abs(plus-minus)/(plus+minus):0);
  }
  if(dxValues.length<p)return {adx:null,plus,minus};
  let current=mean(dxValues.slice(0,p));
  for(let i=p;i<dxValues.length;i++)current=(current*(p-1)+dxValues[i])/p;
  return {adx:current,plus,minus};
}
function macd(a){const fast=emaSeries(a,12),slow=emaSeries(a,26),line=a.map((_,i)=>fast[i]===null||slow[i]===null?null:fast[i]-slow[i]);const valid=line.filter(Number.isFinite),sig=ema(valid,9);return {line:line.at(-1),signal:sig,hist:sig===null||line.at(-1)===null?null:line.at(-1)-sig};}
function emaSeries(a,p){const out=Array(a.length).fill(null);if(a.length<p)return out;let x=mean(a.slice(0,p));out[p-1]=x;const k=2/(p+1);for(let i=p;i<a.length;i++){x=a[i]*k+x*(1-k);out[i]=x;}return out;}
function moneyFlowIndex(c,p=14){if(c.length<=p)return null;let pos=0,neg=0;for(let i=c.length-p;i<c.length;i++){const tp=(+c[i][2]+ +c[i][3]+ +c[i][4])/3,prev=(+c[i-1][2]+ +c[i-1][3]+ +c[i-1][4])/3,flow=tp*Number(c[i][5]);if(tp>prev)pos+=flow;else if(tp<prev)neg+=flow;}return neg===0?(pos===0?50:100):100-100/(1+pos/neg);}
function orderBookMetrics(book){const empty={spreadPct:null,midPrice:null,microPrice:null,imbalance5:null,imbalance10:null,imbalance20:null,bidDepth20:null,askDepth20:null,depthRatio:null,topLevelImbalance:null};if(!book?.bids?.length||!book?.asks?.length)return empty;const bids=book.bids.map(x=>[+x[0],+x[1]]),asks=book.asks.map(x=>[+x[0],+x[1]]),bb=bids[0][0],ba=asks[0][0],mid=(bb+ba)/2,depth=(arr,n)=>sum(arr.slice(0,n).map(x=>x[0]*x[1])),imb=n=>{const b=depth(bids,n),a=depth(asks,n);return b+a?(b-a)/(b+a):null;},b1=bids[0][1],a1=asks[0][1];return {spreadPct:mid?(ba-bb)/mid*100:null,midPrice:mid,microPrice:(ba*b1+bb*a1)/(b1+a1),imbalance5:imb(5),imbalance10:imb(10),imbalance20:imb(20),bidDepth20:depth(bids,20),askDepth20:depth(asks,20),depthRatio:depth(asks,20)?depth(bids,20)/depth(asks,20):null,topLevelImbalance:b1+a1?(b1-a1)/(b1+a1):null};}
function advancedAnalysis(candles, book){
  const c=candles.filter(x=>Array.isArray(x)&&x.length>=6&&[1,2,3,4,5].every(i=>Number.isFinite(Number(x[i]))));
  const close=c.map(x=>+x[4]),high=c.map(x=>+x[2]),low=c.map(x=>+x[3]),vol=c.map(x=>+x[5]),last=c.at(-1),prev=c.at(-2),cl=close.at(-1),a14=atr(c,14),a20=atr(c,20),bbMid=sma(close,20),bbSd=c.length>=20?stdev(close.slice(-20)):null,bbU=bbMid===null||bbSd===null?null:bbMid+2*bbSd,bbL=bbMid===null||bbSd===null?null:bbMid-2*bbSd,mac=macd(close),ad=adx(c),obvSeries=[];let obv=0;for(let i=0;i<c.length;i++){if(i)obv+=close[i]>close[i-1]?vol[i]:close[i]<close[i-1]?-vol[i]:0;obvSeries.push(obv);}
  const typical=c.map(x=>(+x[2]+ +x[3]+ +x[4])/3),vwap20=c.length>=20?sum(c.slice(-20).map((x,i)=>typical.at(-20+i)*vol.at(-20+i)))/(sum(vol.slice(-20))||1):null;
  let mfv=0,vol20=0;for(const x of c.slice(-20)){const h=+x[2],l=+x[3],clo=+x[4],v=+x[5],mfm=h===l?0:((clo-l)-(h-clo))/(h-l);mfv+=mfm*v;vol20+=v;}
  const range=last?+last[2]- +last[3]:null,body=last?Math.abs(+last[4]- +last[1]):null,upper=last?+last[2]-Math.max(+last[1],+last[4]):null,lower=last?Math.min(+last[1],+last[4])- +last[3]:null,prevBody=prev?Math.abs(+prev[4]- +prev[1]):null;
  const kWindow=c.slice(-14),kLo=kWindow.length===14?Math.min(...kWindow.map(x=>+x[3])):null,kHi=kWindow.length===14?Math.max(...kWindow.map(x=>+x[2])):null,stochK=kHi!==null&&kHi!==kLo?(cl-kLo)/(kHi-kLo)*100:null;
  const roc=n=>close.length>n?pct(cl,close.at(-n-1)):null;
  const ret20=close.slice(-21).slice(1).map((x,i)=>Math.log(x/close.slice(-21)[i]));
  const volSma=sma(vol,20), dollarVol=c.length>=20?mean(c.slice(-20).map(x=>+x[4]*+x[5])):null;
  const candlePct=n=>range&&cl?100*n/range:null, closeLoc=range?(+last[4]- +last[3])/range:null;
  const engulfBull=!!(prev&&+last[4]>+last[1]&&+prev[4]<+prev[1]&&+last[1]<=+prev[4]&&+last[4]>=+prev[1]);
  const engulfBear=!!(prev&&+last[4]<+last[1]&&+prev[4]>+prev[1]&&+last[1]>=+prev[4]&&+last[4]<=+prev[1]);
  const inside=!!(prev&&+last[2]<=+prev[2]&&+last[3]>=+prev[3]);
  const groups=[
    ['روند',[
      ['sma20','میانگین ساده ۲۰',sma(close,20),'قیمت'],['sma50','میانگین ساده ۵۰',sma(close,50),'قیمت'],['sma100','میانگین ساده ۱۰۰',sma(close,100),'قیمت'],['ema9','میانگین نمایی ۹',ema(close,9),'قیمت'],['ema21','میانگین نمایی ۲۱',ema(close,21),'قیمت'],['priceVsSma20Pct','فاصله قیمت از SMA20',bbMid===null?null:pct(cl,bbMid),'درصد'],['ema21SlopePct','شیب EMA21 در ۵ کندل',close.length>=26?pct(ema(close,21),ema(close.slice(0,-5),21)):null,'درصد'],['adx14','قدرت روند ADX14',ad.adx,'شاخص'],['plusDI14','شاخص +DI14',ad.plus,'شاخص'],['minusDI14','شاخص -DI14',ad.minus,'شاخص']]],
    ['مومنتوم',[
      ['rsi7','RSI7',rsi(close,7),'شاخص'],['rsi14','RSI14',rsi(close,14),'شاخص'],['rsi21','RSI21',rsi(close,21),'شاخص'],['roc5','بازده ۵ کندل',roc(5),'درصد'],['roc10','بازده ۱۰ کندل',roc(10),'درصد'],['roc20','بازده ۲۰ کندل',roc(20),'درصد'],['macd','خط MACD',mac.line,'قیمت'],['macdSignal','خط سیگنال MACD',mac.signal,'قیمت'],['macdHistogram','هیستوگرام MACD',mac.hist,'قیمت'],['stochasticK14','استوکاستیک %K14',stochK,'شاخص']]],
    ['نوسان',[
      ['atr14','ATR14',a14,'قیمت'],['atrPct','ATR14 نسبت به قیمت',cl?a14/cl*100:null,'درصد'],['bbUpper20','باند بالایی بولینگر',bbU,'قیمت'],['bbLower20','باند پایینی بولینگر',bbL,'قیمت'],['bbWidthPct','عرض باند بولینگر',bbMid?((bbU-bbL)/bbMid*100):null,'درصد'],['bbPercentB','موقعیت قیمت در باند',bbU!==bbL?(cl-bbL)/(bbU-bbL):null,'نسبت'],['realizedVol20','نوسان تحقق‌یافته ۲۰ کندل',ret20.length===20?stdev(ret20)*Math.sqrt(20)*100:null,'درصد'],['donchianHigh20','سقف دونچیان ۲۰',rollingHighest(high,20),'قیمت'],['donchianLow20','کف دونچیان ۲۰',rollingLowest(low,20),'قیمت'],['rangePct','دامنه کندل جاری',cl?range/cl*100:null,'درصد']]],
    ['حجم',[
      ['volumeSma20','میانگین حجم ۲۰',volSma,'حجم'],['volumeRatio20','نسبت حجم به میانگین ۲۰',volSma?vol.at(-1)/volSma:null,'نسبت'],['obv','حجم تعادلی OBV',obv,'حجم تجمعی'],['obvChange5','تغییر OBV طی ۵ کندل',obvSeries.length>=6?obvSeries.at(-1)-obvSeries.at(-6):null,'حجم'],['vwap20','VWAP20',vwap20,'قیمت'],['cmf20','چایکین مانی فلو ۲۰',vol20?mfv/vol20:null,'نسبت'],['mfi14','شاخص جریان پول MFI14',moneyFlowIndex(c,14),'شاخص'],['volumeRoc5','تغییر حجم نسبت به ۵ کندل',vol.length>5&&vol.at(-6)!==0?pct(vol.at(-1),vol.at(-6)):null,'درصد'],['averageDollarVolume20','میانگین ارزش معامله ۲۰',dollarVol,'ارز مظنه'],['accumulationDistribution','انباشت/توزیع تجمعی',mfv,'حجم وزنی']]],
    ['ساختار کندل',[
      ['bodyPct','درصد بدنه کندل',candlePct(body),'درصد'],['upperWickPct','درصد سایه بالایی',candlePct(upper),'درصد'],['lowerWickPct','درصد سایه پایینی',candlePct(lower),'درصد'],['closeLocation','موقعیت بسته‌شدن در دامنه',closeLoc,'نسبت'],['gapPct','گپ نسبت به بسته‌شدن قبلی',prev?pct(+last[1],+prev[4]):null,'درصد'],['isDoji','کندل دوجی',range&&body/range<=0.1?1:0,'بله/خیر'],['bullishEngulfing','الگوی پوشای صعودی',engulfBull?1:0,'بله/خیر'],['bearishEngulfing','الگوی پوشای نزولی',engulfBear?1:0,'بله/خیر'],['insideBar','کندل داخلی',inside?1:0,'بله/خیر'],['pinBar','پین‌بار با سایه غالب',range&&Math.max(upper,lower)/range>=0.65?1:0,'بله/خیر']]],
    ['دفتر سفارش',(()=>{const b=orderBookMetrics(book);return [['spreadPct','اسپرد دفتر سفارش',b.spreadPct,'درصد'],['midPrice','قیمت میانی',b.midPrice,'قیمت'],['microPrice','قیمت میکروساختار',b.microPrice,'قیمت'],['imbalance5','عدم‌تعادل ارزش ۵ سطح',b.imbalance5,'نسبت'],['imbalance10','عدم‌تعادل ارزش ۱۰ سطح',b.imbalance10,'نسبت'],['imbalance20','عدم‌تعادل ارزش ۲۰ سطح',b.imbalance20,'نسبت'],['bidDepth20','عمق خرید ۲۰ سطح',b.bidDepth20,'ارز مظنه'],['askDepth20','عمق فروش ۲۰ سطح',b.askDepth20,'ارز مظنه'],['depthRatio','نسبت عمق خرید به فروش',b.depthRatio,'نسبت'],['topLevelImbalance','عدم‌تعادل بهترین قیمت‌ها',b.topLevelImbalance,'نسبت']];})()]
  ];
  const metrics=groups.flatMap(([group,items])=>items.map(([id,label,value,unit])=>({id,label,group,value:finite(value),unit,available:Number.isFinite(value)})));
  return {symbol:null,candleCount:c.length,metrics,availableCount:metrics.filter(x=>x.available).length,groups:groups.map(x=>x[0]),note:'این شاخص‌ها توصیفی و مبتنی بر داده ورودی‌اند؛ سیگنال قطعی یا احتمال سود نیستند.'};
}
module.exports={advancedAnalysis,orderBookMetrics,ema,rsi,atr,adx};
