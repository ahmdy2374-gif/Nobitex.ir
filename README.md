# CRYPTIQ 1.6

Independent, read-only cryptocurrency market intelligence dashboard. No order placement, withdrawals, or trading-key permissions.

## New in 1.1 — 120 flow and data-quality metrics

A separate `flow` analysis module and `/api/flow-analysis` endpoint add 12 groups of 10 metrics each:

1. Multi-horizon close-to-close returns (2–48 candles).
2. Rolling mean returns.
3. Rolling return dispersion.
4. Directional path efficiency.
5. Price location and range width across rolling windows.
6. Candle opening gaps and gap statistics.
7. Volume Z-scores and relative volume.
8. Notional turnover and return/volume co-movement proxies.
9. Downside return dispersion.
10. Upside/downside dispersion ratio.
11. Distance from rolling highs and lows.
12. Timestamp sequence and interval integrity diagnostics.

The 120 new metric identifiers are unique relative to the prior 360 identifiers. Metrics are descriptive calculations on confirmed OHLCV candles; they are not forecasts or trade recommendations. Turnover is a candle-based notional proxy, not verified exchange trade-by-trade turnover. Return calculations exclude fees and slippage.

## New in 1.6 — decision-engine historical validation

The `/api/backtest` response now includes a separate `decisionStrategy` result. It tests the actual six-condition decision assistant rather than substituting the EMA crossover baseline. It reports full-period, chronological 70/30 out-of-sample, and three fixed-parameter walk-forward summaries.

## Run

Requires Node.js 20 or newer.

```bash
npm start
```

Open `http://localhost:8080`.

## Test

```bash
npm test
```

The dashboard obtains public market data from OKX. Live connectivity depends on the user's network and OKX availability; a successful local test does not certify external live connectivity. The application is read-only and does not submit orders.


## New in 1.2 — 120 additional diagnostic metrics

A dedicated `diagnostics` module and `/api/diagnostics-analysis` endpoint add 12 groups of 10 descriptive metrics:

1. Candle-body distribution and balance.
2. Upper/lower wick structure.
3. Close-location distribution within candle ranges.
4. Intracandle range distribution.
5. Volatility clustering diagnostics.
6. Return autocorrelation at lags 2–11.
7. Empirical directional transition frequencies.
8. Peak-to-trough underwater episode profile.
9. Adjacent-window volatility and mean-return regime comparisons.
10. First- and second-difference return acceleration diagnostics.
11. Geometric overlap of adjacent candle ranges.
12. Candle-volume distribution shape.

These are descriptive diagnostics, not forecasts. Empirical transition frequencies are sample statistics and should not be interpreted as future probabilities. All metrics are calculated from confirmed OHLCV candles.

# CRYPTIQ 1.6 — Walk-forward validation

The 1.4 update extends the historical test panel and read-only `/api/backtest` endpoint with three chronological walk-forward test segments. It tests a long-only spot EMA20/EMA50 crossover strategy with ATR14 protective stops, configurable reward/risk target, position sizing capped by available cash, per-side fee and slippage assumptions, and a chronological 70/30 split. The final 30% is reported separately as out-of-sample performance. It also reports three sequential test folds after a 50% warm-up/training history; each fold starts with fresh simulated capital, while indicators use only data available up to each candle. Parameters remain fixed and are not optimized on any fold.

The simulator uses only confirmed OHLCV candles. A signal is evaluated at the prior candle close and executed at the next candle open. If a candle touches both stop and target, the stop is assumed first. Market exits include adverse slippage; target-limit exits are filled at the target price. The strategy is long-only, unleveraged and does not model funding, taxes, partial fills, liquidity impact, exchange outages or spread beyond the configured slippage. Walk-forward folds are short when only 300 candles are available and may contain few or no trades. Backtest results are not forecasts and do not establish profitability.

Run `npm test` to execute the unit and API integration suite. The live OKX connection still depends on the runtime network and is not certified by the automated mock-data tests.


## Decision assistant (v1.5)

The read-only `/api/decision` endpoint evaluates a long-only spot setup using six explicit checks: EMA20/EMA50 trend alignment, close above EMA20, RSI14 range, ADX14 trend strength, current volume relative to the prior 20-candle average, and a close above the prior 20-candle high. It can return `LONG_SETUP`, `WAIT`, or `NO_TRADE`. Hard blockers include elevated ATR percentage, overbought RSI, and excessive extension above EMA20. A reference stop/target and risk-budget quantity are shown only for a fully confirmed setup. The reference price is not an executable order; next-candle opening conditions must be checked. The rule set is a screening heuristic, not a probability model or profit guarantee.


## Decision-engine backtest (v1.6)

The existing `/api/backtest` response now includes `decisionStrategy`, which separately simulates the six-condition decision assistant on confirmed candles. Signals are evaluated only with candles closed before the execution candle; entries occur at the next candle open. The test is long-only and uses a 1.5× ATR14 stop, a 3× ATR14 target, risk-based sizing, fees and slippage. Entries are skipped when the next open is more than 0.5 ATR above the signal close. Positions exit on stop, target, or a confirmed close below EMA20 (executed at the following open).

The decision-strategy result reports full-period, chronological 70/30 out-of-sample, and three fixed-parameter walk-forward summaries. It is a historical simulation, not a forecast or proof of profitability. Spread, funding, taxes, partial fills and venue-specific execution effects are not modeled. No live orders are submitted.
