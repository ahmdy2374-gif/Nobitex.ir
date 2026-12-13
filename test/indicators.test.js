const test=require('node:test'); const assert=require('node:assert/strict'); const {ema,rsi,scanCandles}=require('../src/indicators');
test('EMA returns null warmup and a finite last value',()=>{const v=ema([1,2,3,4,5],3);assert.equal(v[1],null);assert.equal(v[2],2);assert.ok(Number.isFinite(v[4]));});
test('RSI on rising series reaches 100',()=>{const v=rsi(Array.from({length:20},(_,i)=>i+1),14);assert.equal(v[14],100);});
test('scanner refuses insufficient history',()=>{assert.equal(scanCandles(Array.from({length:20},()=>[0,0,0,0,1])).status,'insufficient');});
test('scanner returns indicator breakdown for valid candles',()=>{const c=Array.from({length:80},(_,i)=>[i,0,0,0,100+i]);const r=scanCandles(c);assert.equal(r.status,'ok');assert.equal(r.direction,'صعودی');assert.ok(r.ema20>r.ema50);});
