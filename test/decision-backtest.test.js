'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {decisionBacktest}=require('../src/decision-backtest');
function candles(n=300){return Array.from({length:n},(_,i)=>{const close=100+i*.025+Math.sin(i/7)*1.8;const open=i?100+(i-1)*.025+Math.sin((i-1)/7)*1.8:close;return[String(1700000000000+i*3600000),String(open),String(Math.max(open,close)+.7),String(Math.min(open,close)-.7),String(close),String(i%19===0?1800:1000),'0','0','1'];});}
test('decision strategy backtest returns full, out-of-sample and walk-forward results',()=>{const r=decisionBacktest(candles());assert.equal(r.status,'ok');assert.equal(r.strategy,'decision-engine-long-only-v1');assert.equal(r.candleCount,300);assert.equal(r.split.outOfSampleCandles,90);assert.equal(r.walkForward.foldCount,3);assert.ok(Number.isFinite(r.all.netReturn));assert.ok(Number.isFinite(r.outOfSample.maxDrawdown));assert.ok(r.walkForward.folds.every(f=>Number.isFinite(f.netReturn)));});
test('decision strategy backtest enforces minimum history and input bounds',()=>{assert.equal(decisionBacktest(candles(179)).status,'insufficient');assert.equal(decisionBacktest(candles(),{riskPct:6}).status,'invalid');assert.equal(decisionBacktest(candles(),{feeBps:-1}).status,'invalid');});
test('decision strategy backtest accounts for execution costs',()=>{const rows=candles();const free=decisionBacktest(rows,{feeBps:0,slippageBps:0});const charged=decisionBacktest(rows,{feeBps:30,slippageBps:20});assert.equal(free.status,'ok');assert.equal(charged.status,'ok');assert.ok(charged.all.feesPaid>=free.all.feesPaid);});
test('decision strategy reports its fixed, no-look-ahead execution assumptions',()=>{const r=decisionBacktest(candles());assert.ok(r.assumptions.some(x=>x.includes('کندل قبلی')));assert.ok(r.assumptions.some(x=>x.includes('گپ')));assert.ok(r.assumptions.some(x=>x.includes('سفارش واقعی')));});

test('a confirmed six-condition setup is executed only at the following candle open',()=>{
  const rows=[];
  for(let i=0;i<240;i++){
    let close=100+i*.005+Math.sin(i*.2)*.5;
    if(i===239)close=Math.max(...rows.slice(-20).map(x=>+x[2]))+.03;
    const open=i?+rows[i-1][4]:close;
    rows.push([String(1700000000000+i*3600000),String(open),String(Math.max(open,close)+.2),String(Math.min(open,close)-.2),String(close),String(i===239?3000:1000),'0','0','1']);
  }
  for(let i=240;i<280;i++){
    const previous=+rows[i-1][4],close=previous+.01;
    rows.push([String(1700000000000+i*3600000),String(previous),String(close+.2),String(previous-.2),String(close),'1000','0','0','1']);
  }
  const result=decisionBacktest(rows);
  assert.equal(result.all.tradeCount,1);
  assert.equal(result.all.trades[0].entryTime,Number(rows[240][0]));
  assert.ok(Math.abs(result.all.trades[0].entryPrice-(+rows[240][1])*1.0005)<1e-8);
});
