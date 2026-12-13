'use strict';
const finite = n => Number.isFinite(n) ? n : null;
const mean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : null;
const sum = a => a.reduce((s,x)=>s+x,0);
const stdev = a => { const m=mean(a); return m===null?null:Math.sqrt(mean(a.map(x=>(x-m)**2))); };
const pct = (a,b) => Number.isFinite(a)&&Number.isFinite(b)&&b!==0 ? (a/b-1)*100 : null;
const sma = (a,p) => a.length>=p?mean(a.slice(-p)):null;
function wma(a,p){if(a.length<p)return null;const x=a.slice(-p),d=p*(p+1)/2;return sum(x.map((v,i)=>v*(i+1)))/d;}
function hma(a,p){const half=Math.floor(p/2),root=Math.round(Math.sqrt(p));if(a.length<p+root-1)return null;const raw=[];for(let i=p-1;i<a.length;i++){const slice=a.slice(0,i+1);raw.push(2*wma(slice,half)-wma(slice,p));}return wma(raw,root);}
function ema(a,p){if(a.length<p)return null;let v=mean(a.slice(0,p)),k=2/(p+1);for(let i=p;i<a.length;i++)v=a[i]*k+v*(1-k);return v;}
function emaSeries(a,p){const out=Array(a.length).fill(null);if(a.length<p)return out;let v=mean(a.slice(0,p)),k=2/(p+1);out[p-1]=v;for(let i=p;i<a.length;i++){v=a[i]*k+v*(1-k);out[i]=v;}return out;}
function dema(a,p){const e1=emaSeries(a,p),valid=e1.filter(Number.isFinite),e2=ema(valid,p);return e1.at(-1)===null||e2===null?null:2*e1.at(-1)-e2;}
function tema(a,p){const e1=emaSeries(a,p),v1=e1.filter(Number.isFinite),e2s=emaSeries(v1,p),v2=e2s.filter(Number.isFinite),e3s=emaSeries(v2,p);return e1.at(-1)===null||e2s.at(-1)===null||e3s.at(-1)===null?null:3*e1.at(-1)-3*e2s.at(-1)+e3s.at(-1);}
function trix(a,p){const e1=emaSeries(a,p).filter(Number.isFinite);if(e1.length<p*3)return null;const e2=emaSeries(e1,p).filter(Number.isFinite),e3=emaSeries(e2,p).filter(Number.isFinite);return e3.length<2?null:pct(e3.at(-1),e3.at(-2));}
function tr(c,i){if(i<=0)return null;const h=+c[i][2],l=+c[i][3],pc=+c[i-1][4];return Math.max(h-l,Math.abs(h-pc),Math.abs(l-pc));}
function atr(c,p){if(c.length<=p)return null;return mean(c.slice(-p).map((_,j)=>tr(c,c.length-p+j)));}
function quantile(a,p){if(!a.length)return null;const x=[...a].sort((u,v)=>u-v),i=(x.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return x[lo]+(x[hi]-x[lo])*(i-lo);}
function regression(a){if(a.length<2)return {slope:null,end:null};const xm=(a.length-1)/2,ym=mean(a);let cov=0,vx=0;for(let i=0;i<a.length;i++){cov+=(i-xm)*(a[i]-ym);vx+=(i-xm)**2;}const slope=vx?cov/vx:null;return {slope,end:slope===null?null:ym+slope*((a.length-1)-xm)};}
function rsi(a,p){if(a.length<=p)return null;let g=0,l=0;for(let i=1;i<=p;i++){const d=a[i]-a[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=p;l/=p;for(let i=p+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;}return l===0?(g===0?50:100):100-100/(1+g/l);}
function rollingMax(a,p){return a.length>=p?Math.max(...a.slice(-p)):null;}
function rollingMin(a,p){return a.length>=p?Math.min(...a.slice(-p)):null;}
function professionalAnalysis(input,book){
 const c=(Array.isArray(input)?input:[]).filter(x=>Array.isArray(x)&&x.length>=6&&[1,2,3,4,5].every(i=>Number.isFinite(Number(x[i])))&&+x[2]>=+x[3]&&+x[5]>=0);
 const o=c.map(x=>+x[1]),h=c.map(x=>+x[2]),l=c.map(x=>+x[3]),cl=c.map(x=>+x[4]),v=c.map(x=>+x[5]),n=c.length,last=c.at(-1),prev=c.at(-2),price=cl.at(-1);
 const groups=[];const add=(id,label,value,unit='عدد')=>({id,label,group:'',value:finite(value),unit,available:Number.isFinite(value)});const push=(name,items)=>{items.forEach(x=>x.group=name);groups.push({name,items});};
 const ret=k=>n>k?pct(price,cl[n-k-1]):null;const rets=cl.slice(1).map((x,i)=>x/cl[i]-1);const recent=rets.slice(-30);const ranges=c.map(x=>+x[2]-+x[3]);const typical=c.map(x=>(+x[2]+ +x[3]+ +x[4])/3);
 // 1. Alternative trend estimators
 const e12=ema(cl,12),e26=ema(cl,26),e9=ema(cl,9),e21=ema(cl,21),reg20=regression(cl.slice(-20));
 push('میانگین‌ها و برآورد روند',[
 add('wma10_pro','میانگین وزنی ۱۰',wma(cl,10),'قیمت'),add('wma30_pro','میانگین وزنی ۳۰',wma(cl,30),'قیمت'),add('hma16_pro','میانگین هال ۱۶',hma(cl,16),'قیمت'),add('dema10_pro','میانگین دوگانه نمایی ۱۰',dema(cl,10),'قیمت'),add('tema10_pro','میانگین سه‌گانه نمایی ۱۰',tema(cl,10),'قیمت'),add('medianPrice20_pro','میانه قیمت بسته‌شدن ۲۰',n>=20?quantile(cl.slice(-20),.5):null,'قیمت'),add('midpointHL20_pro','نقطه میانی سقف/کف ۲۰',n>=20?(rollingMax(h,20)+rollingMin(l,20))/2:null,'قیمت'),add('typicalPriceCurrent_pro','قیمت تیپیکال جاری',typical.at(-1),'قیمت'),add('weightedCloseCurrent_pro','قیمت بسته‌شدن موزون جاری',(h.at(-1)+l.at(-1)+2*price)/4,'قیمت'),add('regressionEndpoint20_pro','انتهای خط رگرسیون ۲۰',reg20.end,'قیمت')
 ]);
 // 2. Momentum oscillators
 const tp=typical,cci=(()=>{if(n<20)return null;const a=tp.slice(-20),m=mean(a),md=mean(a.map(x=>Math.abs(x-m)));return md?((tp.at(-1)-m)/(.015*md)):null})();
 const will= n>=14&&rollingMax(h,14)!==rollingMin(l,14)?(rollingMax(h,14)-price)/(rollingMax(h,14)-rollingMin(l,14))*-100:null;
 const ao=sma(h.map((x,i)=>(x+l[i])/2),5)===null||sma(h.map((x,i)=>(x+l[i])/2),34)===null?null:sma(h.map((x,i)=>(x+l[i])/2),5)-sma(h.map((x,i)=>(x+l[i])/2),34);
 const ppo=e26?((e12-e26)/e26*100):null;
 const pvo=(()=>{const a=ema(v,12),b=ema(v,26);return a!==null&&b?((a-b)/b*100):null})();
 const trixValue=trix(cl,15);
 const dpo= n>=30?cl.at(-11)-sma(cl.slice(0,-10),20):null;
 const fisher=(()=>{if(n<10)return null;const lo=rollingMin(l,10),hi=rollingMax(h,10);if(hi===lo)return null;const x=Math.max(-.999,Math.min(.999,2*((price-lo)/(hi-lo)-.5)));return .5*Math.log((1+x)/(1-x))})();
 const stochD=(()=>{if(n<16)return null;const vals=[];for(let i=n-3;i<n;i++){const hh=Math.max(...h.slice(i-13,i+1)),ll=Math.min(...l.slice(i-13,i+1));if(hh===ll)return null;vals.push((cl[i]-ll)/(hh-ll)*100)}return mean(vals)})();
 const ult=(()=>{if(n<29)return null;const bp=[],trr=[];for(let i=n-28;i<n;i++){const pc=cl[i-1];bp.push(cl[i]-Math.min(l[i],pc));trr.push(Math.max(h[i],pc)-Math.min(l[i],pc))}const avg=(p)=>sum(bp.slice(-p))/sum(trr.slice(-p));return 100*(4*avg(7)+2*avg(14)+avg(28))/7})();
 push('نوسانگرهای مومنتوم',[
 add('cci20_pro','شاخص کانال کالا CCI20',cci,'شاخص'),add('williamsR14_pro','ویلیامز %R14',will,'شاخص'),add('ultimateOsc_pro','نوسانگر نهایی',ult,'شاخص'),add('awesomeOsc_pro','نوسانگر عالی AO',ao,'قیمت'),add('ppo12_26_pro','نوسانگر درصدی قیمت PPO',ppo,'درصد'),add('pvo12_26_pro','نوسانگر درصدی حجم PVO',pvo,'درصد'),add('trix15_pro','TRIX15',trixValue,'درصد'),add('dpo20_pro','نوسانگر حذف روند DPO20',dpo,'قیمت'),add('fisher10_pro','تبدیل فیشر ۱۰',fisher,'عدد'),add('stochasticD14_pro','استوکاستیک %D14',stochD,'شاخص')
 ]);
 // 3. Channel and volatility extensions
 const atr10=atr(c,10),atr20=atr(c,20),ema20=ema(cl,20),kcMid=ema20,kcU=kcMid!==null&&atr20!==null?kcMid+2*atr20:null,kcL=kcMid!==null&&atr20!==null?kcMid-2*atr20:null;
 const logret=cl.slice(1).map((x,i)=>Math.log(x/cl[i]));const histVol=p=>logret.length>=p?stdev(logret.slice(-p))*100:null;
 const rangeAvg20=sma(ranges,20),rangeAvg5=sma(ranges,5);
 push('کانال‌ها و نوسان پیشرفته',[
 add('keltnerMid20_pro','خط میانی کلتنر ۲۰',kcMid,'قیمت'),add('keltnerUpper20_pro','باند بالایی کلتنر',kcU,'قیمت'),add('keltnerLower20_pro','باند پایینی کلتنر',kcL,'قیمت'),add('keltnerWidthPct_pro','عرض کانال کلتنر',kcMid?(kcU-kcL)/kcMid*100:null,'درصد'),add('keltnerPosition_pro','موقعیت قیمت در کلتنر',kcU!==null&&kcU!==kcL?(price-kcL)/(kcU-kcL):null,'نسبت'),add('atr10Atr20Ratio_pro','نسبت ATR10 به ATR20',atr10&&atr20?atr10/atr20:null,'نسبت'),add('historicalVol10_pro','انحراف معیار بازده لگاریتمی ۱۰',histVol(10),'درصد'),add('historicalVol30_pro','انحراف معیار بازده لگاریتمی ۳۰',histVol(30),'درصد'),add('volatilityOfVol20_pro','نوسان نوسان ۲۰',logret.length>=21?stdev(logret.slice(-20).map((x,i)=>Math.abs(x)))*100:null,'درصد'),add('rangeExpansion5v20_pro','انبساط دامنه ۵ نسبت به ۲۰',rangeAvg20?rangeAvg5/rangeAvg20:null,'نسبت')
 ]);
 // 4. Volume flow
 const dollarVol=cl.map((x,i)=>x*v[i]),signedVol=cl.map((x,i)=>i===0?0:(x>cl[i-1]?v[i]:x<cl[i-1]?-v[i]:0));
 const force=cl.length>=14?mean(cl.slice(-13).map((x,i)=>(x-cl[cl.length-14+i])*v[cl.length-13+i])):null;
 const eom= n>=15?mean(c.slice(-14).map((x,i)=>{const j=n-14+i,mid=(h[j]+l[j])/2,prevMid=(h[j-1]+l[j-1])/2,box=h[j]-l[j];return box>0&&v[j]>0?((mid-prevMid)*box/v[j]):null}).filter(Number.isFinite)):null;
 const vwma20=n>=20&&sum(v.slice(-20))?sum(cl.slice(-20).map((x,i)=>x*v.slice(-20)[i]))/sum(v.slice(-20)):null;
 const nvi=(()=>{if(n<2)return null;let x=1000;for(let i=1;i<n;i++)if(v[i]<v[i-1]&&cl[i-1]!==0)x*=1+(cl[i]-cl[i-1])/cl[i-1];return x})();
 const pvi=(()=>{if(n<2)return null;let x=1000;for(let i=1;i<n;i++)if(v[i]>v[i-1]&&cl[i-1]!==0)x*=1+(cl[i]-cl[i-1])/cl[i-1];return x})();
 const volEff=n>=20&&sum(v.slice(-20))?Math.abs(sum(signedVol.slice(-20)))/sum(v.slice(-20)):null;
 push('جریان حجم و کارایی معاملات',[
 add('forceIndex13_pro','شاخص نیروی ۱۳',force,'حجم×قیمت'),add('easeOfMovement14_pro','سهولت حرکت ۱۴',eom,'نسبت'),add('vwma20_pro','میانگین قیمت موزون حجم ۲۰',vwma20,'قیمت'),add('negativeVolumeIndex_pro','شاخص حجم منفی NVI',nvi,'شاخص'),add('positiveVolumeIndex_pro','شاخص حجم مثبت PVI',pvi,'شاخص'),add('volumeOscillator5_20_pro','نوسانگر حجم ۵/۲۰',sma(v,20)?(sma(v,5)-sma(v,20))/sma(v,20)*100:null,'درصد'),add('dollarVolumeCurrent_pro','ارزش معاملات کندل جاری',dollarVol.at(-1),'ارز مظنه'),add('dollarVolumeChange5_pro','تغییر ارزش معاملات ۵ کندل',dollarVol.length>5?pct(dollarVol.at(-1),dollarVol.at(-6)):null,'درصد'),add('volumeEfficiency20_pro','کارایی حجم جهت‌دار ۲۰',volEff,'نسبت'),add('volumeAcceleration_pro','شتاب حجم ۵ نسبت به ۵ قبل',v.length>=10&&mean(v.slice(-5))&&mean(v.slice(-10,-5))?mean(v.slice(-5))/mean(v.slice(-10,-5))-1:null,'نسبت')
 ]);
 // 5. Candlestick pattern family
 const candle=(i)=>({o:o[i],h:h[i],l:l[i],c:cl[i],range:h[i]-l[i],body:Math.abs(cl[i]-o[i]),up:h[i]-Math.max(o[i],cl[i]),dn:Math.min(o[i],cl[i])-l[i]});
 const a=candle(n-1),b=n>1?candle(n-2):null,d=n>2?candle(n-3):null;
 const bullish=(x)=>x&&x.c>x.o,bearish=(x)=>x&&x.c<x.o;
 const hammer=!!(a.range>0&&a.dn>=2*a.body&&a.up<=a.body*.5&&a.body/a.range<.4);
 const shooting=!!(a.range>0&&a.up>=2*a.body&&a.dn<=a.body*.5&&a.body/a.range<.4);
 const haramiBull=!!(a&&b&&bearish(b)&&bullish(a)&&a.o>b.c&&a.c<b.o),haramiBear=!!(a&&b&&bullish(b)&&bearish(a)&&a.o<b.c&&a.c>b.o);
 const morning=!!(a&&b&&d&&bearish(d)&&b.body<d.body*.5&&bullish(a)&&a.c>(d.o+d.c)/2);
 const evening=!!(a&&b&&d&&bullish(d)&&b.body<d.body*.5&&bearish(a)&&a.c<(d.o+d.c)/2);
 const tweezerTop=!!(a&&b&&Math.abs(a.h-b.h)/(price||1)<.001&&bullish(b)&&bearish(a));
 const tweezerBottom=!!(a&&b&&Math.abs(a.l-b.l)/(price||1)<.001&&bearish(b)&&bullish(a));
 push('الگوهای کندلی پیشرفته',[
 add('marubozuBull_pro','ماروبوزوی صعودی',a.range&&bullish(a)&&a.up/a.range<.03&&a.dn/a.range<.03?1:0,'بله/خیر'),add('marubozuBear_pro','ماروبوزوی نزولی',a.range&&bearish(a)&&a.up/a.range<.03&&a.dn/a.range<.03?1:0,'بله/خیر'),add('hammerPattern_pro','الگوی چکش',hammer?1:0,'بله/خیر'),add('shootingStarPattern_pro','الگوی ستاره ثاقب',shooting?1:0,'بله/خیر'),add('morningStar3_pro','ستاره صبحگاهی سه‌کندلی',morning?1:0,'بله/خیر'),add('eveningStar3_pro','ستاره شامگاهی سه‌کندلی',evening?1:0,'بله/خیر'),add('bullishHarami_pro','هارامی صعودی',haramiBull?1:0,'بله/خیر'),add('bearishHarami_pro','هارامی نزولی',haramiBear?1:0,'بله/خیر'),add('tweezerTop_pro','سقف انبرکی',tweezerTop?1:0,'بله/خیر'),add('tweezerBottom_pro','کف انبرکی',tweezerBottom?1:0,'بله/خیر')
 ]);
 // 6. Market structure and pivots
 const ph=prev?prev[2]:null,pl=prev?prev[3]:null,pc=prev?prev[4]:null,pp=ph!==null?(+ph+ +pl+ +pc)/3:null;
 const swingHigh=n>=3&&h[n-2]>h[n-3]&&h[n-2]>h[n-1],swingLow=n>=3&&l[n-2]<l[n-3]&&l[n-2]<l[n-1];
 const high20=rollingMax(h.slice(0,-1),20),low20=rollingMin(l.slice(0,-1),20);
 push('ساختار بازار و پیوت‌ها',[
 add('classicPivotPP_pro','پیوت کلاسیک PP',pp,'قیمت'),add('classicPivotR1_pro','مقاومت کلاسیک R1',pp!==null?2*pp-pl:null,'قیمت'),add('classicPivotS1_pro','حمایت کلاسیک S1',pp!==null?2*pp-ph:null,'قیمت'),add('classicPivotR2_pro','مقاومت کلاسیک R2',pp!==null?pp+(ph-pl):null,'قیمت'),add('classicPivotS2_pro','حمایت کلاسیک S2',pp!==null?pp-(ph-pl):null,'قیمت'),add('confirmedSwingHigh_pro','تشخیص سقف نوسانی اخیر',swingHigh?1:0,'بله/خیر'),add('confirmedSwingLow_pro','تشخیص کف نوسانی اخیر',swingLow?1:0,'بله/خیر'),add('breakoutAbovePrior20_pro','شکست سقف ۲۰ کندل قبلی',high20!==null&&price>high20?1:0,'بله/خیر'),add('breakdownBelowPrior20_pro','شکست کف ۲۰ کندل قبلی',low20!==null&&price<low20?1:0,'بله/خیر'),add('priorRangePosition20_pro','موقعیت قیمت در دامنه قبلی ۲۰',high20!==null&&low20!==null&&high20!==low20?(price-low20)/(high20-low20):null,'نسبت')
 ]);
 // 7. Return distribution and risk-adjusted descriptors
 const r20=rets.slice(-20),mu=mean(r20),sd=stdev(r20),down=r20.filter(x=>x<0),up=r20.filter(x=>x>0),meanDown=mean(down),meanUp=mean(up);
 const sharpe=sd?mu/sd:null,sortino=down.length&&stdev(down)?mu/stdev(down):null;
 const wins=r20.filter(x=>x>0),losses=r20.filter(x=>x<0),grossWin=sum(wins),grossLoss=Math.abs(sum(losses));
 const skew=sd?mean(r20.map(x=>((x-mu)/sd)**3)):null,kurt=sd?mean(r20.map(x=>((x-mu)/sd)**4))-3:null;
 push('توزیع بازده و سنجه‌های ریسک',[
 add('sharpeProxy20_pro','نسبت شارپ بدون سالانه‌سازی ۲۰',sharpe,'نسبت'),add('sortinoProxy20_pro','نسبت سورتینو بدون سالانه‌سازی ۲۰',sortino,'نسبت'),add('winLossRatio20_pro','نسبت تعداد بازده مثبت به منفی',losses.length?wins.length/losses.length:null,'نسبت'),add('averageWinLossRatio20_pro','نسبت میانگین برد به میانگین باخت',meanUp!==null&&meanDown!==null?meanUp/Math.abs(meanDown):null,'نسبت'),add('profitFactor20_pro','فاکتور سود تاریخی ۲۰',grossLoss?grossWin/grossLoss:null,'نسبت'),add('returnExpectancy20_pro','امید ریاضی تاریخی هر بازده',mu===null?null:mu*100,'درصد'),add('returnSkewness20_pro','چولگی بازده ۲۰',skew,'عدد'),add('returnExcessKurtosis20_pro','کشیدگی مازاد بازده ۲۰',kurt,'عدد'),add('returnMedian20_pro','میانه بازده ۲۰',quantile(r20,.5)===null?null:quantile(r20,.5)*100,'درصد'),add('returnIqr20_pro','دامنه بین چارکی بازده ۲۰',(quantile(r20,.75)-quantile(r20,.25))*100,'درصد')
 ]);
 // 8. Order-book pressure and liquidity descriptors
 const bids=(book?.bids||[]).map(x=>[Number(x[0]),Number(x[1])]).filter(x=>x.every(Number.isFinite)&&x[0]>0&&x[1]>=0),asks=(book?.asks||[]).map(x=>[Number(x[0]),Number(x[1])]).filter(x=>x.every(Number.isFinite)&&x[0]>0&&x[1]>=0);
 const bidQ=sum(bids.slice(0,20).map(x=>x[1])),askQ=sum(asks.slice(0,20).map(x=>x[1])),bidN=sum(bids.slice(0,20).map(x=>x[0]*x[1])),askN=sum(asks.slice(0,20).map(x=>x[0]*x[1]));
 const bb=bids[0]?.[0],ba=asks[0]?.[0],mid=bb&&ba?(bb+ba)/2:null;
 const depthAt=(arr,p)=>arr.filter(x=>Math.abs(x[0]/p-1)<=.001).reduce((s,x)=>s+x[0]*x[1],0);
 push('فشار نقدشوندگی دفتر سفارش',[
 add('bookQuantityImbalance20_pro','عدم‌تعادل تعداد واحد سفارش ۲۰',bidQ+askQ?(bidQ-askQ)/(bidQ+askQ):null,'نسبت'),add('bookNotionalPressure20_pro','فشار ارزش سفارش ۲۰',bidN+askN?(bidN-askN)/(bidN+askN):null,'نسبت'),add('bookBidAskQuantityRatio20_pro','نسبت حجم واحد خرید به فروش',askQ?bidQ/askQ:null,'نسبت'),add('bookBidAskNotionalRatio20_pro','نسبت ارزش خرید به فروش',askN?bidN/askN:null,'نسبت'),add('bookSpreadBps_pro','اسپرد بر حسب نقطه پایه',mid?(ba-bb)/mid*10000:null,'نقطه پایه'),add('bookBidDepthNearMid_pro','عمق خرید نزدیک میانی ۰٫۱٪',mid?depthAt(bids,mid):null,'ارز مظنه'),add('bookAskDepthNearMid_pro','عمق فروش نزدیک میانی ۰٫۱٪',mid?depthAt(asks,mid):null,'ارز مظنه'),add('bookTop3BidShare_pro','سهم سه سطح اول خرید',bidN?sum(bids.slice(0,3).map(x=>x[0]*x[1]))/bidN:null,'نسبت'),add('bookTop3AskShare_pro','سهم سه سطح اول فروش',askN?sum(asks.slice(0,3).map(x=>x[0]*x[1]))/askN:null,'نسبت'),add('bookLiquiditySkew_pro','کجی نقدشوندگی خرید/فروش',bidN+askN?(bidN-askN)/(bidN+askN):null,'نسبت')
 ]);
 // 9. Return serial dependence and distribution
 const autocorr=(a,lag)=>{if(a.length<=lag)return null;const x=a.slice(lag),y=a.slice(0,-lag),mx=mean(x),my=mean(y);let cv=0,vx=0,vy=0;for(let i=0;i<x.length;i++){cv+=(x[i]-mx)*(y[i]-my);vx+=(x[i]-mx)**2;vy+=(y[i]-my)**2;}return vx&&vy?cv/Math.sqrt(vx*vy):null;};
 const absR=r20.map(Math.abs),tailRatio=quantile(absR,.9)&&quantile(absR,.5)?quantile(absR,.9)/quantile(absR,.5):null;
 push('ویژگی‌های آماری سری زمانی',[
 add('returnAutocorrelationLag1_pro','خودهمبستگی بازده با وقفه ۱',autocorr(r20,1),'همبستگی'),add('returnAutocorrelationLag5_pro','خودهمبستگی بازده با وقفه ۵',autocorr(r20,5),'همبستگی'),add('absoluteReturnAutocorr1_pro','خودهمبستگی قدرمطلق بازده ۱',autocorr(absR,1),'همبستگی'),add('negativeReturnFrequency20_pro','فراوانی بازده منفی ۲۰',r20.length?r20.filter(x=>x<0).length/r20.length:null,'نسبت'),add('zeroReturnFrequency20_pro','فراوانی بازده صفر ۲۰',r20.length?r20.filter(x=>x===0).length/r20.length:null,'نسبت'),add('positiveTailMean20_pro','میانگین ۱۰٪ دنباله مثبت',r20.length>=10?mean(r20.filter(x=>x>=quantile(r20,.9)))*100:null,'درصد'),add('negativeTailMean20_pro','میانگین ۱۰٪ دنباله منفی',r20.length>=10?mean(r20.filter(x=>x<=quantile(r20,.1)))*100:null,'درصد'),add('absoluteReturnTailRatio20_pro','نسبت صدک ۹۰ به میانه قدرمطلق بازده',tailRatio,'نسبت'),add('returnRange20_pro','دامنه بازده ۲۰',r20.length?(Math.max(...r20)-Math.min(...r20))*100:null,'درصد'),add('returnMedianAbsoluteDeviation20_pro','انحراف مطلق میانه بازده ۲۰',r20.length?mean(r20.map(x=>Math.abs(x-quantile(r20,.5))))*100:null,'درصد')
 ]);
 // 10. Approximate volume profile using typical-price buckets
 const profile=(()=>{if(n<20)return null;const rows=c.slice(-50),lo=Math.min(...rows.map(x=>+x[3])),hi=Math.max(...rows.map(x=>+x[2]));if(!(hi>lo))return null;const bins=Array(12).fill(0),step=(hi-lo)/12;for(const x of rows){const p=(+x[2]+ +x[3]+ +x[4])/3,idx=Math.min(11,Math.max(0,Math.floor((p-lo)/step)));bins[idx]+=+x[5];}const maxI=bins.indexOf(Math.max(...bins)),total=sum(bins);let picked=[maxI],acc=bins[maxI];while(total&&acc<total*.7&&picked.length<12){const left=Math.min(...picked)-1,right=Math.max(...picked)+1;const li=left>=0?bins[left]:-1,ri=right<12?bins[right]:-1;if(li>=ri&&li>=0){picked.push(left);acc+=li}else if(ri>=0){picked.push(right);acc+=ri}else break;}return {lo,hi,step,bins,maxI,picked};})();
 const profVal=i=>profile?profile.lo+(i+.5)*profile.step:null;
 push('پروفایل حجم تقریبی',[
 add('volumeProfilePoc50_pro','نقطه کنترل حجم ۵۰ کندل',profVal(profile?.maxI),'قیمت'),add('volumeProfileValueAreaLow50_pro','کف ناحیه ارزش تقریبی',profile?profile.lo+Math.min(...profile.picked)*profile.step:null,'قیمت'),add('volumeProfileValueAreaHigh50_pro','سقف ناحیه ارزش تقریبی',profile?profile.lo+(Math.max(...profile.picked)+1)*profile.step:null,'قیمت'),add('volumeProfilePocShare50_pro','سهم حجم سطل POC',profile?profile.bins[profile.maxI]/sum(profile.bins):null,'نسبت'),add('volumeProfileValueAreaShare50_pro','سهم حجم ناحیه ارزش',profile?sum(profile.picked.map(i=>profile.bins[i]))/sum(profile.bins):null,'نسبت'),add('volumeProfileAbovePoc50_pro','قیمت بالاتر از POC',profile&&price>profVal(profile.maxI)?1:0,'بله/خیر'),add('volumeProfileDistancePocPct_pro','فاصله قیمت از POC',profile?pct(price,profVal(profile.maxI)):null,'درصد'),add('volumeProfileBinCount50_pro','تعداد سطل‌های پروفایل',profile?profile.bins.filter(x=>x>0).length:null,'سطل'),add('volumeProfileConcentration50_pro','تمرکز حجم در سه سطل برتر',profile?profile.bins.slice().sort((x,y)=>y-x).slice(0,3).reduce((s,x)=>s+x,0)/sum(profile.bins):null,'نسبت'),add('volumeProfileEntropy50_pro','آنتروپی نرمال‌شده حجم',profile?(()=>{const p=profile.bins.map(x=>x/sum(profile.bins)).filter(x=>x>0);return -sum(p.map(x=>x*Math.log(x)))/Math.log(12)})():null,'نسبت')
 ]);
 // 11. Fibonacci and range-location references
 const hi50=rollingMax(h,50),lo50=rollingMin(l,50),span=hi50!==null?hi50-lo50:null;
 push('سطوح فیبوناچی و موقعیت قیمت',[
 add('fib236FromHigh50_pro','فیبوناچی ۲۳٫۶٪ از سقف ۵۰',span!==null?hi50-span*.236:null,'قیمت'),add('fib382FromHigh50_pro','فیبوناچی ۳۸٫۲٪ از سقف ۵۰',span!==null?hi50-span*.382:null,'قیمت'),add('fib500FromHigh50_pro','فیبوناچی ۵۰٪ از سقف ۵۰',span!==null?hi50-span*.5:null,'قیمت'),add('fib618FromHigh50_pro','فیبوناچی ۶۱٫۸٪ از سقف ۵۰',span!==null?hi50-span*.618:null,'قیمت'),add('fib786FromHigh50_pro','فیبوناچی ۷۸٫۶٪ از سقف ۵۰',span!==null?hi50-span*.786:null,'قیمت'),add('distanceHigh50Pct_pro','فاصله قیمت از سقف ۵۰',pct(price,hi50),'درصد'),add('distanceLow50Pct_pro','فاصله قیمت از کف ۵۰',pct(price,lo50),'درصد'),add('rangePosition50_pro','موقعیت در دامنه ۵۰',span? (price-lo50)/span:null,'نسبت'),add('rangeCompression10v50_pro','فشردگی دامنه ۱۰ به ۵۰',span&&n>=50?(rollingMax(h,10)-rollingMin(l,10))/span:null,'نسبت'),add('closeAboveSma200_pro','قیمت بالاتر از SMA200',sma(cl,200)!==null&&price>sma(cl,200)?1:0,'بله/خیر')
 ]);
 // 12. Data integrity and market quality
 const timestamps=c.map(x=>Number(x[0])).filter(Number.isFinite),timeDiff=timestamps.length>1?timestamps.slice(1).map((x,i)=>x-timestamps[i]):[];
 const expected=mean(timeDiff),zeroVol=v.filter(x=>x===0).length;
 push('کیفیت داده و سلامت بازار',[
 add('validCandleRatio_pro','نسبت کندل معتبر ورودی',input?.length?c.length/input.length:null,'نسبت'),add('zeroVolumeRatio_pro','نسبت کندل‌های بدون حجم',n?zeroVol/n:null,'نسبت'),add('duplicateTimestampCount_pro','تعداد زمان‌های تکراری',timestamps.length-new Set(timestamps).size,'کندل'),add('nonMonotonicTimestampCount_pro','تعداد زمان‌های غیرصعودی',timeDiff.filter(x=>x<=0).length,'کندل'),add('medianCandleRangePct20_pro','میانه دامنه درصدی ۲۰',n>=20?quantile(c.slice(-20).map(x=>(+x[2]-+x[3])/(+x[4]||1)*100),.5):null,'درصد'),add('ohlcConsistencyRatio_pro','نسبت سازگاری OHLC',n?c.filter(x=>+x[2]>=Math.max(+x[1],+x[4])&&+x[3]<=Math.min(+x[1],+x[4])).length/n:null,'نسبت'),add('timestampIntervalMedian_pro','میانه فاصله زمانی کندل‌ها',timeDiff.length?quantile(timeDiff,.5):null,'میلی‌ثانیه'),add('timestampIntervalVariation_pro','ضریب تغییر فاصله زمانی',expected&&timeDiff.length?stdev(timeDiff)/expected:null,'نسبت'),add('orderBookBidLevels_pro','تعداد سطوح خرید معتبر',bids.length,'سطح'),add('orderBookAskLevels_pro','تعداد سطوح فروش معتبر',asks.length,'سطح')
 ]);
 const metrics=groups.flatMap(g=>g.items);
 return {metrics,metricCount:metrics.length,availableCount:metrics.filter(x=>x.available).length,groups:groups.map(g=>g.name),candleCount:n,note:'این ۱۲۰ سنجه توصیفی و محاسباتی‌اند. برخی مانند پروفایل حجم، برآورد تقریبی مبتنی بر قیمت تیپیکال کندل هستند؛ هیچ‌کدام احتمال سود یا سیگنال قطعی نیستند.'};
}
module.exports={professionalAnalysis};
