import { useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import {
  calcCategoryDistribution,
  enrichHoldings,
  summarizePortfolio,
} from '../utils/calculations';
import {
  downloadPortfolioPdfReport,
  exportPortfolioHoldingsCsv,
  exportTransactionsCsv,
} from '../utils/exportReports';
import {
  formatDateShort,
  formatMoney,
  formatPercent,
  formatPriceSourceLabel,
  formatQuantity,
} from '../utils/formatting';

type ReportTab =
  | 'summary'
  | 'individual'
  | 'transactions'
  | 'pnl'
  | 'allocation';

const REPORT_TABS: Array<{ id: ReportTab; label: string }> = [
  { id: 'summary', label: 'Portfolio Summary' },
  { id: 'individual', label: 'Individual Stock' },
  { id: 'transactions', label: 'Transaction Report' },
  { id: 'pnl', label: 'Profit / Loss' },
  { id: 'allocation', label: 'Investment Allocation' },
];

export function ReportsPage() {
  const {
    state,
    activePortfolio,
    activeHoldings,
    activeTransactions,
    pushToast,
  } = useStockverse();

  const [activeTab, setActiveTab] = useState<ReportTab>('summary');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('ALL');

  const { currency, numberFormat } = state.settings;

  const filteredHoldings = useMemo(() => {
    return activeHoldings.filter((h) => {
      if (dateFrom && h.purchaseDate < dateFrom) return false;
      if (dateTo && h.purchaseDate > dateTo) return false;
      if (
        activeTab === 'individual' &&
        selectedSymbol !== 'ALL' &&
        h.symbol !== selectedSymbol
      ) {
        return false;
      }
      return true;
    });
  }, [activeHoldings, dateFrom, dateTo, activeTab, selectedSymbol]);

  const filteredTransactions = useMemo(() => {
    return activeTransactions.filter((tx) => {
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (
        activeTab === 'individual' &&
        selectedSymbol !== 'ALL' &&
        tx.symbol !== selectedSymbol
      ) {
        return false;
      }
      return true;
    });
  }, [activeTransactions, dateFrom, dateTo, activeTab, selectedSymbol]);

  const summary = useMemo(
    () => summarizePortfolio(filteredHoldings, filteredTransactions),
    [filteredHoldings, filteredTransactions]
  );

  const enriched = useMemo(
    () => enrichHoldings(filteredHoldings),
    [filteredHoldings]
  );

  const categories = useMemo(
    () => calcCategoryDistribution(filteredHoldings),
    [filteredHoldings]
  );

  const activeTabTitle =
    REPORT_TABS.find((t) => t.id === activeTab)?.label ?? 'Financial Report';

  const handleExportCsv = () => {
    if (activeTab === 'transactions') {
      exportTransactionsCsv(activePortfolio, filteredTransactions);
    } else {
      exportPortfolioHoldingsCsv(
        activePortfolio,
        filteredHoldings,
        currency,
        numberFormat
      );
    }
    pushToast({
      title: 'CSV report downloaded',
      description: `${activeTabTitle} exported cleanly.`,
      variant: 'success',
    });
  };

  const handleDownloadPdf = () => {
    downloadPortfolioPdfReport({
      reportTitle: activeTabTitle,
      portfolio: activePortfolio,
      holdings: filteredHoldings,
      transactions: filteredTransactions,
      currency,
      numberFormat,
      dateFrom,
      dateTo,
    });
    pushToast({
      title: 'PDF report downloaded',
      description: `${activeTabTitle} saved as PDF.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <GlassCard className="p-5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Financial Reports &amp; Exports
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Filter by date range, switch report modules, and export to CSV, PDF, or print.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <RippleButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleExportCsv}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </RippleButton>
            <RippleButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Report</span>
            </RippleButton>
            <RippleButton
              type="button"
              size="sm"
              variant="primary"
              onClick={handleDownloadPdf}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </RippleButton>
          </div>
        </div>

        {/* Report Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5 dark:bg-slate-800/80">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Date & Stock Filters */}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {activeTab === 'individual' && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Stock Filter
              </label>
              <select
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="ALL">All Stocks</option>
                {activeHoldings.map((h) => (
                  <option key={h.id} value={h.symbol}>
                    {h.symbol} — {h.stockName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              className="pb-1.5 text-xs font-medium text-indigo-600 hover:underline dark:text-cyan-400"
            >
              Clear Dates
            </button>
          )}
        </div>
      </GlassCard>

      {/* Printable Report Surface */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {activeTabTitle} — {activePortfolio.name}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Currency: {currency} · Range:{' '}
              {dateFrom || dateTo
                ? `${dateFrom || 'Start'} to ${dateTo || 'Present'}`
                : 'All Recorded Dates'}{' '}
              · Educational tracking report
            </p>
          </div>
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Generated {formatDateShort(new Date().toISOString().slice(0, 10))}
          </div>
        </div>

        {activeTab === 'summary' && (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Total Invested
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(summary.totalInvestment, currency, numberFormat)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Current Valuation
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(summary.currentValue, currency, numberFormat)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Unrealized P&amp;L
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    summary.unrealizedPnL >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(summary.unrealizedPnL, currency, numberFormat, {
                    signed: true,
                  })}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Realized P&amp;L
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    summary.realizedPnL >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(summary.realizedPnL, currency, numberFormat, {
                    signed: true,
                  })}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border-t border-slate-200 pt-4 dark:border-slate-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Symbol</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Buy Price</th>
                    <th className="px-3 py-2 text-right">Current</th>
                    <th className="px-3 py-2 text-right">Value</th>
                    <th className="py-2 pl-3 text-right">Return</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {enriched.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {h.symbol}{' '}
                        <span className="font-sans text-xs font-normal text-slate-500">
                          ({formatPriceSourceLabel(h.priceSource)})
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatQuantity(h.quantity)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatMoney(h.purchasePrice, currency, numberFormat)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatMoney(h.currentPrice, currency, numberFormat)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {formatMoney(h.currentValue, currency, numberFormat)}
                      </td>
                      <td
                        className={`py-2.5 pl-3 text-right font-mono font-semibold tabular-nums ${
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
          </div>
        )}

        {activeTab === 'individual' && (
          <div className="mt-5 space-y-4">
            {enriched.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No holdings match this stock or date filter.
              </p>
            ) : (
              enriched.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                        {h.symbol}
                      </span>{' '}
                      <span className="text-sm text-slate-600 dark:text-slate-300">
                        — {h.companyName}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {h.category} · {formatPriceSourceLabel(h.priceSource)} · Purchased {formatDateShort(h.purchaseDate)}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
                    <div>
                      <span className="text-slate-500">Quantity</span>
                      <div className="font-mono font-semibold tabular-nums">
                        {formatQuantity(h.quantity)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Avg Cost</span>
                      <div className="font-mono font-semibold tabular-nums">
                        {formatMoney(h.purchasePrice, currency, numberFormat)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Current Price</span>
                      <div className="font-mono font-semibold tabular-nums">
                        {formatMoney(h.currentPrice, currency, numberFormat)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Dividends</span>
                      <div className="font-mono font-semibold tabular-nums">
                        {formatMoney(
                          h.totalDividendsReceived || 0,
                          currency,
                          numberFormat
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Unrealized P&amp;L</span>
                      <div
                        className={`font-mono font-semibold tabular-nums ${
                          h.unrealizedPnL >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(h.unrealizedPnL, currency, numberFormat, {
                          signed: true,
                        })}{' '}
                        ({formatPercent(h.returnPct)})
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="mt-5 overflow-x-auto">
            {filteredTransactions.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No transactions recorded in this date range.
              </p>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Date</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Symbol</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="py-2 pl-3 text-right">Realized P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs">
                        {formatDateShort(tx.date)}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold">
                        {tx.type}
                      </td>
                      <td className="px-3 py-2.5 font-mono">{tx.symbol}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatQuantity(tx.quantity)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatMoney(tx.price, currency, numberFormat)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {formatMoney(tx.quantity * tx.price, currency, numberFormat)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                        {tx.realizedPnL !== undefined
                          ? formatMoney(tx.realizedPnL, currency, numberFormat, {
                              signed: true,
                            })
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'pnl' && (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs text-slate-500">Unrealized P&amp;L</div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    summary.unrealizedPnL >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(summary.unrealizedPnL, currency, numberFormat, {
                    signed: true,
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs text-slate-500">Realized Sales P&amp;L</div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    summary.realizedPnL >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(summary.realizedPnL, currency, numberFormat, {
                    signed: true,
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs text-slate-500">Combined Net P&amp;L</div>
                <div
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    summary.totalPnL >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(summary.totalPnL, currency, numberFormat, {
                    signed: true,
                  })}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Symbol</th>
                    <th className="px-3 py-2 text-right">Invested</th>
                    <th className="px-3 py-2 text-right">Current Value</th>
                    <th className="px-3 py-2 text-right">Unrealized P&amp;L</th>
                    <th className="py-2 pl-3 text-right">Return %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {enriched.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold">
                        {h.symbol}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatMoney(h.investedAmount, currency, numberFormat)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatMoney(h.currentValue, currency, numberFormat)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                          h.unrealizedPnL >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(h.unrealizedPnL, currency, numberFormat, {
                          signed: true,
                        })}
                      </td>
                      <td
                        className={`py-2.5 pl-3 text-right font-mono font-semibold tabular-nums ${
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
          </div>
        )}

        {activeTab === 'allocation' && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Category</th>
                  <th className="px-3 py-2 text-right">Positions</th>
                  <th className="px-3 py-2 text-right">Invested</th>
                  <th className="px-3 py-2 text-right">Current Value</th>
                  <th className="py-2 pl-3 text-right">Allocation %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {categories.map((c) => (
                  <tr key={c.category}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                      {c.category}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {c.count}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatMoney(c.invested, currency, numberFormat)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {formatMoney(c.currentValue, currency, numberFormat)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono font-semibold tabular-nums">
                      {c.allocationPct.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
