'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {professionalAnalysis}=require('../src/professional');
const {advancedAnalysis}=require('../src/advanced');
const {extendedAnalysis}=require('../src/extended');
function candles(n=220){return Array.from({length:n},(_,i)=>{const close=100+i*.17+Math.sin(i/3)+Math.cos(i/11)*.4;const open=close-.12+Math.sin(i)*.08;return [String(1700000000000+i*3600000),open,Math.max(open,close)+.9,Math.min(open,close)-.8,close,900+i*2+(i%7)*13,0,0,'1'];});}
const book={bids:Array.from({length:20},(_,i)=>[120-i*.1,5+i*.2]),asks:Array.from({length:20},(_,i)=>[120.2+i*.1,4+i*.1])};
test('professional analysis returns exactly 120 unique metrics in 12 groups of 10',()=>{const r=professionalAnalysis(candles(),book);assert.equal(r.metricCount,120);assert.equal(r.groups.length,12);assert.equal(new Set(r.metrics.map(x=>x.id)).size,120);for(const g of r.groups)assert.equal(r.metrics.filter(x=>x.group===g).length,10);});
test('professional identifiers do not overlap the previous 120 metrics',()=>{const c=candles(),old=[...advancedAnalysis(c,book).metrics,...extendedAnalysis(c,book).metrics],next=professionalAnalysis(c,book);const ids=new Set(old.map(x=>x.id));assert.equal(old.length,120);assert.equal(next.metrics.filter(x=>ids.has(x.id)).length,0);});
test('all available values are finite and key calculations remain within expected bounds',()=>{const r=professionalAnalysis(candles(),book);for(const m of r.metrics)if(m.value!==null)assert.ok(Number.isFinite(m.value),m.id);const will=r.metrics.find(x=>x.id==='williamsR14_pro').value;assert.ok(will<=0&&will>=-100);const stoch=r.metrics.find(x=>x.id==='stochasticD14_pro').value;assert.ok(stoch>=0&&stoch<=100);});
test('short histories and absent order books return unavailable values, not fabricated data',()=>{const r=professionalAnalysis(candles(6),null);assert.equal(r.metricCount,120);assert.equal(r.metrics.find(x=>x.id==='wma30_pro').value,null);assert.equal(r.metrics.find(x=>x.id==='bookSpreadBps_pro').value,null);assert.equal(r.metrics.find(x=>x.id==='volumeProfilePoc50_pro').value,null);});
test('empty and malformed input do not crash or emit non-finite numbers',()=>{for(const input of [[],null,[['x','bad',1,2,3,4]]]){const r=professionalAnalysis(input,null);assert.equal(r.metricCount,120);for(const m of r.metrics)assert.ok(m.value===null||Number.isFinite(m.value),m.id);}});
test('D EMA and T EMA are distinct from each other on a curved price series',()=>{const r=professionalAnalysis(candles(),book);const dema=r.metrics.find(x=>x.id==='dema10_pro').value,tema=r.metrics.find(x=>x.id==='tema10_pro').value;assert.ok(Number.isFinite(dema));assert.ok(Number.isFinite(tema));assert.notEqual(dema,tema);});
