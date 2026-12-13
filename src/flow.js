'use strict';
const finite = x => Number.isFinite(x) ? x : null;
const mean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : null;
const stdev = a => { if(a.length<2)return null; const m=mean(a); return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length); };
const pct = (a,b) => Number.isFinite(a)&&Number.isFinite(b)&&b!==0 ? (a/b-1)*100 : null;
const sum = a => a.reduce((s,x)=>s+x,0);
const quantile = (a,p) => { if(!a.length)return null;const x=[...a].sort((u,v)=>u-v),i=(x.length-1)*p,l=Math.floor(i),h=Math.ceil(i);return x[l]+(x[h]-x[l])*(i-l); };
function flowAnalysis(input){
 const c=Array.isArray(input)?input.filter(x=>Array.isArray(x)&&x.length>=6&&[0,1,2,3,4,5].every(i=>Number.isFinite(Number(x[i])))&&Number(x[2])>=Number(x[3])&&Number(x[5])>=0):[];
 const n=c.length, o=c.map(x=>+x[1]),h=c.map(x=>+x[2]),l=c.map(x=>+x[3]),cl=c.map(x=>+x[4]),v=c.map(x=>+x[5]),last=n?c[n-1]:null,price=n?cl.at(-1):null;
 const rets=cl.slice(1).map((x,i)=>cl[i]!==0?x/cl[i]-1:null).filter(Number.isFinite);
 const groups=[];const add=(id,label,value,unit='نسبت',note='')=>({id,label,value:finite(value),available:Number.isFinite(value),unit,note});
 const push=(name,items)=>{for(const item of items)item.group=name;groups.push({name,items});};
 // 1) Multi-horizon close-to-close returns
 {const ps=[2,3,4,6,8,12,16,24,36,48];push('بازده چندافقی',ps.map(p=>add(`flowReturn${p}`,`بازده ${p} کندلی`,n>p?pct(price,cl[n-p-1]):null,'درصد','بازده ساده close-to-close؛ بدون احتساب کارمزد')));}
 // 2) Mean return by rolling window
 {const ps=[3,5,8,13,21,34,55,89,100,120];push('میانگین بازده پنجره‌ای',ps.map(p=>add(`flowMeanReturn${p}`,`میانگین بازده هر کندل در ${p} دوره`,rets.length>=p?mean(rets.slice(-p))*100:null,'درصد')));}
 // 3) Return dispersion
 {const ps=[5,8,13,21,34,55,89,100,120,150];push('پراکندگی بازده',ps.map(p=>add(`flowReturnDispersion${p}`,`انحراف معیار بازده ${p} دوره`,rets.length>=p?stdev(rets.slice(-p))*100:null,'درصد')));}
 // 4) Directional persistence and efficiency
 {const ps=[5,8,13,21,34,55,89,100,120,150];push('پایداری جهت حرکت',ps.map(p=>{if(n<=p)return add(`flowDirectionPersistence${p}`,`پایداری جهت ${p} دوره`,null);const w=cl.slice(-p-1),net=Math.abs(w.at(-1)-w[0]),path=sum(w.slice(1).map((x,i)=>Math.abs(x-w[i])));return add(`flowDirectionPersistence${p}`,`کارایی مسیر ${p} دوره`,path?net/path:null,'نسبت','نسبت جابه‌جایی خالص به مسیر طی‌شده');}));}
 // 5) Price location within rolling high-low range
 {const ps=[5,8,13,21,34];const items=[];for(const p of ps){const hh=n>=p?Math.max(...h.slice(-p)):null,ll=n>=p?Math.min(...l.slice(-p)):null,r=hh!==null?hh-ll:null;items.push(add(`flowRangePosition${p}`,`موقعیت قیمت در دامنه ${p} دوره`,r?((price-ll)/r)*100:null,'درصد'));items.push(add(`flowRangeWidth${p}`,`عرض دامنه ${p} دوره`,r&&ll!==0?r/ll*100:null,'درصد'));}push('موقعیت در دامنه قیمت',items);}
 // 6) Open gaps and candle gaps
 {const gaps=c.map((x,i)=>i?pct(+x[1],+c[i-1][4]):null).slice(1),abs=gaps.map(Math.abs);const items=[add('flowCurrentOpenGap','گپ بازشدن کندل جاری',gaps.at(-1)*100,'درصد'),add('flowMeanGap5','میانگین گپ قدرمطلق ۵ دوره',abs.length>=5?mean(abs.slice(-5))*100:null,'درصد'),add('flowMeanGap10','میانگین گپ قدرمطلق ۱۰ دوره',abs.length>=10?mean(abs.slice(-10))*100:null,'درصد'),add('flowMeanGap20','میانگین گپ قدرمطلق ۲۰ دوره',abs.length>=20?mean(abs.slice(-20))*100:null,'درصد'),add('flowMaxGap20','بیشترین گپ قدرمطلق ۲۰ دوره',abs.length>=20?Math.max(...abs.slice(-20))*100:null,'درصد'),add('flowPositiveGapRatio20','نسبت گپ مثبت ۲۰ دوره',gaps.length>=20?gaps.slice(-20).filter(x=>x>0).length/20:null),add('flowNegativeGapRatio20','نسبت گپ منفی ۲۰ دوره',gaps.length>=20?gaps.slice(-20).filter(x=>x<0).length/20:null),add('flowGapVolatility20','نوسان گپ ۲۰ دوره',gaps.length>=20?stdev(gaps.slice(-20))*100:null,'درصد'),add('flowLargeGapCount20','تعداد گپ بالای ۰٫۵٪ در ۲۰ دوره',abs.length>=20?abs.slice(-20).filter(x=>x>.005).length:null,'تعداد'),add('flowGapDirectionAgreement20','هم‌جهتی گپ و بازده کندل در ۲۰ دوره',n>=21?mean(c.slice(-20).map((x,j)=>Math.sign(+x[1]-+c[n-21+j][4])===Math.sign(+x[4]-+x[1])?1:0)):null,'نسبت')];push('گپ و بازشدن کندل',items);}
 // 7) Volume normalization and distribution
 {const ps=[5,10,20,30,50];const items=[];for(const p of ps){const w=v.slice(-p),m=mean(w),sd=stdev(w);items.push(add(`flowVolumeZ${p}`,`امتیاز Z حجم ${p} دوره`,w.length===p&&sd?((v.at(-1)-m)/sd):null,'امتیاز'));items.push(add(`flowVolumeVsMean${p}`,`حجم جاری نسبت به میانگین ${p}`,m? v.at(-1)/m:null,'نسبت'));}push('نرمال‌سازی حجم',items);}
 // 8) Turnover and volume-price co-movement proxies
 {const ps=[5,10,20,30,50];const items=[];for(const p of ps){const w=c.slice(-p),turn=w.map(x=>+x[4]*+x[5]),rr=w.slice(1).map((x,i)=>pct(+x[4],+w[i][4]));const vv=w.slice(1).map(x=>+x[5]);const m1=mean(rr),m2=mean(vv);let cv=0,a=0,b=0;for(let i=0;i<rr.length;i++){cv+=(rr[i]-m1)*(vv[i]-m2);a+=(rr[i]-m1)**2;b+=(vv[i]-m2)**2;}items.push(add(`flowTurnoverMean${p}`,`میانگین ارزش اسمی معاملات ${p} دوره`,mean(turn),'ارزش اسمی'));items.push(add(`flowReturnVolumeCorr${p}`,`همبستگی بازده و حجم ${p} دوره`,rr.length>=p-1&&a&&b?cv/Math.sqrt(a*b):null,'همبستگی'));}push('ارزش اسمی و هم‌حرکتی حجم',items);}
 // 9) Up/down semivolatility
 {const ps=[5,10,20,30,50,100,120,150,180,200];push('نوسان صعودی و نزولی',ps.map(p=>{const w=rets.slice(-p);if(w.length<p)return add(`flowDownsideVol${p}`,`نوسان نزولی ${p} دوره`,null,'درصد');const down=w.filter(x=>x<0),up=w.filter(x=>x>0);return add(`flowDownsideVol${p}`,`نوسان نزولی ${p} دوره`,down.length?stdev(down)*100:0,'درصد');}));}
 // 10) Upside semivolatility and asymmetry
 {const ps=[5,10,20,30,50,100,120,150,180,200];push('نوسان صعودی و عدم‌تقارن',ps.map(p=>{const w=rets.slice(-p);if(w.length<p)return add(`flowUpsideVol${p}`,`نوسان صعودی ${p} دوره`,null,'درصد');const up=w.filter(x=>x>0),down=w.filter(x=>x<0),u=up.length?stdev(up):0,d=down.length?stdev(down):0;return add(`flowUpsideDownsideRatio${p}`,`نسبت نوسان صعودی به نزولی ${p} دوره`,d?u/d:null,'نسبت');}));}
 // 11) Breakout distance from rolling extremes
 {const ps=[5,10,20,30,50];const items=[];for(const p of ps){const hh=n>=p?Math.max(...h.slice(-p)):null,ll=n>=p?Math.min(...l.slice(-p)):null;items.push(add(`flowHighDistance${p}`,`فاصله قیمت از سقف ${p} دوره`,hh?pct(price,hh):null,'درصد'));items.push(add(`flowLowDistance${p}`,`فاصله قیمت از کف ${p} دوره`,ll?pct(price,ll):null,'درصد'));}push('فاصله از سقف و کف',items);}
 // 12) Timestamp integrity and interval diagnostics
 {const ts=c.map(x=>Number(x[0])).filter(Number.isFinite),d=ts.slice(1).map((x,i)=>x-ts[i]),positive=d.filter(x=>x>0),med=quantile(positive,.5);const items=[add('flowTimestampCount','تعداد مهرزمان معتبر',ts.length,'تعداد'),add('flowTimestampNonIncreasing','تعداد فاصله زمانی نامعتبر',d.filter(x=>x<=0).length,'تعداد'),add('flowTimestampDuplicateCount','تعداد مهرزمان تکراری',ts.length-new Set(ts).size,'تعداد'),add('flowIntervalMedianMs','میانه فاصله زمانی کندل‌ها',med,'میلی‌ثانیه'),add('flowIntervalMeanMs','میانگین فاصله زمانی کندل‌ها',mean(positive),'میلی‌ثانیه'),add('flowIntervalStdMs','انحراف معیار فاصله زمانی',stdev(positive),'میلی‌ثانیه'),add('flowIntervalMaxMs','بیشترین فاصله زمانی',positive.length?Math.max(...positive):null,'میلی‌ثانیه'),add('flowIntervalMinMs','کمترین فاصله زمانی',positive.length?Math.min(...positive):null,'میلی‌ثانیه'),add('flowIntervalIrregularCount','تعداد فاصله‌های غیرعادی',med?d.filter(x=>x>med*1.5||x<med*.5).length:null,'تعداد'),add('flowTimeCoverageHours','پوشش زمانی داده',ts.length>1?(Math.max(...ts)-Math.min(...ts))/3600000:null,'ساعت')];push('سلامت توالی زمانی',items);}
 const metrics=groups.flatMap(g=>g.items);
 return {metrics,metricCount:metrics.length,availableCount:metrics.filter(x=>x.available).length,groups:groups.map(g=>g.name),candleCount:n,note:'این مجموعه شامل سنجه‌های توصیفی و کنترل کیفیت داده است؛ بازده‌ها و ارزش اسمی از OHLCV کندل‌ها محاسبه می‌شوند و هزینه معامله، لغزش، عمق واقعی معاملات یا پیش‌بینی آینده را نشان نمی‌دهند.'};
}
module.exports={flowAnalysis};
