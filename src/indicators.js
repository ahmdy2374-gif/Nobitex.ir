function ema(values, period) {
  if (!Array.isArray(values) || period < 1 || values.length < period) return [];
  const alpha = 2 / (period + 1);
  const out = Array(values.length).fill(null);
  let current = values.slice(0, period).reduce((a,b)=>a+b,0)/period;
  out[period-1] = current;
  for (let i=period;i<values.length;i++) { current = values[i]*alpha + current*(1-alpha); out[i] = current; }
  return out;
}
function rsi(values, period=14) {
  if (values.length <= period) return [];
  let gain=0, loss=0;
  for(let i=1;i<=period;i++){const d=values[i]-values[i-1];gain+=Math.max(d,0);loss+=Math.max(-d,0);}
  let avgG=gain/period, avgL=loss/period; const out=Array(values.length).fill(null);
  out[period]=avgL===0?100:100-100/(1+avgG/avgL);
  for(let i=period+1;i<values.length;i++){const d=values[i]-values[i-1];avgG=(avgG*(period-1)+Math.max(d,0))/period;avgL=(avgL*(period-1)+Math.max(-d,0))/period;out[i]=avgL===0?100:100-100/(1+avgG/avgL);}
  return out;
}
function scanCandles(candles) {
  const closes=candles.map(c=>Number(c[4]));
  if(closes.length<50) return {status:'insufficient',reason:'حداقل ۵۰ کندل لازم است'};
  const fast=ema(closes,20), slow=ema(closes,50), momentum=rsi(closes,14);
  const i=closes.length-1, prev=i-1;
  const direction=fast[i]>slow[i]?'صعودی':'نزولی';
  const crossedUp=fast[prev]<=slow[prev]&&fast[i]>slow[i];
  const crossedDown=fast[prev]>=slow[prev]&&fast[i]<slow[i];
  const signal=crossedUp?'تقاطع صعودی':crossedDown?'تقاطع نزولی':direction;
  return {status:'ok',direction,signal,close:closes[i],ema20:fast[i],ema50:slow[i],rsi14:momentum[i]};
}
module.exports={ema,rsi,scanCandles};
