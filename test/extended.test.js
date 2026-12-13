const test=require('node:test');
const assert=require('node:assert/strict');
const {extendedAnalysis,regression,corr}=require('../src/extended');
function candles(n=220){return Array.from({length:n},(_,i)=>{const close=100+i*.17+Math.sin(i/3);const open=close-.12;return [String(i),open,close+0.9,close-0.8,close,900+i*2,0,0,'1'];});}
const book={bids:Array.from({length:20},(_,i)=>[100-i*.1,5+i*.2]),asks:Array.from({length:20},(_,i)=>[100.2+i*.1,4+i*.1])};
test('extended analysis returns exactly 60 unique new metrics across six groups',()=>{const r=extendedAnalysis(candles(),book);assert.equal(r.metricCount,60);assert.equal(new Set(r.metrics.map(x=>x.id)).size,60);assert.equal(r.groups.length,6);for(const g of r.groups)assert.equal(r.metrics.filter(x=>x.group===g).length,10);});
test('extended metric identifiers do not overlap base analysis identifiers',()=>{const base=require('../src/advanced').advancedAnalysis(candles(),book);const ext=extendedAnalysis(candles(),book);const ids=new Set(base.metrics.map(x=>x.id));assert.equal(ext.metrics.filter(x=>ids.has(x.id)).length,0);});
test('insufficient candle history reports unavailable metrics rather than fabricated values',()=>{const r=extendedAnalysis(candles(8),null);assert.equal(r.metricCount,60);assert.equal(r.metrics.find(x=>x.id==='sma200').value,null);assert.equal(r.metrics.find(x=>x.id==='bidTop5Concentration').value,null);});
test('regression and correlation handle perfect linear and constant series',()=>{const r=regression([1,2,3,4,5]);assert.equal(r.slope,1);assert.equal(r.r2,1);assert.equal(corr([1,2,3],[2,4,6]),1);assert.equal(corr([1,1,1],[2,3,4]),null);});
test('risk, volume and book metrics stay finite on valid market data',()=>{const r=extendedAnalysis(candles(),book);for(const m of r.metrics)if(m.value!==null)assert.ok(Number.isFinite(m.value),m.id);const spread=r.metrics.find(x=>x.id==='historicalVaR95_20');assert.ok(spread.available);});
