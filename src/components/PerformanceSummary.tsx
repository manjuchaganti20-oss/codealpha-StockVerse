import { useMemo } from 'react';
import { Award, Calendar, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { PortfolioHolding } from '../data/stockDictionary';
import { formatCurrency } from '../utils/portfolioExport';
import { PortfolioHistoryPoint } from './PortfolioHistoryChart';

interface PerformanceSummaryProps {
  history: PortfolioHistoryPoint[];
  holdings: PortfolioHolding[];
}

export function PerformanceSummary({ history, holdings }: PerformanceSummaryProps) {
  const analysis = useMemo(() => {
    // 1. Total percentage growth from first non-zero baseline snapshot to latest snapshot
    const baselinePoint = history.find((point) => point.totalValue > 0) ?? null;
    const latestPoint = history.length > 0 ? history[history.length - 1] : null;

    let growthPct: number | null = null;
    let growthDelta: number | null = null;
    let baselineValue: number | null = null;

    if (baselinePoint && latestPoint) {
      baselineValue = baselinePoint.totalValue;
      growthDelta = latestPoint.totalValue - baselinePoint.totalValue;
      growthPct = (growthDelta / baselinePoint.totalValue) * 100;
    }

    // 2. Best performing stock by total return (investment value + dividends received)
    let bestStock: {
      symbol: string;
      name: string;
      totalReturn: number;
      dividends: number;
      yieldPct: number;
    } | null = null;

    for (const item of holdings) {
      const positionValue = item.quantity * item.unitPrice;
      const dividends = item.totalDividendsReceived ?? 0;
      const totalReturn = positionValue + dividends;
      const yieldPct = positionValue > 0 ? (dividends / positionValue) * 100 : 0;

      if (
        !bestStock ||
        totalReturn > bestStock.totalReturn ||
        (totalReturn === bestStock.totalReturn && yieldPct > bestStock.yieldPct)
      ) {
        bestStock = {
          symbol: item.symbol,
          name: item.name,
          totalReturn,
          dividends,
          yieldPct,
        };
      }
    }

    // 3. Number of days the portfolio has been tracked
    let daysTracked = 0;
    let startDateLabel = 'Not started';
    let isStartedToday = false;

    if (history.length > 0) {
      const timestamps = history
        .map((point) => new Date(point.timestamp).getTime())
        .filter((ts) => Number.isFinite(ts));

      if (timestamps.length > 0) {
        const earliestMs = Math.min(...timestamps);
        const earliestDate = new Date(earliestMs);
        const now = new Date();

        const startOfFirstDay = new Date(
          earliestDate.getFullYear(),
          earliestDate.getMonth(),
          earliestDate.getDate()
        ).getTime();
        const startOfToday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        ).getTime();

        const calendarDiffDays = Math.max(
          0,
          Math.round((startOfToday - startOfFirstDay) / 86_400_000)
        );

        isStartedToday = calendarDiffDays === 0;
        daysTracked = Math.max(1, calendarDiffDays);
        startDateLabel = earliestDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }
    }

    return {
      growthPct,
      growthDelta,
      baselineValue,
      bestStock,
      daysTracked,
      startDateLabel,
      isStartedToday,
    };
  }, [history, holdings]);

  const {
    growthPct,
    growthDelta,
    baselineValue,
    bestStock,
    daysTracked,
    startDateLabel,
    isStartedToday,
  } = analysis;

  const isPositiveGrowth = growthPct !== null && growthPct > 0;
  const isNegativeGrowth = growthPct !== null && growthPct < 0;

  return (
    <section
      id="performance"
      aria-labelledby="performance-summary-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-6 py-4">
        <h2
          id="performance-summary-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          Performance Summary
        </h2>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          Based on {history.length} {history.length === 1 ? 'snapshot' : 'snapshots'}
        </span>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-6 py-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            {isPositiveGrowth ? (
              <TrendingUp className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : isNegativeGrowth ? (
              <TrendingDown className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
            ) : (
              <Minus className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            )}
            <span>Total Percentage Growth</span>
          </div>
          <div
            className={`mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums ${
              isPositiveGrowth
                ? 'text-emerald-700'
                : isNegativeGrowth
                  ? 'text-red-700'
                  : 'text-slate-900'
            }`}
          >
            {growthPct !== null
              ? `${growthPct > 0 ? '+' : ''}${growthPct.toFixed(2)}%`
              : '—'}
          </div>
          <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            {growthDelta !== null && baselineValue !== null
              ? `${growthDelta >= 0 ? '+' : '-'}${formatCurrency(
                  Math.abs(growthDelta)
                )} vs ${formatCurrency(baselineValue)} base`
              : 'Awaiting funded snapshot'}
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Award className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Best Performing Stock</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-slate-900">
              {bestStock ? bestStock.symbol : '—'}
            </span>
            {bestStock && (
              <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(bestStock.totalReturn)}
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums truncate">
            {bestStock
              ? `${bestStock.name} · +${bestStock.yieldPct.toFixed(2)}% yield`
              : 'No active holdings'}
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Portfolio Tracking Duration</span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {history.length > 0
              ? `${daysTracked} ${daysTracked === 1 ? 'day' : 'days'}`
              : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {history.length > 0
              ? isStartedToday
                ? `Started today (${startDateLabel})`
                : `Tracked since ${startDateLabel}`
              : 'No tracking history yet'}
          </div>
        </div>
      </div>
    </section>
  );
}
