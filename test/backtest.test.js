const test = require('node:test');
const assert = require('node:assert/strict');
const { backtest, normalizeCandles, ema, atr } = require('../src/backtest');

function series(count = 300) {
  return Array.from({ length: count }, (_, i) => {
    const close = 100 + i * 0.02 + Math.sin(i / 9) * 4;
    const open = i ? 100 + (i - 1) * 0.02 + Math.sin((i - 1) / 9) * 4 : close;
    return [String(1700000000000 + i * 3600000), String(open), String(Math.max(open, close) + 0.8), String(Math.min(open, close) - 0.8), String(close), '1000', '0', '0', '1'];
  });
}

test('backtest returns full-period and chronological out-of-sample results', () => {
  const result = backtest(series());
  assert.equal(result.status, 'ok');
  assert.equal(result.candleCount, 300);
  assert.equal(result.split.outOfSampleCandles, 90);
  assert.ok(result.all.tradeCount > 0);
  assert.ok(result.outOfSample.tradeCount >= 0);
  assert.ok(Number.isFinite(result.all.maxDrawdown));
  assert.ok(result.all.trades.every(t => Number.isFinite(t.netPnl)));
});

test('backtest applies fees and slippage and reports them', () => {
  const rows = series();
  const free = backtest(rows, { feeBps: 0, slippageBps: 0 });
  const charged = backtest(rows, { feeBps: 20, slippageBps: 10 });
  assert.ok(charged.all.feesPaid > 0);
  assert.ok(charged.all.netPnl < free.all.netPnl);
});

test('backtest rejects invalid risk and execution assumptions', () => {
  assert.equal(backtest(series(), { riskPct: 8 }).status, 'invalid');
  assert.equal(backtest(series(), { feeBps: -1 }).status, 'invalid');
  assert.equal(backtest(series(), { rewardRisk: 20 }).status, 'invalid');
});

test('backtest refuses short histories and malformed candles', () => {
  assert.equal(backtest(series(50)).status, 'insufficient');
  assert.equal(normalizeCandles([['bad'], null, ['1', '0', '2', '1', '1']]).length, 0);
});

test('EMA and ATR helpers return aligned warmup values', () => {
  const rows = series(40), closes = rows.map(r => Number(r[4]));
  assert.equal(ema(closes, 20).length, 40);
  assert.equal(ema(closes, 20)[18], null);
  assert.ok(Number.isFinite(atr(rows, 14)[39]));
});

test('entries execute no earlier than the candle after a completed crossover signal', () => {
  const rows = series();
  const closes = rows.map(r => Number(r[4]));
  const fast = ema(closes, 20), slow = ema(closes, 50);
  let signalIndex = -1;
  for (let i = 51; i < rows.length - 1; i++) {
    if (fast[i - 1] !== null && fast[i - 2] !== null && fast[i - 1] > slow[i - 1] && fast[i - 2] <= slow[i - 2]) { signalIndex = i - 1; break; }
  }
  const result = backtest(rows);
  assert.ok(signalIndex >= 0);
  assert.equal(result.all.trades[0].entryTime, Number(rows[signalIndex + 1][0]));
});

test('walk-forward validation creates three chronological independent test folds', () => {
  const rows = series(300);
  const result = backtest(rows);
  assert.equal(result.walkForward.status, 'ok');
  assert.equal(result.walkForward.foldCount, 3);
  assert.equal(result.walkForward.folds.length, 3);
  assert.equal(result.walkForward.folds[0].trainingCandles, 150);
  assert.ok(result.walkForward.folds[0].testStart < result.walkForward.folds[1].testStart);
  assert.ok(result.walkForward.folds[1].testEnd < result.walkForward.folds[2].testEnd);
  assert.ok(result.walkForward.folds.every(f => Number.isFinite(f.netReturn) && f.tradeCount >= 0));
});

test('walk-forward validation reports insufficient history below 180 candles', () => {
  const result = backtest(series(150));
  assert.equal(result.walkForward.status, 'insufficient');
  assert.equal(result.walkForward.foldCount, 0);
});
