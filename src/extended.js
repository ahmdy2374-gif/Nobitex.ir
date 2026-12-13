'use strict';
const finite = n => Number.isFinite(n) ? n : null;
const mean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : null;
const sum = a => a.reduce((s,x)=>s+x,0);
const pct = (a,b) => Number.isFinite(a)&&Number.isFinite(b)&&b!==0 ? (a/b-1)*100 : null;
const std = a => {const m=mean(a);return m===null?null:Math.sqrt(mean(a.map(x=>(x-m)**2)));};
const sma = (a,p) => a.length>=p?mean(a.slice(-p)):null;
function ema(a,p){if(a.length<p)return null;let v=mean(a.slice(0,p));const k=2/(p+1);for(let i=p;i<a.length;i++)v=a[i]*k+v*(1-k);return v;}
function regression(a){if(a.length<2)return {slope:null,r2:null};const n=a.length,xm=(n-1)/2,ym=mean(a);let cov=0,vx=0,vy=0;for(let i=0;i<n;i++){cov+=(i-xm)*(a[i]-ym);vx+=(i-xm)**2;vy+=(a[i]-ym)**2;}const slope=vx?cov/vx:null,r2=vx&&vy?Math.min(1,Math.max(0,cov*cov/(vx*vy))):null;return {slope,r2};}
function tr(c,i){const h=+c[i][2],l=+c[i][3],pc=+c[i-1][4];return Math.max(h-l,Math.abs(h-pc),Math.abs(l-pc));}
function atr(c,p){if(c.length<=p)return null;return mean(c.slice(-p).map((_,j)=>tr(c,c.length-p+j)));}
function corr(a,b){if(a.length!==b.length||a.length<2)return null;const ma=mean(a),mb=mean(b);let cv=0,va=0,vb=0;for(let i=0;i<a.length;i++){cv+=(a[i]-ma)*(b[i]-mb);va+=(a[i]-ma)**2;vb+=(b[i]-mb)**2;}return va&&vb?cv/Math.sqrt(va*vb):null;}
function extendedAnalysis(input, book){
 const c=input.filter(x=>Array.isArray(x)&&x.length>=6&&[1,2,3,4,5].every(i=>Number.isFinite(Number(x[i]))));
 const close=c.map(x=>+x[4]),open=c.map(x=>+x[1]),high=c.map(x=>+x[2]),low=c.map(x=>+x[3]),vol=c.map(x=>+x[5]);
 const last=c.at(-1),cl=close.at(-1),rets=close.slice(1).map((x,i)=>x/close[i]-1),logrets=close.slice(1).map((x,i)=>Math.log(x/close[i]));
 const add=(id,label,value,unit='عدد')=>({id,label,group:'',value:finite(value),unit,available:Number.isFinite(value)});
 const groups=[];
 const push=(name,items)=>{for(const x of items)x.group=name;groups.push({name,items});};
 const ret=n=>close.length>n?pct(cl,close.at(-n-1)):null;
 const recent=rets.slice(-20),sorted=[...recent].sort((a,b)=>a-b),q=(arr,p)=>arr.length?arr[Math.min(arr.length-1,Math.floor((arr.length-1)*p))]:null;
 const peak=[];let mx=-Infinity;for(const x of close.slice(-20)){mx=Math.max(mx,x);peak.push(x/mx-1)}
 const gains=recent.filter(x=>x>0),losses=recent.filter(x=>x<0);
 push('بازده و آمار قیمت',[
 add('logReturn1','بازده لگاریتمی ۱ کندل',logrets.at(-1)*100,'درصد'),add('return3','بازده ۳ کندل',ret(3),'درصد'),add('return7','بازده ۷ کندل',ret(7),'درصد'),add('return15','بازده ۱۵ کندل',ret(15),'درصد'),add('return30','بازده ۳۰ کندل',ret(30),'درصد'),add('maxDrawdown20','بیشترین افت از سقف ۲۰ کندل',peak.length?Math.min(...peak)*100:null,'درصد'),add('positiveCandleRatio20','نسبت کندل‌های مثبت ۲۰',recent.length?recent.filter(x=>x>0).length/recent.length:null,'نسبت'),add('avgPositiveReturn20','میانگین بازده مثبت ۲۰',mean(gains)===null?null:mean(gains)*100,'درصد'),add('avgNegativeReturn20','میانگین بازده منفی ۲۰',mean(losses)===null?null:mean(losses)*100,'درصد'),add('historicalVaR95_20','VaR تاریخی ۹۵٪ بازده ۲۰',sorted.length===20?q(sorted,.05)*100:null,'درصد')
 ]);
 const reg=regression(close.slice(-20)),e9=ema(close,9),e21=ema(close,21),e50=ema(close,50),e12=ema(close,12),e26=ema(close,26),s200=sma(close,200);
 push('روند و ساختار',[
 add('ema12','EMA12',e12,'قیمت'),add('ema26','EMA26',e26,'قیمت'),add('ema55','EMA55',ema(close,55),'قیمت'),add('sma200','SMA200',s200,'قیمت'),add('priceVsEma9Pct','فاصله قیمت از EMA9',pct(cl,e9),'درصد'),add('priceVsEma21Pct','فاصله قیمت از EMA21',pct(cl,e21),'درصد'),add('ema9Ema21SpreadPct','فاصله EMA9 و EMA21',pct(e9,e21),'درصد'),add('ema21Ema50SpreadPct','فاصله EMA21 و EMA50',pct(e21,e50),'درصد'),add('linearSlope20','شیب رگرسیون قیمت ۲۰',reg.slope,'قیمت/کندل'),add('linearR2_20','ضریب تعیین روند ۲۰',reg.r2,'نسبت')
 ]);
 const a7=atr(c,7),a14=atr(c,14),a21=atr(c,21),parkinson= c.length>=20?Math.sqrt(mean(c.slice(-20).map(x=>Math.log((+x[2])/(+x[3]))**2))/(4*Math.log(2))*20)*100:null;
 const downside=recent.filter(x=>x<0),upside=recent.filter(x=>x>0),downDev=downside.length?std(downside)*Math.sqrt(20)*100:null,upDev=upside.length?std(upside)*Math.sqrt(20)*100:null;
 const varCut=sorted.length===20?q(sorted,.05):null,tail=varCut===null?[]:sorted.filter(x=>x<=varCut);
 push('ریسک و نوسان',[
 add('atr7','ATR7',a7,'قیمت'),add('atr21','ATR21',a21,'قیمت'),add('atr7Atr21Ratio','نسبت ATR7 به ATR21',a7&&a21?a7/a21:null,'نسبت'),add('parkinsonVol20','نوسان پارکینسون ۲۰',parkinson,'درصد'),add('garmanKlassVol20','نوسان گارمن-کلاس ۲۰',c.length>=20?Math.sqrt(mean(c.slice(-20).map(x=>0.5*Math.log(+x[2]/+x[3])**2-(2*Math.log(2)-1)*Math.log(+x[4]/+x[1])**2).map(x=>Math.max(0,x)))*20)*100:null,'درصد'),add('downsideDeviation20','انحراف معیار نزولی ۲۰',downDev,'درصد'),add('upsideDeviation20','انحراف معیار صعودی ۲۰',upDev,'درصد'),add('historicalCvar95_20','CVaR تاریخی ۹۵٪',tail.length?mean(tail)*100:null,'درصد'),add('rangeMean20','میانگین دامنه واقعی ۲۰',c.length>=21?mean(c.slice(-20).map((_,j)=>tr(c,c.length-20+j))):null,'قیمت'),add('atr14AtrPct','ATR14 نسبت به قیمت',a14&&cl?a14/cl*100:null,'درصد')
 ]);
 const v5=sma(vol,5),v10=sma(vol,10),v50=sma(vol,50),v20=sma(vol,20),volRecent=vol.slice(-20),volZ=volRecent.length===20&&std(volRecent)?(vol.at(-1)-mean(volRecent))/std(volRecent):null;
 const signed=close.map((x,i)=>i===0?0:(x>close[i-1]?vol[i]:x<close[i-1]?-vol[i]:0));
 const vpReturns=rets.slice(-20),vpVol=vol.slice(-20,-1);
 const dollar=close.map((x,i)=>x*vol[i]);
 push('حجم و جریان معاملات',[
 add('volumeSma5','میانگین حجم ۵',v5,'حجم'),add('volumeSma10','میانگین حجم ۱۰',v10,'حجم'),add('volumeSma50','میانگین حجم ۵۰',v50,'حجم'),add('volumeZScore20','امتیاز Z حجم ۲۰',volZ,'انحراف معیار'),add('signedVolume20','حجم جهت‌دار ۲۰',sum(signed.slice(-20)),'حجم'),add('volumeTrend5v20','نسبت میانگین حجم ۵ به ۲۰',v5&&v20?v5/v20:null,'نسبت'),add('volumePriceCorrelation20','همبستگی حجم و بازده',corr(vpVol,vpReturns),'همبستگی'),add('dollarVolumeSma20','میانگین ارزش معاملات ۲۰',sma(dollar,20),'ارز مظنه'),add('volumeWeightedReturn20','بازده وزن‌دهی‌شده با حجم',vpReturns.length===20&&sum(vol.slice(-20))?sum(vpReturns.map((x,i)=>x*vol.slice(-20)[i]))/sum(vol.slice(-20))*100:null,'درصد'),add('closeLocationVolume20','فشار بسته‌شدن وزن‌دهی‌شده با حجم',c.length>=20&&sum(vol.slice(-20))?sum(c.slice(-20).map(x=>((+x[4]-+x[3])-(+x[2]-+x[4]))/Math.max(1e-12,+x[2]-+x[3])*+x[5]))/sum(vol.slice(-20)):null,'نسبت')
 ]);
 const range=last?+last[2]- +last[3]:null,body=last?Math.abs(+last[4]- +last[1]):null,upW=last?+last[2]-Math.max(+last[1],+last[4]):null,loW=last?Math.min(+last[1],+last[4])- +last[3]:null;
 let streak=0;if(close.length>1){const dir=Math.sign(close.at(-1)-close.at(-2));for(let i=close.length-1;i>0&&Math.sign(close[i]-close[i-1])===dir;i--)streak++;if(dir<0)streak=-streak;}
 const avgRange=c.length>=20?mean(c.slice(-20).map(x=>(+x[2]-+x[3])/Math.max(1e-12,+x[4])*100)):null;
 const gaps=c.slice(-20).slice(1).map((x,i)=>Math.abs(pct(+x[1],+c.slice(-20)[i][4])));
 push('ساختار کندل تکمیلی',[
 add('trueRangeCurrent','دامنه واقعی کندل جاری',c.length>1?tr(c,c.length-1):null,'قیمت'),add('bodyToRangeRatio','نسبت بدنه به دامنه',range?body/range:null,'نسبت'),add('upperWickToBody','نسبت سایه بالا به بدنه',body?upW/body:null,'نسبت'),add('lowerWickToBody','نسبت سایه پایین به بدنه',body?loW/body:null,'نسبت'),add('closeToHighPct','فاصله بسته‌شدن از سقف',cl?pct(+last[4],+last[2]):null,'درصد'),add('closeToLowPct','فاصله بسته‌شدن از کف',cl?pct(+last[4],+last[3]):null,'درصد'),add('directionStreak','طول زنجیره جهت کندل',streak,'کندل'),add('bullishCandleRatio20','نسبت کندل‌های صعودی ۲۰',c.length>=20?c.slice(-20).filter(x=>+x[4]>+x[1]).length/20:null,'نسبت'),add('averageRangePct20','میانگین دامنه درصدی ۲۰',avgRange,'درصد'),add('averageGapPct20','میانگین قدرمطلق گپ ۲۰',gaps.length===19?mean(gaps):null,'درصد')
 ]);
 const bids=(book?.bids||[]).map(x=>[+x[0],+x[1]]).filter(x=>x.every(Number.isFinite)),asks=(book?.asks||[]).map(x=>[+x[0],+x[1]]).filter(x=>x.every(Number.isFinite));
 const notionals=a=>a.map(x=>x[0]*x[1]),bn=notionals(bids),an=notionals(asks),sumN=a=>sum(a),topShare=(a,n)=>sumN(a.slice(0,n))/(sumN(a)||1),slope=a=>a.length>=5?(a.slice(0,5).reduce((s,x,i)=>s+i*x[1],0)/10):null;
 const bestBid=bids[0]?.[0],bestAsk=asks[0]?.[0],mid=bestBid&&bestAsk?(bestBid+bestAsk)/2:null;
 push('میکروساختار دفتر سفارش',[
 add('bidTop5Concentration','تمرکز ارزش ۵ سطح اول خرید',bn.length?topShare(bn,5):null,'نسبت'),add('askTop5Concentration','تمرکز ارزش ۵ سطح اول فروش',an.length?topShare(an,5):null,'نسبت'),add('bidTop5Share20','سهم ۵ سطح اول از عمق خرید ۲۰',bn.length?topShare(bn,20):null,'نسبت'),add('askTop5Share20','سهم ۵ سطح اول از عمق فروش ۲۰',an.length?topShare(an,20):null,'نسبت'),add('bidWeightedPrice20','میانگین موزون قیمت خرید ۲۰',bids.length?sum(bids.slice(0,20).map(x=>x[0]*x[0]*x[1]))/(sum(bids.slice(0,20).map(x=>x[0]*x[1]))||1):null,'قیمت'),add('askWeightedPrice20','میانگین موزون قیمت فروش ۲۰',asks.length?sum(asks.slice(0,20).map(x=>x[0]*x[0]*x[1]))/(sum(asks.slice(0,20).map(x=>x[0]*x[1]))||1):null,'قیمت'),add('bidDistance20Pct','فاصله آخرین خرید از بهترین خرید',mid&&bids.length?Math.abs(pct(bids[Math.min(19,bids.length-1)][0],bestBid)):null,'درصد'),add('askDistance20Pct','فاصله آخرین فروش از بهترین فروش',mid&&asks.length?Math.abs(pct(asks[Math.min(19,asks.length-1)][0],bestAsk)):null,'درصد'),add('bidSizeSlope5','شیب حجم سطوح خرید ۵',slope(bids),'حجم/سطح'),add('askSizeSlope5','شیب حجم سطوح فروش ۵',slope(asks),'حجم/سطح')
 ]);
 const metrics=groups.flatMap(g=>g.items);
 return {metrics,availableCount:metrics.filter(x=>x.available).length,metricCount:metrics.length,groups:groups.map(g=>g.name),candleCount:c.length,note:'شاخص‌ها صرفاً توصیفی و وابسته به کیفیت و کفایت داده ورودی‌اند؛ احتمال سود یا سیگنال قطعی نیستند.'};
}
module.exports={extendedAnalysis,regression,corr};
