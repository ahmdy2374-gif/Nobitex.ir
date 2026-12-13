const test = require('node:test');
const assert = require('node:assert/strict');
const { decisionEngine, normalize, ema, rsi, atr, adx } = require('../src/decision');

function series(count=220, mode='wave') {
  return Array.from({length:count},(_,i)=>{
    const trend=i*0.035;
    const wave=mode==='smooth'?Math.sin(i/7)*0.45:Math.sin(i/5)*2.1;
    const close=100+trend+wave;
    const open=i?100+(i-1)*0.035+(mode==='smooth'?Math.sin((i-1)/7)*0.45:Math.sin((i-1)/5)*2.1):close-0.1;
    const high=Math.max(open,close)+0.6,low=Math.min(open,close)-0.6;
    const volume=i===count-1?3000:1000+Math.sin(i/4)*80;
    return [String(1700000000000+i*3600000),String(open),String(high),String(low),String(close),String(volume),'0','0','1'];
  });
}

test('decision engine returns a transparent six-check assessment',()=>{
  const out=decisionEngine(series());
  assert.equal(out.status,'ok');
  assert.equal(out.score.total,6);
  assert.equal(out.checks.length,6);
  assert.ok(['LONG_SETUP','WAIT','NO_TRADE'].includes(out.action));
  assert.ok(Number.isFinite(out.metrics.rsi14));
  assert.ok(Number.isFinite(out.metrics.adx14));
});

test('decision engine refuses insufficient history',()=>{
  assert.equal(decisionEngine(series(80)).status,'insufficient');
});

test('decision engine validates capital and risk',()=>{
  assert.equal(decisionEngine(series(),{capital:0}).status,'invalid');
  assert.equal(decisionEngine(series(),{riskPct:6}).status,'invalid');
});

test('decision engine provides a plan only for a fully confirmed setup',()=>{
  const out=decisionEngine(series());
  if(out.action==='LONG_SETUP'){
    assert.ok(out.tradePlan.stopLoss<out.tradePlan.entryReference);
    assert.ok(out.tradePlan.takeProfit>out.tradePlan.entryReference);
    assert.ok(out.tradePlan.estimatedQuantity>0);
  } else assert.equal(out.tradePlan,null);
});

test('normalizer rejects malformed and non-positive OHLCV rows',()=>{
  assert.equal(normalize([['bad'],['1','1','0','2','1','4']]).length,0);
});

test('indicator helpers return finite values on valid history',()=>{
  const rows=series(), closes=rows.map(r=>+r[4]);
  assert.equal(ema(closes,20).length,rows.length);
  assert.ok(Number.isFinite(rsi(closes)));
  assert.ok(Number.isFinite(atr(rows)));
  assert.ok(Number.isFinite(adx(rows)));
});

test('overbought condition forces no-trade regardless of checklist score',()=>{
  const rows=Array.from({length:220},(_,i)=>{const c=100+i*0.2;return [String(i),String(c-.1),String(c+.5),String(c-.5),String(c),String(1000),'0','0','1'];});
  const out=decisionEngine(rows);
  assert.equal(out.action,'NO_TRADE');
  assert.ok(out.blockers.some(x=>x.includes('RSI')));
});
