'use strict';

function ema(values, period) {
  const out = Array(values.length).fill(null);
  if (values.length < period) return out;
  const alpha = 2 / (period + 1);
  let value = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = value;
  for (let i = period; i < values.length; i++) {
    value = values[i] * alpha + value * (1 - alpha);
    out[i] = value;
  }
  return out;
}

function atr(candles, period = 14) {
  const tr = candles.map((c, i) => {
    const high = Number(c[2]), low = Number(c[3]);
    if (!i) return high - low;
    const prev = Number(candles[i - 1][4]);
    return Math.max(high - low, Math.abs(high - prev), Math.abs(low - prev));
  });
  const out = Array(candles.length).fill(null);
  if (tr.length < period) return out;
  let value = tr.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = value;
  for (let i = period; i < tr.length; i++) {
    value = (value * (period - 1) + tr[i]) / period;
    out[i] = value;
  }
  return out;
}

function normalizeCandles(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(row => Array.isArray(row) ? row : null).filter(row => row && row.length >= 5 && row.slice(0, 5).every(v => Number.isFinite(Number(v))) && Number(row[1]) > 0 && Number(row[2]) >= Number(row[3]) && Number(row[3]) > 0 && Number(row[4]) > 0);
}

function summarize(trades, initialCapital, finalCapital, equityCurve) {
  const wins = trades.filter(t => t.netPnl > 0), losses = trades.filter(t => t.netPnl < 0);
  const grossProfit = wins.reduce((s, t) => s + t.netPnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.netPnl, 0));
  let peak = initialCapital, maxDrawdown = 0;
  for (const point of equityCurve) {
    peak = Math.max(peak, point.equity);
    if (peak > 0) maxDrawdown = Math.max(maxDrawdown, (peak - point.equity) / peak);
  }
  return {
    tradeCount: trades.length,
    wins: wins.length,
    losses: losses.length,
    winRate: trades.length ? wins.length / trades.length : null,
    initialCapital,
    finalCapital,
    netPnl: finalCapital - initialCapital,
    netReturn: (finalCapital / initialCapital) - 1,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? null : 0,
    grossProfit,
    grossLoss,
    averageTrade: trades.length ? trades.reduce((s, t) => s + t.netPnl, 0) / trades.length : null,
    maxDrawdown,
    averageBarsHeld: trades.length ? trades.reduce((s, t) => s + t.barsHeld, 0) / trades.length : null,
    feesPaid: trades.reduce((s, t) => s + t.entryFee + t.exitFee, 0)
  };
}

function runWindow(candles, indicators, options, startIndex, endIndex, initialCapital) {
  const { fast, slow, atrValues } = indicators;
  const fee = options.feeBps / 10000, slip = options.slippageBps / 10000;
  let cash = initialCapital, position = null;
  const trades = [], equityCurve = [];
  const closeTrade = (index, rawExit, reason, gapFill = false) => {
    const exitPrice = rawExit * (reason === 'حد سود' ? 1 : 1 - slip);
    const proceeds = position.qty * exitPrice;
    const exitFee = proceeds * fee;
    const netPnl = proceeds - exitFee - position.entryCost - position.entryFee;
    cash += proceeds - exitFee;
    trades.push({
      entryTime: Number(candles[position.entryIndex][0]), exitTime: Number(candles[index][0]),
      entryPrice: position.entryPrice, exitPrice, stopPrice: position.stopPrice, targetPrice: position.targetPrice,
      quantity: position.qty, barsHeld: index - position.entryIndex, exitReason: reason,
      grossPnl: (exitPrice - position.entryPrice) * position.qty,
      entryFee: position.entryFee, exitFee, netPnl, returnPct: netPnl / (position.entryCost + position.entryFee),
      gapFill: !!gapFill
    });
    position = null;
  };

  for (let i = Math.max(startIndex, 51); i <= endIndex; i++) {
    const row = candles[i], open = Number(row[1]), high = Number(row[2]), low = Number(row[3]), close = Number(row[4]);
    let closedThisBar = false;
    if (position) {
      // Conservative intrabar convention: if stop and target are both touched, stop is assumed first.
      if (open <= position.stopPrice) { closeTrade(i, open, 'حد ضرر؛ گپ نزولی', true); closedThisBar = true; }
      else if (i >= 2 && fast[i - 1] !== null && slow[i - 1] !== null && fast[i - 2] !== null && slow[i - 2] !== null && fast[i - 1] < slow[i - 1] && fast[i - 2] >= slow[i - 2]) { closeTrade(i, open, 'تقاطع نزولی'); closedThisBar = true; }
      else if (low <= position.stopPrice && high >= position.targetPrice) { closeTrade(i, position.stopPrice, 'حد ضرر؛ برخورد هم‌زمان'); closedThisBar = true; }
      else if (low <= position.stopPrice) { closeTrade(i, position.stopPrice, 'حد ضرر'); closedThisBar = true; }
      else if (high >= position.targetPrice) { closeTrade(i, position.targetPrice, 'حد سود'); closedThisBar = true; }
    }

    if (!position && !closedThisBar && i >= Math.max(startIndex, 2) && fast[i - 2] !== null && slow[i - 2] !== null && fast[i - 1] !== null && slow[i - 1] !== null && atrValues[i - 1] > 0) {
      // Signal is known at the previous candle close; execution occurs at this candle open.
      const crossedUp = fast[i - 2] <= slow[i - 2] && fast[i - 1] > slow[i - 1];
      if (crossedUp) {
        const entryPrice = open * (1 + slip);
        const stopDistance = atrValues[i - 1] * options.atrMultiple;
        const stopPrice = entryPrice - stopDistance;
        if (stopPrice > 0 && stopDistance > 0) {
          const riskBudget = cash * options.riskPct / 100;
          const qtyByRisk = riskBudget / stopDistance;
          const qtyByCash = cash / (entryPrice * (1 + fee));
          const qty = Math.min(qtyByRisk, qtyByCash);
          if (Number.isFinite(qty) && qty > 0) {
            const entryCost = qty * entryPrice, entryFee = entryCost * fee;
            cash -= entryCost + entryFee;
            position = { entryIndex: i, entryPrice, qty, entryCost, entryFee, stopPrice, targetPrice: entryPrice + stopDistance * options.rewardRisk };
          }
        }
      }
    }
    const equity = cash + (position ? position.qty * close : 0);
    equityCurve.push({ time: Number(row[0]), equity });
  }

  if (position) {
    const lastIndex = endIndex;
    closeTrade(lastIndex, Number(candles[lastIndex][4]), 'پایان بازه آزمون');
    if (equityCurve.length) equityCurve[equityCurve.length - 1].equity = cash;
  }
  return { trades, equityCurve, summary: summarize(trades, initialCapital, cash, equityCurve) };
}

