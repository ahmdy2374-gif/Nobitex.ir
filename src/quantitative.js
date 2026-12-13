'use strict';
const finite = x => Number.isFinite(x) ? x : null;
const mean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : null;
const sum = a => a.reduce((s,x)=>s+x,0);
const pct = (a,b) => Number.isFinite(a)&&Number.isFinite(b)&&b!==0 ? (a/b-1)*100 : null;
const sma = (a,p) => a.length>=p ? mean(a.slice(-p)) : null;
function emaSeries(a,p){const out=Array(a.length).fill(null);if(a.length<p)return out;let v=mean(a.slice(0,p)),k=2/(p+1);out[p-1]=v;for(let i=p;i<a.length;i++){v=a[i]*k+v*(1-k);out[i]=v;}return out;}
const ema=(a,p)=>emaSeries(a,p).at(-1);
const highest=(a,p)=>a.length>=p?Math.max(...a.slice(-p)):null;
const lowest=(a,p)=>a.length>=p?Math.min(...a.slice(-p)):null;
const stdev=a=>{const m=mean(a);return m===null?null:Math.sqrt(mean(a.map(x=>(x-m)**2)));};
function rsi(a,p=14){if(a.length<=p)return null;let g=0,l=0;for(let i=1;i<=p;i++){const d=a[i]-a[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=p;l/=p;for(let i=p+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;}return l===0?(g===0?50:100):100-100/(1+g/l);}
function trueRanges(c){return c.map((x,i)=>i===0?+x[2]-+x[3]:Math.max(+x[2]-+x[3],Math.abs(+x[2]-+c[i-1][4]),Math.abs(+x[3]-+c[i-1][4])));}
function atr(c,p){const tr=trueRanges(c);return tr.length>p?mean(tr.slice(-p)):null;}
function rollingRsi(a,p){const out=Array(a.length).fill(null);for(let i=p;i<a.length;i++)out[i]=rsi(a.slice(0,i+1),p);return out;}
function kama(a,p=10,fast=2,slow=30){if(a.length<p+1)return null;const change=Math.abs(a.at(-1)-a[a.length-p-1]),vol=sum(a.slice(-p).map((x,i)=>Math.abs(x-a[a.length-p-1+i]))),er=vol?change/vol:0,sc=(er*(2/(fast+1)-2/(slow+1))+2/(slow+1))**2;let v=a[a.length-p-1];for(let i=a.length-p;i<a.length;i++){const ch=Math.abs(a[i]-a[i-p]),vv=sum(a.slice(i-p+1,i+1).map((x,j)=>Math.abs(x-a[i-p+j]))),e=vv?ch/vv:0,k=(e*(2/(fast+1)-2/(slow+1))+2/(slow+1))**2;v+=k*(a[i]-v);}return finite(v);}
function parabolic(c,step=.02,max=.2){if(c.length<3)return null;let bull=+c[1][4]>=+c[0][4],sar=bull?Math.min(+c[0][3],+c[1][3]):Math.max(+c[0][2],+c[1][2]),ep=bull?Math.max(+c[0][2],+c[1][2]):Math.min(+c[0][3],+c[1][3]),af=step,lastFlip=false;for(let i=2;i<c.length;i++){let next=sar+af*(ep-sar),flipped=false;if(bull){next=Math.min(next,+c[i-1][3],+c[i-2][3]);if(+c[i][3]<next){bull=false;flipped=true;next=ep;ep=+c[i][3];af=step;}else if(+c[i][2]>ep){ep=+c[i][2];af=Math.min(max,af+step);}}else{next=Math.max(next,+c[i-1][2],+c[i-2][2]);if(+c[i][2]>next){bull=true;flipped=true;next=ep;ep=+c[i][2];af=step;}else if(+c[i][3]<ep){ep=+c[i][3];af=Math.min(max,af+step);}}sar=next;lastFlip=flipped;}return {sar,bull,lastFlip};}
function supertrend(c,p=10,mult=3){if(c.length<=p)return null;const trs=trueRanges(c);let upper=0,lower=0,trend=1,line=null;for(let i=0;i<c.length;i++){if(i<p-1)continue;const a=mean(trs.slice(i-p+1,i+1)),mid=(+c[i][2]+ +c[i][3])/2,bu=mid+mult*a,bl=mid-mult*a;if(i===p-1){upper=bu;lower=bl;trend=+c[i][4]>=mid?1:-1;}else{upper=bu<upper||+c[i-1][4]>upper?bu:upper;lower=bl>lower||+c[i-1][4]<lower?bl:lower;if(trend===1&&+c[i][4]<lower)trend=-1;else if(trend===-1&&+c[i][4]>upper)trend=1;}line=trend===1?lower:upper;}return {line,trend};}
function quantitativeAnalysis(input){
 const raw=Array.isArray(input)?input:[];
 const c=raw.filter(x=>Array.isArray(x)&&x.length>=6&&[0,1,2,3,4,5].every(i=>Number.isFinite(Number(x[i])))&&+x[2]>=+x[3]&&+x[5]>=0&&+x[1]>0&&+x[4]>0);
 const o=c.map(x=>+x[1]),h=c.map(x=>+x[2]),l=c.map(x=>+x[3]),cl=c.map(x=>+x[4]),v=c.map(x=>+x[5]),n=c.length,last=c.at(-1),price=cl.at(-1);
 const groups=[];const add=(id,label,value,unit='عدد')=>({id,label,group:'',value:finite(value),unit,available:Number.isFinite(value)});const push=(name,items)=>{items.forEach(x=>x.group=name);groups.push({name,items});};
 const mid=(p)=>n>=p?(highest(h,p)+lowest(l,p))/2:null;
 // 1 Ichimoku cloud
 const ten=mid(9),kij=mid(26),spanB=mid(52),spanA=ten!==null&&kij!==null?(ten+kij)/2:null,cloudTop=spanA!==null&&spanB!==null?Math.max(spanA,spanB):null,cloudBot=spanA!==null&&spanB!==null?Math.min(spanA,spanB):null;
 push('ابر ایچیموکو',[
 add('ichiTenkan_q','تنکان‌سن ۹',ten,'قیمت'),add('ichiKijun_q','کیجون‌سن ۲۶',kij,'قیمت'),add('ichiSenkouA_q','سنکو اسپن A',spanA,'قیمت'),add('ichiSenkouB_q','سنکو اسپن B',spanB,'قیمت'),add('ichiCloudThicknessPct_q','ضخامت ابر',cloudBot?((cloudTop-cloudBot)/cloudBot*100):null,'درصد'),add('ichiPriceAboveCloud_q','قیمت بالای ابر',cloudTop!==null&&price>cloudTop?1:cloudBot!==null&&price<cloudBot?0:null,'بله/خیر'),add('ichiTenkanKijunSpreadPct_q','فاصله تنکان تا کیجون',ten!==null&&kij?pct(ten,kij):null,'درصد'),add('ichiPriceKijunDistancePct_q','فاصله قیمت تا کیجون',kij?pct(price,kij):null,'درصد'),add('ichiCloudBullish_q','ابر صعودی',spanA!==null&&spanB!==null?(spanA>spanB?1:0):null,'بله/خیر'),add('ichiChikouClearance_q','فاصله چیکو از قیمت ۲۶ کندل قبل',n>26?pct(price,cl[n-27]):null,'درصد')
 ]);
 // 2 Parabolic SAR variants
 const ps=parabolic(c),psFast=parabolic(c,.03,.3),psSlow=parabolic(c,.01,.1);
 push('پارابولیک سار',[
 add('psarStandard_q','پارابولیک سار استاندارد',ps?.sar,'قیمت'),add('psarFast_q','پارابولیک سار سریع',psFast?.sar,'قیمت'),add('psarSlow_q','پارابولیک سار آهسته',psSlow?.sar,'قیمت'),add('psarStandardDirection_q','جهت سار استاندارد',ps?ps.bull?1:0:null,'بله/خیر'),add('psarFastDirection_q','جهت سار سریع',psFast?psFast.bull?1:0:null,'بله/خیر'),add('psarSlowDirection_q','جهت سار آهسته',psSlow?psSlow.bull?1:0:null,'بله/خیر'),add('psarDistancePct_q','فاصله قیمت از سار',ps?.sar?pct(price,ps.sar):null,'درصد'),add('psarFastSlowGapPct_q','فاصله سار سریع و آهسته',psFast?.sar&&psSlow?.sar?pct(psFast.sar,psSlow.sar):null,'درصد'),add('psarFlipRecent_q','تغییر جهت سار در آخرین کندل',ps? (ps.lastFlip?1:0):null,'بله/خیر'),add('psarAbovePrice_q','سار بالای قیمت',ps?ps.sar>price?1:0:null,'بله/خیر')
 ]);
 // 3 Supertrend
 const st10=supertrend(c,10,3),st7=supertrend(c,7,2),st14=supertrend(c,14,2),stWide=supertrend(c,10,4);
 push('سوپرترند چندپارامتری',[
 add('supertrend10x3Line_q','خط سوپرترند ۱۰×۳',st10?.line,'قیمت'),add('supertrend7x2Line_q','خط سوپرترند ۷×۲',st7?.line,'قیمت'),add('supertrend14x2Line_q','خط سوپرترند ۱۴×۲',st14?.line,'قیمت'),add('supertrend10x4Line_q','خط سوپرترند ۱۰×۴',stWide?.line,'قیمت'),add('supertrend10x3Direction_q','جهت سوپرترند ۱۰×۳',st10?st10.trend:null,'جهت'),add('supertrend7x2Direction_q','جهت سوپرترند ۷×۲',st7?st7.trend:null,'جهت'),add('supertrend14x2Direction_q','جهت سوپرترند ۱۴×۲',st14?st14.trend:null,'جهت'),add('supertrend10x4Direction_q','جهت سوپرترند ۱۰×۴',stWide?stWide.trend:null,'جهت'),add('supertrendConsensus_q','اجماع جهت سوپرترندها',[st10,st7,st14,stWide].every(Boolean)?[st10,st7,st14,stWide].reduce((s,x)=>s+x.trend,0)/4:null,'امتیاز جهت'),add('supertrendDistancePct_q','فاصله قیمت از خط سوپرترند',st10?.line?pct(price,st10.line):null,'درصد')
 ]);
 // 4 Kaufman adaptive averages
 const kama10=kama(cl,10),kama20=kama(cl,20),kama30=kama(cl,30),er=(p)=>n>p?Math.abs(price-cl[n-p-1])/sum(cl.slice(-p).map((x,i)=>Math.abs(x-cl[n-p-1+i]))):null;
 push('میانگین تطبیقی کافمن',[
 add('kama10_q','KAMA ۱۰',kama10,'قیمت'),add('kama20_q','KAMA ۲۰',kama20,'قیمت'),add('kama30_q','KAMA ۳۰',kama30,'قیمت'),add('kama10DistancePct_q','فاصله قیمت تا KAMA10',kama10?pct(price,kama10):null,'درصد'),add('kama20DistancePct_q','فاصله قیمت تا KAMA20',kama20?pct(price,kama20):null,'درصد'),add('kama10SlopePct_q','شیب KAMA10',n>10?pct(kama10,kama(cl.slice(0,-1),10)):null,'درصد'),add('kama20SlopePct_q','شیب KAMA20',n>20?pct(kama20,kama(cl.slice(0,-1),20)):null,'درصد'),add('efficiencyRatio10_q','نسبت کارایی ۱۰',er(10),'نسبت'),add('efficiencyRatio20_q','نسبت کارایی ۲۰',er(20),'نسبت'),add('kamaAlignment_q','چیدمان KAMA10/20/30',kama10!==null&&kama20!==null&&kama30!==null?(kama10>kama20&&kama20>kama30?1:kama10<kama20&&kama20<kama30?-1:0):null,'جهت')
 ]);
 // 5 Relative Vigor Index
 const rviSeries=c.map((x,i)=>{const range=+x[2]-+x[3];return range?(+x[4]-+x[1])/range:null;});
 const rvi=sma(rviSeries.filter(Number.isFinite),10),rviSignal=sma(rviSeries.filter(Number.isFinite),4),rviPrev=sma(rviSeries.filter(Number.isFinite).slice(0,-1),10);
 const rviCross=rvi!==null&&rviSignal!==null&&rviPrev!==null?(rvi>rviSignal&&rviPrev<=rviSignal?1:rvi<rviSignal&&rviPrev>=rviSignal?-1:0):null;
 push('شاخص قدرت نسبی RVI',[
 add('rvi10_q','RVI ده‌دوره‌ای',rvi,'نسبت'),add('rviSignal4_q','خط سیگنال RVI چهار',rviSignal,'نسبت'),add('rviSpread_q','فاصله RVI از سیگنال',rvi!==null&&rviSignal!==null?rvi-rviSignal:null,'نسبت'),add('rviCross_q','تقاطع RVI و سیگنال',rviCross,'جهت'),add('rviSlope_q','شیب RVI',rvi!==null&&rviPrev!==null?rvi-rviPrev:null,'نسبت'),add('rviPositive_q','RVI مثبت',rvi!==null?(rvi>0?1:0):null,'بله/خیر'),add('rviSignalPositive_q','سیگنال RVI مثبت',rviSignal!==null?(rviSignal>0?1:0):null,'بله/خیر'),add('rviBullishState_q','وضعیت صعودی RVI',rvi!==null&&rviSignal!==null?(rvi>rviSignal&&rvi>0?1:0):null,'بله/خیر'),add('rviBearishState_q','وضعیت نزولی RVI',rvi!==null&&rviSignal!==null?(rvi<rviSignal&&rvi<0?1:0):null,'بله/خیر'),add('rviCurrentBodyRatio_q','نسبت بدنه کندل جاری',last&&+last[2]>+last[3]?(+last[4]-+last[1])/(+last[2]-+last[3]):null,'نسبت')
 ]);
 // 6 Stochastic RSI
 const rsis=rollingRsi(cl,14),rNow=rsis.at(-1),rWindow=rsis.slice(-14).filter(Number.isFinite),rMin=rWindow.length===14?Math.min(...rWindow):null,rMax=rWindow.length===14?Math.max(...rWindow):null,stR=rMin!==null&&rMax!==rMin?(rNow-rMin)/(rMax-rMin)*100:null;
 const stRSeries=rsis.map((x,i)=>{const w=rsis.slice(Math.max(0,i-13),i+1).filter(Number.isFinite);return x!==null&&w.length===14&&Math.max(...w)!==Math.min(...w)?(x-Math.min(...w))/(Math.max(...w)-Math.min(...w))*100:null;});
 const stRk=stRSeries.at(-1),stRd=mean(stRSeries.slice(-3).filter(Number.isFinite));
 push('استوکاستیک RSI',[
 add('stochRsiK_q','استوکاستیک RSI خط K',stRk,'شاخص'),add('stochRsiD_q','استوکاستیک RSI خط D',stRd,'شاخص'),add('stochRsiSpread_q','فاصله K و D',stRk!==null&&stRd!==null?stRk-stRd:null,'شاخص'),add('stochRsiOverbought_q','ناحیه اشباع خرید',stRk!==null?(stRk>=80?1:0):null,'بله/خیر'),add('stochRsiOversold_q','ناحیه اشباع فروش',stRk!==null?(stRk<=20?1:0):null,'بله/خیر'),add('stochRsiKChange_q','تغییر K نسبت به کندل قبل',stRSeries.length>1&&Number.isFinite(stRSeries.at(-2))&&stRk!==null?stRk-stRSeries.at(-2):null,'شاخص'),add('stochRsiBullCross_q','تقاطع صعودی K/D',stRSeries.length>3&&stRk!==null&&stRd!==null&&stRSeries.at(-2)!==null? (stRk>stRd&&stRSeries.at(-2)<=mean(stRSeries.slice(-4,-1).filter(Number.isFinite))?1:0):null,'بله/خیر'),add('stochRsiRange_q','دامنه K در ۱۴ دوره',rMin!==null&&rMax!==null?rMax-rMin:null,'شاخص'),add('stochRsiDistance50_q','فاصله K از سطح ۵۰',stRk!==null?stRk-50:null,'شاخص'),add('stochRsiMidlineState_q','موقعیت K نسبت به ۵۰',stRk!==null?(stRk>50?1:0):null,'بله/خیر')
 ]);
 // 7 Connors RSI components
 const streakSeries=[];for(let i=0;i<cl.length;i++){if(i===0){streakSeries.push(0);continue;}const d=cl[i]-cl[i-1],prior=streakSeries[i-1];streakSeries.push(d===0?0:prior===0||Math.sign(prior)!==Math.sign(d)?Math.sign(d):prior+Math.sign(d));}
 const streak=streakSeries.at(-1)??null;
 const streakRsi=streakSeries.length>2?rsi(streakSeries,2):null;
 const roc1=cl.length>1?pct(price,cl[n-2]):null;const rocRank=(()=>{const a=cl.slice(1).map((x,i)=>pct(x,cl[i])).slice(-100);return a.length>=20&&roc1!==null?a.filter(x=>x<=roc1).length/a.length*100:null;})();
 const crsi=(()=>{const a=rsi(cl,3);return a!==null&&streakRsi!==null&&rocRank!==null?(a+streakRsi+rocRank)/3:null;})();
 push('شاخص کانرز',[
 add('connorsRsi3_q','RSI سه‌دوره‌ای کانرز',rsi(cl,3),'شاخص'),add('connorsStreak_q','طول زنجیره بازده',streak,'کندل'),add('connorsStreakRsi_q','RSI زنجیره',streakRsi,'شاخص'),add('connorsPercentRank_q','رتبه درصدی بازده یک‌دوره',rocRank,'درصد'),add('connorsComposite_q','ترکیب Connors RSI',crsi,'شاخص'),add('connorsOversold_q','اشباع فروش کانرز زیر ۲۰',crsi!==null?(crsi<20?1:0):null,'بله/خیر'),add('connorsOverbought_q','اشباع خرید کانرز بالای ۸۰',crsi!==null?(crsi>80?1:0):null,'بله/خیر'),add('connorsStreakAbs_q','قدر مطلق طول زنجیره',streak!==null?Math.abs(streak):null,'کندل'),add('connorsReturnRankDistance_q','فاصله رتبه بازده از ۵۰',rocRank!==null?rocRank-50:null,'درصد'),add('connorsCompositeDistance50_q','فاصله شاخص ترکیبی از ۵۰',crsi!==null?crsi-50:null,'شاخص')
 ]);
 // 8 Chaikin money flow family
 const mfm=c.map(x=>{const hh=+x[2],ll=+x[3],cc=+x[4];return hh===ll?0:((cc-ll)-(hh-cc))/(hh-ll);}),mfv=mfm.map((x,i)=>x*v[i]);
 const cmf=p=>n>=p&&sum(v.slice(-p))?sum(mfv.slice(-p))/sum(v.slice(-p)):null;
 const cmf3=cmf(3),cmf10=cmf(10),cmf20=cmf(20),adLine=mfv.reduce((s,x)=>s+x,0),adPrev=mfv.slice(0,-1).reduce((s,x)=>s+x,0);
 push('جریان چایکین و انباشت توزیع',[
 add('chaikinMoneyFlow3_q','جریان پول چایکین ۳',cmf3,'نسبت'),add('chaikinMoneyFlow10_q','جریان پول چایکین ۱۰',cmf10,'نسبت'),add('chaikinMoneyFlow20_q','جریان پول چایکین ۲۰',cmf20,'نسبت'),add('chaikinOscillator_q','نوسانگر چایکین EMA3-EMA10',ema(mfv,3)!==null&&ema(mfv,10)!==null?ema(mfv,3)-ema(mfv,10):null,'حجم'),add('accumulationDistribution_q','خط انباشت/توزیع',n?adLine:null,'حجم'),add('accumulationDistributionChange_q','تغییر خط انباشت/توزیع',n>1?adLine-adPrev:null,'حجم'),add('moneyFlowMultiplierCurrent_q','ضریب جریان پول کندل جاری',mfm.at(-1),'نسبت'),add('moneyFlowVolumeCurrent_q','حجم جریان پول جاری',mfv.at(-1),'حجم'),add('chaikinBullishState_q','وضعیت مثبت CMF20',cmf20!==null?(cmf20>0?1:0):null,'بله/خیر'),add('chaikinFlowDivergence_q','اختلاف جهت CMF10 و قیمت',cmf10!==null&&n>10?(Math.sign(cmf10)!==Math.sign(pct(price,cl[n-11]))?1:0):null,'بله/خیر')
 ]);
 // 9 rolling anchored VWAP family (anchors are rolling windows, not exchange session VWAP)
 const vwap=p=>n>=p&&sum(v.slice(-p))?sum(cl.slice(-p).map((x,i)=>x*v.slice(-p)[i]))/sum(v.slice(-p)):null;
 const vw5=vwap(5),vw10=vwap(10),vw30=vwap(30),vw60=vwap(60);
 push('VWAP پنجره‌ای',[
 add('rollingVwap5_q','VWAP پنجره ۵',vw5,'قیمت'),add('rollingVwap10_q','VWAP پنجره ۱۰',vw10,'قیمت'),add('rollingVwap30_q','VWAP پنجره ۳۰',vw30,'قیمت'),add('rollingVwap60_q','VWAP پنجره ۶۰',vw60,'قیمت'),add('rollingVwap5Distance_q','فاصله قیمت تا VWAP5',vw5?pct(price,vw5):null,'درصد'),add('rollingVwap10Distance_q','فاصله قیمت تا VWAP10',vw10?pct(price,vw10):null,'درصد'),add('rollingVwap30Distance_q','فاصله قیمت تا VWAP30',vw30?pct(price,vw30):null,'درصد'),add('rollingVwap60Distance_q','فاصله قیمت تا VWAP60',vw60?pct(price,vw60):null,'درصد'),add('rollingVwapStack_q','چیدمان VWAP5/10/30',vw5!==null&&vw10!==null&&vw30!==null?(vw5>vw10&&vw10>vw30?1:vw5<vw10&&vw10<vw30?-1:0):null,'جهت'),add('rollingVwapVolumeCoverage_q','پوشش حجم VWAP30 از ۶۰',n>=60&&sum(v.slice(-60))?sum(v.slice(-30))/sum(v.slice(-60)):null,'نسبت')
 ]);
 // 10 alternate pivots: Woodie, Fibonacci, DeMark
 const pbar=c.at(-2),ph=pbar?+pbar[2]:null,pl=pbar?+pbar[3]:null,pc=pbar?+pbar[4]:null,po=pbar?+pbar[1]:null,range=ph!==null?ph-pl:null,woodie=ph!==null?(ph+pl+2*pc)/4:null,demark=ph!==null?(pc<po?(ph+2*pl+pc)/4:pc>po?(2*ph+pl+pc)/4:(ph+pl+2*pc)/4):null;
 push('پیوت‌های وودی و دیمارک',[
 add('woodiePivot_q','پیوت وودی',woodie,'قیمت'),add('woodieR1_q','مقاومت وودی R1',woodie!==null?2*woodie-pl:null,'قیمت'),add('woodieS1_q','حمایت وودی S1',woodie!==null?2*woodie-ph:null,'قیمت'),add('woodieR2_q','مقاومت وودی R2',woodie!==null?woodie+range:null,'قیمت'),add('woodieS2_q','حمایت وودی S2',woodie!==null?woodie-range:null,'قیمت'),add('demarkPivot_q','پیوت دیمارک',demark,'قیمت'),add('fibPivotR1_q','مقاومت فیبوناچی R1',ph!==null?ppFib(0.382):null,'قیمت'),add('fibPivotS1_q','حمایت فیبوناچی S1',ph!==null?ppFib(-0.382):null,'قیمت'),add('fibPivotR2_q','مقاومت فیبوناچی R2',ph!==null?ppFib(0.618):null,'قیمت'),add('fibPivotS2_q','حمایت فیبوناچی S2',ph!==null?ppFib(-0.618):null,'قیمت')
 ]);
 function ppFib(k){const pp=(ph+pl+pc)/3;return pp+k*range;}
 // 11 candle anatomy and gap diagnostics
 const body=c.map((x)=>Math.abs(+x[4]-+x[1])),rng=c.map(x=>+x[2]-+x[3]),upper=c.map(x=>+x[2]-Math.max(+x[1],+x[4])),lower=c.map(x=>Math.min(+x[1],+x[4])-+x[3]);
 const gap=c.map((x,i)=>i?+x[1]-+c[i-1][4]:0),validRange=rng.at(-1);
 push('ریخت‌شناسی کندل و گپ',[
 add('candleBodyToRangeCurrent_q','نسبت بدنه به دامنه جاری',validRange?body.at(-1)/validRange:null,'نسبت'),add('candleUpperShadowRatio_q','نسبت سایه بالایی جاری',validRange?upper.at(-1)/validRange:null,'نسبت'),add('candleLowerShadowRatio_q','نسبت سایه پایینی جاری',validRange?lower.at(-1)/validRange:null,'نسبت'),add('candleBodyMedian20_q','میانه اندازه بدنه ۲۰',n>=20?([...body.slice(-20)].sort((a,b)=>a-b)[9]+[...body.slice(-20)].sort((a,b)=>a-b)[10])/2:null,'قیمت'),add('candleRangePercentile20_q','رتبه دامنه کندل جاری در ۲۰',n>=20?rng.slice(-20).filter(x=>x<=validRange).length/20*100:null,'درصد'),add('candleGapCurrentPct_q','گپ بازشدن جاری',n>1?pct(+last[1],+c[n-2][4]):null,'درصد'),add('candleGapMean10Pct_q','میانگین قدرمطلق گپ ۱۰',n>=11?mean(gap.slice(-10).map((x,i)=>Math.abs(x)/(cl[n-10+i-1]||1)*100)):null,'درصد'),add('candleCloseLocation_q','موقعیت بسته‌شدن در دامنه',validRange?(price-+last[3])/validRange:null,'نسبت'),add('candleBodyDirection_q','جهت بدنه کندل جاری',last?(price>+last[1]?1:price<+last[1]?-1:0):null,'جهت'),add('candleInsidePrevious_q','کندل داخلی نسبت به قبلی',n>1?(+last[2]<=+c[n-2][2]&&+last[3]>=+c[n-2][3]?1:0):null,'بله/خیر')
 ]);
 // 12 UTC time seasonality and sample coverage
 const dates=c.map(x=>new Date(+x[0]));const utcHour=dates.at(-1)?.getUTCHours(),utcDay=dates.at(-1)?.getUTCDay();
 const byHour=Array.from({length:24},(_,hr)=>c.map((x,i)=>({x,i})).filter(z=>dates[z.i].getUTCHours()===hr));
 const hourRows=byHour[utcHour]||[];const hourRets=hourRows.slice(1).map((z,i)=>cl[z.i]/cl[hourRows[i].i]-1);
 const weekdayRows=c.map((x,i)=>({x,i})).filter(z=>dates[z.i].getUTCDay()===utcDay);const weekdayRets=weekdayRows.slice(1).map((z,i)=>cl[z.i]/cl[weekdayRows[i].i]-1);
 const hourCounts=byHour.map(a=>a.length),hourMean=hourRets.length?mean(hourRets)*100:null,weekdayMean=weekdayRets.length?mean(weekdayRets)*100:null;
 push('زمان‌بندی UTC و پوشش نمونه',[
 add('utcHourCurrent_q','ساعت UTC کندل جاری',Number.isFinite(utcHour)?utcHour:null,'ساعت'),add('utcWeekdayCurrent_q','روز هفته UTC کندل جاری',Number.isFinite(utcDay)?utcDay:null,'روز'),add('utcWeekendFlag_q','قرارگیری در آخر هفته UTC',Number.isFinite(utcDay)?(utcDay===0||utcDay===6?1:0):null,'بله/خیر'),add('sameUtcHourObservationCount_q','تعداد نمونه‌های ساعت UTC جاری',n?hourRows.length:null,'کندل'),add('sameUtcHourMeanReturn_q','میانگین بازده بین کندل‌های ساعت مشابه',hourMean,'درصد'),add('sameUtcWeekdayObservationCount_q','تعداد نمونه‌های روز هفته مشابه',n?weekdayRows.length:null,'کندل'),add('sameUtcWeekdayMeanReturn_q','میانگین بازده روز هفته مشابه',weekdayMean,'درصد'),add('utcHourCoverageRatio_q','نسبت پوشش ساعت‌های روز',n?hourCounts.filter(x=>x>0).length/24:null,'نسبت'),add('utcHourMaxSampleCount_q','بیشترین تعداد نمونه یک ساعت',n?Math.max(...hourCounts):null,'کندل'),add('utcTimeSpanDays_q','طول پوشش زمانی داده',n>1?(+last[0]-+c[0][0])/86400000:null,'روز')
 ]);
 const metrics=groups.flatMap(g=>g.items);
 return {metrics,metricCount:metrics.length,availableCount:metrics.filter(x=>x.available).length,groups:groups.map(g=>g.name),candleCount:n,note:'این ۱۲۰ سنجه توصیفی و محاسباتی‌اند. VWAPهای این مجموعه پنجره‌ای هستند و جایگزین VWAP جلسه معاملاتی نیستند؛ سنجه‌های زمانی از مهرزمان UTC کندل‌ها استفاده می‌کنند. این خروجی پیش‌بینی یا توصیه معامله نیست.'};
}
module.exports={quantitativeAnalysis,parabolic,supertrend,kama};
