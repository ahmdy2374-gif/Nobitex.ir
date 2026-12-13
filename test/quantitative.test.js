'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {quantitativeAnalysis,parabolic,supertrend,kama}=require('../src/quantitative');
const {advancedAnalysis}=require('../src/advanced');
const {extendedAnalysis}=require('../src/extended');
const {professionalAnalysis}=require('../src/professional');
function candles(n=220){return Array.from({length:n},(_,i)=>{const close=100+i*.11+Math.sin(i/4)*1.8+Math.cos(i/13)*.7;const open=close+Math.sin(i*1.7)*.35;return [String(1700000000000+i*3600000),open,Math.max(open,close)+.7,Math.min(open,close)-.8,close,800+i*3+(i%9)*17,0,0,'1'];});}
const book={bids:[['100','4']],asks:[['101','5']]};
test('quantitative analysis returns exactly 120 uniquely identified metrics in 12 groups of 10',()=>{const r=quantitativeAnalysis(candles());assert.equal(r.metricCount,120);assert.equal(r.groups.length,12);assert.equal(new Set(r.metrics.map(x=>x.id)).size,120);for(const g of r.groups)assert.equal(r.metrics.filter(x=>x.group===g).length,10);});
test('quantitative identifiers do not overlap any of the previous 240 metric identifiers',()=>{const c=candles(),old=[...advancedAnalysis(c,book).metrics,...extendedAnalysis(c,book).metrics,...professionalAnalysis(c,book).metrics],next=quantitativeAnalysis(c),ids=new Set(old.map(x=>x.id));assert.equal(old.length,240);assert.equal(next.metrics.filter(x=>ids.has(x.id)).length,0);});
test('all available quantitative values are finite and bounded indicators respect their domains',()=>{const r=quantitativeAnalysis(candles());for(const m of r.metrics)if(m.value!==null)assert.ok(Number.isFinite(m.value),m.id);for(const id of ['stochRsiK_q','stochRsiD_q']){const x=r.metrics.find(m=>m.id===id);if(x.value!==null)assert.ok(x.value>=0&&x.value<=100,id)}for(const id of ['efficiencyRatio10_q','efficiencyRatio20_q']){const x=r.metrics.find(m=>m.id===id);if(x.value!==null)assert.ok(x.value>=0&&x.value<=1,id)}});
test('insufficient history yields null for indicators requiring longer samples',()=>{const r=quantitativeAnalysis(candles(8));assert.equal(r.metricCount,120);assert.equal(r.metrics.find(x=>x.id==='ichiSenkouB_q').value,null);assert.equal(r.metrics.find(x=>x.id==='rollingVwap60_q').value,null);assert.equal(r.metrics.find(x=>x.id==='kama30_q').value,null)});
test('empty and malformed candles do not crash or emit non-finite numbers',()=>{for(const input of [[],null,[['x','bad',1,2,3,4]]]){const r=quantitativeAnalysis(input);assert.equal(r.metricCount,120);for(const m of r.metrics)assert.ok(m.value===null||Number.isFinite(m.value),m.id)}});
test('flat candles do not create infinities in adaptive trend or supertrend calculations',()=>{const c=Array.from({length:80},(_,i)=>[String(1700000000000+i*60000),100,101,99,100,10,0,0,'1']);const r=quantitativeAnalysis(c);for(const m of r.metrics)assert.ok(m.value===null||Number.isFinite(m.value),m.id);assert.equal(kama(c.map(x=>x[4]),10),100);assert.ok(supertrend(c,10,3));assert.ok(parabolic(c));});