function backtest(candleRows, input = {}) {
  const candles = normalizeCandles(candleRows).sort((a, b) => Number(a[0]) - Number(b[0]));
  const options = {
    initialCapital: Number(input.initialCapital ?? 1000),
    riskPct: Number(input.riskPct ?? 1),
    feeBps: Number(input.feeBps ?? 10),
    slippageBps: Number(input.slippageBps ?? 5),
    atrMultiple: Number(input.atrMultiple ?? 2),
    rewardRisk: Number(input.rewardRisk ?? 2)
  };
  if (candles.length < 80) return { status: 'insufficient', error: 'برای بک‌تست حداقل ۸۰ کندل معتبر لازم است.', candleCount: candles.length };
  if (!(options.initialCapital > 0) || !(options.riskPct > 0 && options.riskPct <= 5) || !(options.feeBps >= 0 && options.feeBps <= 200) || !(options.slippageBps >= 0 && options.slippageBps <= 200) || !(options.atrMultiple >= 0.5 && options.atrMultiple <= 10) || !(options.rewardRisk >= 0.5 && options.rewardRisk <= 10)) {
    return { status: 'invalid', error: 'پارامترهای بک‌تست خارج از محدوده مجاز هستند.' };
  }
  const closes = candles.map(c => Number(c[4]));
  const indicators = { fast: ema(closes, 20), slow: ema(closes, 50), atrValues: atr(candles, 14) };
  const splitIndex = Math.max(60, Math.floor(candles.length * 0.7));
  const all = runWindow(candles, indicators, options, 50, candles.length - 1, options.initialCapital);
  const outOfSample = runWindow(candles, indicators, options, splitIndex, candles.length - 1, options.initialCapital);
  const walkForward = [];
  if (candles.length >= 180) {
    const warmupEnd = Math.floor(candles.length * 0.5);
    const testLength = Math.floor((candles.length - warmupEnd) / 3);
    for (let fold = 0; fold < 3; fold++) {
      const start = warmupEnd + fold * testLength;
      const end = fold === 2 ? candles.length - 1 : start + testLength - 1;
      const result = runWindow(candles, indicators, options, start, end, options.initialCapital);
      walkForward.push({
        fold: fold + 1,
        trainingCandles: start,
        testCandles: end - start + 1,
        testStart: Number(candles[start][0]),
        testEnd: Number(candles[end][0]),
        ...result.summary
      });
    }
  }
  const positiveFolds = walkForward.filter(f => f.netReturn > 0).length;
  const foldReturns = walkForward.map(f => f.netReturn).sort((a, b) => a - b);
  const medianFoldReturn = foldReturns.length ? (foldReturns.length % 2 ? foldReturns[(foldReturns.length - 1) / 2] : (foldReturns[foldReturns.length / 2 - 1] + foldReturns[foldReturns.length / 2]) / 2) : null;
  return {
    status: 'ok', symbol: input.symbol || null, timeframe: input.timeframe || null,
    candleCount: candles.length, firstCandle: Number(candles[0][0]), lastCandle: Number(candles.at(-1)[0]),
    split: { trainingCandles: splitIndex, outOfSampleCandles: candles.length - splitIndex, method: 'chronological 70/30; no parameter fitting' },
    assumptions: [
      'استراتژی فقط خرید نقدی است؛ فروش استقراضی و اهرم ندارد.',
      'ورود پس از تقاطع صعودی EMA20/EMA50 و در بازشدن کندل بعدی انجام می‌شود.',
      'حد ضرر بر پایه ATR14 و هدف سود بر پایه نسبت ریسک به بازده انتخابی است.',
      'اگر حد ضرر و هدف در یک کندل لمس شوند، برای محافظه‌کاری حد ضرر مقدم فرض می‌شود.',
      'کارمزد و لغزش روی ورود و خروج اعمال می‌شوند؛ مالیات و funding لحاظ نشده‌اند.',
      'بخش خارج از نمونه فقط روی ۳۰٪ پایانی داده اجرا می‌شود و هیچ بهینه‌سازی پارامتری ندارد.'
    ],
    options, all: { ...all.summary, trades: all.trades.slice(-50), equityCurve: all.equityCurve },
    outOfSample: { ...outOfSample.summary, trades: outOfSample.trades.slice(-50), equityCurve: outOfSample.equityCurve },
    walkForward: {
      status: walkForward.length ? 'ok' : 'insufficient',
      method: '3 expanding-history folds; each test segment is chronological and independently reset; fixed parameters; no optimization',
      foldCount: walkForward.length,
      positiveFolds,
      medianFoldReturn,
      folds: walkForward
    }
  };
}

module.exports = { backtest, normalizeCandles, ema, atr };
