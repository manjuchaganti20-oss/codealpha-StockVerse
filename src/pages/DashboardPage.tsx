import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Compass,
  Plus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ChartCanvas } from '../components/charts/ChartCanvas';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import { CHART_TIMEFRAMES, ChartTimeframe, Holding } from '../types/stockverse';
import {
  buildNeutralAllocationInsights,
  buildTimeframeSeries,
  enrichHoldings,
  summarizePortfolio,
} from '../utils/calculations';
import {
  formatDateShort,
  formatMoney,
  formatPercent,
  formatPriceSourceLabel,
  formatQuantity,
} from '../utils/formatting';

interface DashboardPageProps {
  onOpenAddStock: () => void;
  onOpenTransaction: () => void;
  onOpenOnboarding: () => void;
  onInspectHolding: (holding: Holding) => void;
}

const CHART_COLORS = [
  '#6366F1',
  '#06B6D4',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#3B82F6',
  '#14B8A6',
];

export function DashboardPage({
  onOpenAddStock,
  onOpenTransaction,
  onOpenOnboarding,
  onInspectHolding,
}: DashboardPageProps) {
  const {
    state,
    activePortfolio,
    activeHoldings,
    activeTransactions,
    triggeredAlerts,
    setActivePage,
    updatePortfolio,
    updateSettings,
  } = useStockverse();

  const [timeframe, setTimeframe] = useState<ChartTimeframe>(
    state.settings.defaultTimeframe
  );
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(activePortfolio.goalAmount));

  const { currency, numberFormat } = state.settings;

  const summary = useMemo(
    () => summarizePortfolio(activeHoldings, activeTransactions),
    [activeHoldings, activeTransactions]
  );

  const enrichedHoldings = useMemo(
    () =>
      enrichHoldings(activeHoldings).sort(
        (a, b) => b.currentValue - a.currentValue
      ),
    [activeHoldings]
  );

  const series = useMemo(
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

  const insights = useMemo(
    () => buildNeutralAllocationInsights(activeHoldings),
    [activeHoldings]
  );

  const performanceChartConfig = useMemo(
    () => ({
      type: 'line' as const,
      data: {
        labels: series.labels,
        datasets: [
          {
            label: 'Portfolio Value',
            data: series.valueSeries,
            borderColor: '#06B6D4',
            backgroundColor: 'rgba(6, 182, 212, 0.14)',
            fill: true,
            tension: 0.32,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            borderWidth: 2.5,
          },
          {
            label: 'Invested Cost',
            data: series.investedSeries,
            borderColor: '#818CF8',
            backgroundColor: 'transparent',
            borderDash: [5, 5],
            tension: 0.25,
            pointRadius: 2.5,
            borderWidth: 1.8,
          },
        ],
      },
      options: {
        interaction: { mode: 'index' as const, intersect: false },
        plugins: {
          legend: { position: 'top' as const },
        },
        scales: {
          y: { beginAtZero: false },
        },
      },
    }),
    [series]
  );

  const allocationChartConfig = useMemo(
    () => ({
      type: 'doughnut' as const,
      data: {
        labels: enrichedHoldings.map((h) => h.symbol),
        datasets: [
          {
            data: enrichedHoldings.map((h) => Number(h.currentValue.toFixed(2))),
            backgroundColor: enrichedHoldings.map(
              (_, i) => CHART_COLORS[i % CHART_COLORS.length]
            ),
            borderWidth: 0,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        cutout: '64%',
        plugins: {
          legend: { position: 'right' as const },
        },
      },
    }),
    [enrichedHoldings]
  );

  const goalProgress =
    activePortfolio.goalAmount > 0
      ? Math.min(100, (summary.currentValue / activePortfolio.goalAmount) * 100)
      : 0;

  const isOverallPositive = summary.unrealizedPnL >= 0;

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (Number.isFinite(parsed) && parsed >= 0) {
      updatePortfolio(activePortfolio.id, { goalAmount: parsed });
    }
    setEditingGoal(false);
  };

  return (
    <div className="space-y-6">
      {!state.settings.onboardingCompleted && (
        <GlassCard className="p-4 sm:p-5" glow={false}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-cyan-400">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Welcome to StockVerse Educational Portfolio Tracker</span>
              </div>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                Explore sample holdings in {currency}, manually update stock prices in Stock Explorer, or take a quick 4-step walkthrough.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <RippleButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => updateSettings({ onboardingCompleted: true })}
              >
                Dismiss
              </RippleButton>
              <RippleButton
                type="button"
                size="sm"
                variant="primary"
                onClick={onOpenOnboarding}
              >
                Take Guided Tour
              </RippleButton>
            </div>
          </div>
        </GlassCard>
      )}

      {triggeredAlerts.length > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold">
                {triggeredAlerts.length} price{' '}
                {triggeredAlerts.length === 1 ? 'alert' : 'alerts'} triggered:
              </span>{' '}
              <span className="font-mono">
                {triggeredAlerts
                  .map(
                    (a) =>
                      `${a.alert.symbol} ${a.alert.condition} ${formatMoney(a.alert.targetPrice, currency, numberFormat)} (curr ${
                        a.currentPrice !== null
                          ? formatMoney(a.currentPrice, currency, numberFormat)
                          : '—'
                      })`
                  )
                  .join(' · ')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="font-semibold underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0"
          >
            Manage Alerts
          </button>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard tilt className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Portfolio Value</span>
            <Briefcase className="h-4 w-4 text-cyan-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <AnimatedNumber
              value={summary.currentValue}
              formatter={(v) => formatMoney(v, currency, numberFormat)}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{activePortfolio.name}</span>
            <span className="font-mono tabular-nums">
              {formatQuantity(summary.totalQuantity)} shares
            </span>
          </div>
        </GlassCard>

        <GlassCard tilt className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Invested Amount</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            <AnimatedNumber
              value={summary.totalInvestment}
              formatter={(v) => formatMoney(v, currency, numberFormat)}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Cost basis</span>
            <span className="font-mono tabular-nums">
              Dividends: {formatMoney(summary.totalDividends, currency, numberFormat)}
            </span>
          </div>
        </GlassCard>

        <GlassCard tilt className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Unrealized Profit / Loss</span>
            {isOverallPositive ? (
              <ArrowUpRight className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="h-4 w-4 text-rose-500" aria-hidden="true" />
            )}
          </div>
          <div
            className={`mt-2 font-mono text-2xl font-bold tracking-tight ${
              isOverallPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <AnimatedNumber
              value={summary.unrealizedPnL}
              formatter={(v) =>
                formatMoney(v, currency, numberFormat, { signed: true })
              }
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span
              className={`font-mono font-semibold tabular-nums ${
                isOverallPositive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              <AnimatedNumber
                value={summary.returnPct}
                formatter={(v) => formatPercent(v)}
              />
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Realized:{' '}
              {formatMoney(summary.realizedPnL, currency, numberFormat, {
                signed: true,
              })}
            </span>
          </div>
        </GlassCard>

        <GlassCard tilt className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Stocks &amp; Transactions</span>
            <Compass className="h-4 w-4 text-violet-500" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-3 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            <span>{summary.totalStocks} stocks</span>
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
              · {summary.transactionCount} trades
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Watchlist: {state.watchlist.length}</span>
            <button
              type="button"
              onClick={() => setActivePage('transactions')}
              className="font-medium text-indigo-600 hover:underline dark:text-cyan-400"
            >
              View Ledger
            </button>
          </div>
        </GlassCard>
      </div>

      {/* Performers, Goal Tracker & Daily Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Best &amp; Lowest Performers
          </div>
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {summary.bestStock ? summary.bestStock.symbol : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {summary.bestStock ? summary.bestStock.stockName : 'No holdings'}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {summary.bestStock ? formatPercent(summary.bestStock.returnPct) : '—'}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-rose-500" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {summary.worstStock ? summary.worstStock.symbol : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {summary.worstStock ? summary.worstStock.stockName : 'No holdings'}
                  </div>
                </div>
              </div>
              <div
                className={`text-right font-mono text-xs font-semibold tabular-nums ${
                  (summary.worstStock?.returnPct ?? 0) >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {summary.worstStock ? formatPercent(summary.worstStock.returnPct) : '—'}
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Target className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <span>Investment Goal Tracker</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setGoalInput(String(activePortfolio.goalAmount));
                setEditingGoal((v) => !v);
              }}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-cyan-400"
            >
              {editingGoal ? 'Cancel' : 'Edit Target'}
            </button>
          </div>

          {editingGoal ? (
            <form onSubmit={handleSaveGoal} className="mt-3 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <RippleButton type="submit" size="sm" variant="primary">
                Save
              </RippleButton>
            </form>
          ) : (
            <>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {goalProgress.toFixed(1)}%
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Target: {formatMoney(activePortfolio.goalAmount, currency, numberFormat)}
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {activePortfolio.goalAmount > summary.currentValue
                  ? `${formatMoney(
                      activePortfolio.goalAmount - summary.currentValue,
                      currency,
                      numberFormat
                    )} remaining toward target.`
                  : 'Portfolio value has reached the configured target.'}
              </p>
            </>
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Daily Portfolio Summary
          </div>
          <div className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between">
              <span>Summary Date</span>
              <span className="font-mono font-medium text-slate-900 dark:text-white">
                {formatDateShort(new Date().toISOString().slice(0, 10))}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Net Combined P&amp;L</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  summary.totalPnL >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatMoney(summary.totalPnL, currency, numberFormat, {
                  signed: true,
                })}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Active Price Alerts</span>
              <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                {state.alerts.filter((a) => a.enabled).length} active ({triggeredAlerts.length} triggered)
              </span>
            </div>
            <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {insights[0]}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Portfolio Performance History
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {series.isIllustrativeSample
                  ? 'Illustrative sample baseline from recorded catalog dates (not live market feed).'
                  : 'Built strictly from your recorded transactions and manual price updates.'}
              </p>
            </div>

            <div
              role="group"
              aria-label="Chart timeframe filter"
              className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
            >
              {CHART_TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    timeframe === tf
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            {series.hasRecordedHistory ? (
              <ChartCanvas
                config={performanceChartConfig}
                heightClass="h-[290px]"
                ariaLabel="Portfolio performance line chart"
              />
            ) : (
              <div className="flex h-[290px] flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400">
                <p>No recorded transactions or price history available for this portfolio.</p>
                <RippleButton
                  type="button"
                  size="sm"
                  variant="primary"
                  className="mt-3"
                  onClick={onOpenAddStock}
                >
                  Add First Holding
                </RippleButton>
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-4">
          <div className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Investment Distribution
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Current share allocation across active holdings.
            </p>
          </div>

          <div className="mt-4">
            {enrichedHoldings.length > 0 ? (
              <ChartCanvas
                config={allocationChartConfig}
                heightClass="h-[290px]"
                ariaLabel="Portfolio investment distribution doughnut chart"
              />
            ) : (
              <div className="flex h-[290px] items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
                Add holdings to view portfolio allocation.
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Holdings Snapshot + Informational Allocation Summary */}
      <GlassCard className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Active Holdings Overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Click any holding row to inspect recorded price history or update its manual price.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <RippleButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={onOpenAddStock}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Stock</span>
            </RippleButton>
            <RippleButton
              type="button"
              size="sm"
              variant="primary"
              onClick={onOpenTransaction}
            >
              Record Trade
            </RippleButton>
          </div>
        </div>

        {enrichedHoldings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            This portfolio has no active holdings yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Current Price</th>
                  <th className="px-4 py-3 text-right">Invested</th>
                  <th className="px-4 py-3 text-right">Current Value</th>
                  <th className="px-4 py-3 text-right">Unrealized P&amp;L</th>
                  <th className="px-5 py-3 text-right">Allocation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {enrichedHoldings.map((h) => {
                  const gain = h.unrealizedPnL >= 0;
                  return (
                    <tr
                      key={h.id}
                      onClick={() => onInspectHolding(h)}
                      className="cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/45"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white">
                          {h.symbol}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {h.stockName} · {h.category} · {formatPriceSourceLabel(h.priceSource)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatQuantity(h.quantity)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatMoney(h.currentPrice, currency, numberFormat)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatMoney(h.investedAmount, currency, numberFormat)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatMoney(h.currentValue, currency, numberFormat)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono font-semibold tabular-nums ${
                          gain
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(h.unrealizedPnL, currency, numberFormat, {
                          signed: true,
                        })}{' '}
                        <span className="text-xs font-normal">
                          ({formatPercent(h.returnPct)})
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {h.allocationPct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
