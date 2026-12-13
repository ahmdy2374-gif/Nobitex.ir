const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer, cache, rate } = require('../src/server');

test('backtest API uses confirmed OKX candles and returns test metrics', async () => {
  const originalFetch = global.fetch;
  const ascending = Array.from({ length: 300 }, (_, i) => {
    const close = 100 + i * 0.02 + Math.sin(i / 9) * 4;
    const open = i ? 100 + (i - 1) * 0.02 + Math.sin((i - 1) / 9) * 4 : close;
    return [String(1700000000000 + i * 3600000), String(open), String(Math.max(open, close) + 0.8), String(Math.min(open, close) - 0.8), String(close), '1000', '0', '0', '1'];
  });
  const descending = ascending.slice().reverse();
  global.fetch = async input => String(input).includes('/market/candles') ? { ok: true, json: async () => ({ code: '0', data: descending }) } : originalFetch(input);
  cache.clear(); rate.clear();
  const server = createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await originalFetch(`http://127.0.0.1:${server.address().port}/api/backtest?instId=BTC-USDT&bar=1H`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.candleCount, 300);
    assert.ok('outOfSample' in body);
    assert.ok(body.all.tradeCount > 0);
    assert.equal(body.decisionStrategy.status, 'ok');
    assert.equal(body.decisionStrategy.walkForward.foldCount, 3);
  } finally { global.fetch = originalFetch; await new Promise(resolve => server.close(resolve)); }
});

test('backtest API validates symbol and timeframe', async () => {
  const server = createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/backtest?instId=BAD!&bar=1H`);
    assert.equal(response.status, 400);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
