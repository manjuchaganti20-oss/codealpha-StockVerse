import { useMemo, useState } from 'react';
import { ChartCanvas } from '../components/charts/ChartCanvas';
import { GlassCard } from '../components/ui/GlassCard';
import { useStockverse } from '../context/StockverseContext';
import { CHART_TIMEFRAMES, ChartTimeframe } from '../types/stockverse';
import {
  buildNeutralAllocationInsights,
  buildTimeframeSeries,
  calcCategoryDistribution,
  calcMonthlyInvestmentSummary,
  calcTransactionStats,
  enrichHoldings,
  summarizePortfolio,
} from '../utils/calculations';
import {
  formatMoney,
  formatPercent,
  formatQuantity,
} from '../utils/formatting';

const COLORS = [
  '#6366F1',
  '#06B6D4',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#3B82F6',
];

export function AnalyticsPage() {
  const { state, activeHoldings, activeTransactions } = useStockverse();
  const [timeframe, setTimeframe] = useState<ChartTimeframe>(
    state.settings.defaultTimeframe
  );
  const { currency, numberFormat } = state.settings;

  const summary = useMemo(
    () => summarizePortfolio(activeHoldings, activeTransactions),
    [activeHoldings, activeTransactions]
  );

  const enriched = useMemo(
    () =>
      enrichHoldings(activeHoldings).sort((a, b) => b.returnPct - a.returnPct),
    [activeHoldings]
  );

  const categories = useMemo(
    () => calcCategoryDistribution(activeHoldings),
    [activeHoldings]
  );

  const monthly = useMemo(
    () => calcMonthlyInvestmentSummary(activeTransactions),
    [activeTransactions]
  );

  const txStats = useMemo(
    () => calcTransactionStats(activeTransactions),
    [activeTransactions]
  );

  const growthSeries = useMemo(
    () =>
      buildTimeframeSeries(
        activeHoldings,
        activeTransactions,
        state.catalog,
        timeframe,
        state.settings.demoMode
      ),
    [
      activeHoldings,
      activeTransactions,
      state.catalog,
      timeframe,
      state.settings.demoMode,
    ]
  );

  const neutralInsights = useMemo(
    () => buildNeutralAllocationInsights(activeHoldings),
    [activeHoldings]
  );

  const stockComparisonConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: enriched.map((h) => h.symbol),
        datasets: [
          {
            label: `Invested (${currency})`,
            data: enriched.map((h) => Number(h.investedAmount.toFixed(2))),
            backgroundColor: 'rgba(129, 140, 248, 0.6)',
            borderRadius: 6,
          },
          {
            label: `Current Value (${currency})`,
            data: enriched.map((h) => Number(h.currentValue.toFixed(2))),
            backgroundColor: 'rgba(6, 182, 212, 0.85)',
            borderRadius: 6,
          },
        ],
      },
      options: {
        scales: { y: { beginAtZero: true } },
      },
    }),
    [enriched, currency]
  );

  const pnlChartConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: enriched.map((h) => h.symbol),
        datasets: [
          {
            label: `Unrealized P&L (${currency})`,
            data: enriched.map((h) => Number(h.unrealizedPnL.toFixed(2))),
            backgroundColor: enriched.map((h) =>
              h.unrealizedPnL >= 0
                ? 'rgba(16, 185, 129, 0.8)'
                : 'rgba(239, 68, 68, 0.8)'
            ),
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
      },
    }),
    [enriched, currency]
  );

  const diversificationConfig = useMemo(
    () => ({
      type: 'doughnut' as const,
      data: {
        labels: categories.map((c) => c.category),
        datasets: [
          {
            data: categories.map((c) => Number(c.currentValue.toFixed(2))),
            backgroundColor: categories.map((_, i) => COLORS[i % COLORS.length]),
            borderWidth: 0,
          },
        ],
      },
      options: {
        cutout: '62%',
        plugins: { legend: { position: 'right' as const } },
      },
    }),
    [categories]
  );

  const growthConfig = useMemo(
    () => ({
      type: 'line' as const,
      data: {
        labels: growthSeries.labels,
        datasets: [
          {
            label: 'Total Value',
            data: growthSeries.valueSeries,
            borderColor: '#06B6D4',
            backgroundColor: 'rgba(6, 182, 212, 0.14)',
            fill: true,
            tension: 0.3,
          },
          {
            label: 'Total Invested',
            data: growthSeries.investedSeries,
            borderColor: '#8B5CF6',
            borderDash: [5, 5],
            tension: 0.25,
          },
        ],
      },
      options: {
        scales: { y: { beginAtZero: false } },
      },
    }),
    [growthSeries]
  );

  const monthlyConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Purchases',
            data: monthly.map((m) => Number(m.buyAmount.toFixed(2))),
            backgroundColor: 'rgba(16, 185, 129, 0.75)',
            borderRadius: 6,
          },
          {
            label: 'Sales',
            data: monthly.map((m) => Number(m.sellAmount.toFixed(2))),
            backgroundColor: 'rgba(244, 63, 94, 0.75)',
            borderRadius: 6,
          },
        ],
      },
      options: {
        scales: { y: { beginAtZero: true } },
      },
    }),
    [monthly]
  );

  return (
    <div className="space-y-6">
      {/* Performance & Transaction Statistics Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Unrealized Return
          </div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              summary.unrealizedPnL >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(summary.unrealizedPnL, currency, numberFormat, {
              signed: true,
            })}
          </div>
          <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
            {formatPercent(summary.returnPct)} overall
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Realized Sales P&amp;L
          </div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              txStats.realizedPnL >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(txStats.realizedPnL, currency, numberFormat, {
              signed: true,
            })}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {txStats.profitableSales} gain sales · {txStats.lossSales} loss sales
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Transaction Volume
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {txStats.totalCount} trades
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {txStats.buyCount} buys · {txStats.sellCount} sells
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Avg Trade Size
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(txStats.avgTransactionAmount, currency, numberFormat)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {categories.length} categories
          </div>
        </GlassCard>
      </div>

      {/* Investment Growth & Sector Diversification */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Investment Growth Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {growthSeries.isIllustrativeSample
                  ? 'Illustrative sample baseline from recorded catalog entries.'
                  : 'Derived from recorded transactions and manual price logs.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {CHART_TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-lg px-2 py-1 font-mono text-xs font-medium ${
                    timeframe === tf
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4">
            {growthSeries.hasRecordedHistory ? (
              <ChartCanvas
                config={growthConfig}
                heightClass="h-[260px]"
                ariaLabel="Investment growth chart"
              />
            ) : (
              <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
                Record trades or holdings to display growth trends.
              </p>
            )}
          </div>
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-5">
          <div className="border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Portfolio Diversification by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Weight of each stock category in current portfolio value.
            </p>
          </div>
          <div className="mt-4">
            {categories.length > 0 ? (
              <ChartCanvas
                config={diversificationConfig}
                heightClass="h-[260px]"
                ariaLabel="Portfolio diversification doughnut chart"
              />
            ) : (
              <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
                No holdings available for diversification breakdown.
              </p>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Individual Stock Comparison & Profit/Loss Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Individual Stock Comparison
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Invested cost basis versus current valuation per stock.
          </p>
          {enriched.length > 0 ? (
            <ChartCanvas
              config={stockComparisonConfig}
              heightClass="h-[260px]"
              ariaLabel="Individual stock invested vs current value bar chart"
            />
          ) : (
            <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No holdings to compare.
            </p>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Profit / Loss Analysis by Stock
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Unrealized gain or loss contribution across active positions.
          </p>
          {enriched.length > 0 ? (
            <ChartCanvas
              config={pnlChartConfig}
              heightClass="h-[260px]"
              ariaLabel="Profit and loss per stock bar chart"
            />
          ) : (
            <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No holdings to analyze.
            </p>
          )}
        </GlassCard>
      </div>

      {/* Monthly Investment Summary & Informational Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Monthly Investment Summary
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Monthly buy vs sell volume from recorded transaction logs.
          </p>
          {monthly.length > 0 ? (
            <ChartCanvas
              config={monthlyConfig}
              heightClass="h-[240px]"
              ariaLabel="Monthly investment summary bar chart"
            />
          ) : (
            <p className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
              No transactions recorded yet.
            </p>
          )}
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Informational Allocation Observations
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Neutral mathematical concentration metrics only (not financial advice).
          </p>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {neutralInsights.map((note) => (
              <li
                key={note}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                {note}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      {/* Individual Stock Contribution Table */}
      <GlassCard className="overflow-hidden">
        <div className="border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Stock Contribution &amp; Performance Leaderboard
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Rank</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Shares</th>
                <th className="px-4 py-3 text-right">Invested</th>
                <th className="px-4 py-3 text-right">Current Value</th>
                <th className="px-4 py-3 text-right">Weight</th>
                <th className="px-5 py-3 text-right">Return</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {enriched.map((h, idx) => (
                <tr key={h.id}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    #{idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {h.symbol}
                    </span>{' '}
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {h.stockName}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatQuantity(h.quantity)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatMoney(h.investedAmount, currency, numberFormat)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatMoney(h.currentValue, currency, numberFormat)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    {h.allocationPct.toFixed(1)}%
                  </td>
                  <td
                    className={`px-5 py-3 text-right font-mono font-semibold tabular-nums ${
                      h.returnPct >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatPercent(h.returnPct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
