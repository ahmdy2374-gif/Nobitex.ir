const test=require('node:test');
const assert=require('node:assert/strict');
const {advancedAnalysis,orderBookMetrics,ema,rsi,atr}=require('../src/advanced');
function candles(n=120){return Array.from({length:n},(_,i)=>{const close=100+i*.25+Math.sin(i/3);return [String(i),close-.15,close+1.1,close-1.0,close,1000+i*3,0,0,'1']});}
test('advanced analysis returns exactly 60 uniquely identified metrics in six groups',()=>{
 const result=advancedAnalysis(candles(),{bids:[[129,3],[128,4]],asks:[[130,2],[131,5]]});
 assert.equal(result.metrics.length,60);assert.equal(new Set(result.metrics.map(x=>x.id)).size,60);assert.equal(result.groups.length,6);assert.ok(result.availableCount>50);
});
test('all six groups contain ten metrics each',()=>{
 const result=advancedAnalysis(candles(),{});for(const group of result.groups)assert.equal(result.metrics.filter(x=>x.group===group).length,10);
});
test('order book metrics return unavailable values for an empty book',()=>{
 const result=orderBookMetrics(null);assert.equal(result.spreadPct,null);assert.equal(result.imbalance20,null);
});
test('order book imbalance is bounded and spread is nonnegative',()=>{
 const result=orderBookMetrics({bids:[[99,5],[98,2]],asks:[[101,3],[102,2]]});assert.ok(result.imbalance5>=-1&&result.imbalance5<=1);assert.ok(result.spreadPct>0);assert.ok(result.midPrice>99&&result.midPrice<101);
});
test('indicator helpers handle insufficient history without fabricated values',()=>{
 assert.equal(ema([1,2],3),null);assert.equal(rsi([1,2],14),null);assert.equal(atr(candles(10),14),null);
});

test('flat price series has neutral RSI and MFI rather than a false overbought reading',()=>{
 const flat=Array.from({length:40},(_,i)=>[String(i),'10','10','10','10','0','0','0','1']);
 assert.equal(rsi(flat.map(x=>+x[4]),14),50);
 const {advancedAnalysis}=require('../src/advanced');
 assert.equal(advancedAnalysis(flat,{}).metrics.find(x=>x.id==='mfi14').value,50);
});
