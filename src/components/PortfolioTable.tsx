import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Minus,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PortfolioHolding } from '../data/stockDictionary';
import { EvaluatedAlert } from '../utils/alerts';
import { formatCurrency, formatQuantity } from '../utils/portfolioExport';

type SortField = 'symbol' | 'quantity' | 'unitPrice' | 'dividends' | 'total' | 'return';
type SortDirection = 'asc' | 'desc';

interface PortfolioTableProps {
  holdings: PortfolioHolding[];
  totalValue: number;
  breachedBySymbol: Record<string, EvaluatedAlert[]>;
  onUpdateQuantity: (symbol: string, quantity: number) => void;
  onUpdateDividends: (symbol: string, totalDividendsReceived: number) => void;
  onRemoveHolding: (symbol: string) => void;
  onClearPortfolio: () => void;
  onLoadSample: () => void;
  onOpenImportModal: () => void;
}

export function PortfolioTable({
  holdings,
  totalValue,
  breachedBySymbol,
  onUpdateQuantity,
  onUpdateDividends,
  onRemoveHolding,
  onClearPortfolio,
  onLoadSample,
  onOpenImportModal,
}: PortfolioTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('total');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? holdings.filter(
          (item) =>
            item.symbol.toLowerCase().includes(query) ||
            item.name.toLowerCase().includes(query)
        )
      : holdings;

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      const aDiv = a.totalDividendsReceived ?? 0;
      const bDiv = b.totalDividendsReceived ?? 0;
      if (sortField === 'symbol') {
        comparison = a.symbol.localeCompare(b.symbol);
      } else if (sortField === 'quantity') {
        comparison = a.quantity - b.quantity;
      } else if (sortField === 'unitPrice') {
        comparison = a.unitPrice - b.unitPrice;
      } else if (sortField === 'dividends') {
        comparison = aDiv - bDiv;
      } else if (sortField === 'return') {
        comparison =
          a.quantity * a.unitPrice + aDiv - (b.quantity * b.unitPrice + bDiv);
      } else {
        comparison = a.quantity * a.unitPrice - b.quantity * b.unitPrice;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [holdings, searchQuery, sortField, sortDirection]);

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'symbol' ? 'asc' : 'desc');
    }
  }

  return (
    <section
      id="holdings"
      aria-labelledby="holdings-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="holdings-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Portfolio Holdings
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Adjust share counts inline or remove positions to recalculate total investment.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenImportModal}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <Upload className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span>Import CSV</span>
          </button>

          {holdings.length > 0 && (
            <button
              type="button"
              onClick={onClearPortfolio}
              className="min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors duration-150 hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {holdings.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/50 px-6 py-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && searchQuery) {
                  setSearchQuery('');
                }
              }}
              placeholder="Search holdings by symbol or company name..."
              aria-label="Search active holdings by symbol or company name"
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
            {searchQuery.trim()
              ? `Showing ${filteredAndSorted.length} of ${holdings.length} ${
                  holdings.length === 1 ? 'holding' : 'holdings'
                }`
              : `${holdings.length} active ${
                  holdings.length === 1 ? 'holding' : 'holdings'
                }`}
          </div>
        </div>
      )}

      {holdings.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No stocks added yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Enter a ticker symbol and quantity above, click any stock from the price dictionary, or load a sample portfolio to inspect calculations.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Import CSV</span>
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              Load Sample (AAPL &amp; TSLA)
            </button>
          </div>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm text-slate-600">
            No holdings match &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-3 min-h-[36px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-3 pl-6 pr-3">
                  <button
                    type="button"
                    onClick={() => handleSort('symbol')}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>Stock</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('unitPrice')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>Unit Price</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('quantity')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>Quantity</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('dividends')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>Dividends ($)</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('total')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>Investment</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('return')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>Total Return</span>
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 pl-3 pr-6 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredAndSorted.map((item) => {
                const rowTotal = item.quantity * item.unitPrice;
                const dividends = item.totalDividendsReceived ?? 0;
                const rowReturn = rowTotal + dividends;
                const dividendYieldPct = rowTotal > 0 ? (dividends / rowTotal) * 100 : 0;
                const sharePercent = totalValue > 0 ? (rowTotal / totalValue) * 100 : 0;
                const rowAlerts = breachedBySymbol[item.symbol] ?? [];
                const isRowBreached = rowAlerts.length > 0;

                return (
                  <tr
                    key={item.symbol}
                    className={`transition-colors duration-100 ${
                      isRowBreached
                        ? 'bg-amber-50/50 hover:bg-amber-50/80'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {item.symbol}
                        </span>
                        {isRowBreached && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                            <AlertTriangle
                              className="h-3.5 w-3.5 text-amber-700"
                              aria-hidden="true"
                            />
                            <span>
                              {rowAlerts[0].alert.scope === 'stock_price'
                                ? `Price ${rowAlerts[0].shortRule}`
                                : `Value ${rowAlerts[0].shortRule}`}
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{item.name}</div>
                    </td>

                    <td className="px-3 py-3.5 text-right font-mono text-sm text-slate-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(item.unitPrice)}
                    </td>

                    <td className="px-3 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(0, Number((item.quantity - 1).toFixed(4)));
                            if (next <= 0) {
                              onRemoveHolding(item.symbol);
                            } else {
                              onUpdateQuantity(item.symbol, next);
                            }
                          }}
                          aria-label={`Decrease ${item.symbol} quantity`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-700"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <input
                          type="number"
                          min="0.0001"
                          step="any"
                          aria-label={`${item.symbol} share quantity`}
                          value={item.quantity}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val > 0) {
                              onUpdateQuantity(item.symbol, val);
                            }
                          }}
                          className="h-8 w-16 rounded-md border border-slate-200 bg-white px-2 text-right font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.symbol,
                              Number((item.quantity + 1).toFixed(4))
                            )
                          }
                          aria-label={`Increase ${item.symbol} quantity`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-700"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end">
                        <span className="mr-1 font-mono text-xs text-slate-400">$</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label={`${item.symbol} total dividends received`}
                          value={dividends}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              onUpdateDividends(item.symbol, 0);
                              return;
                            }
                            const val = Number(raw);
                            if (Number.isFinite(val) && val >= 0) {
                              onUpdateDividends(item.symbol, val);
                            }
                          }}
                          className="h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-right font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                        />
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                      <div className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                        {formatCurrency(rowTotal)}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                        {sharePercent.toFixed(1)}% weight
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                      <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                        {formatCurrency(rowReturn)}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                        +{dividendYieldPct.toFixed(2)}% yield
                      </div>
                    </td>

                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveHolding(item.symbol)}
                        aria-label={`Remove ${item.symbol} from portfolio`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              {(() => {
                const filteredInvestment = filteredAndSorted.reduce(
                  (sum, item) => sum + item.quantity * item.unitPrice,
                  0
                );
                const filteredDividends = filteredAndSorted.reduce(
                  (sum, item) => sum + (item.totalDividendsReceived ?? 0),
                  0
                );
                const filteredReturn = filteredInvestment + filteredDividends;
                const filteredYield =
                  filteredInvestment > 0
                    ? (filteredDividends / filteredInvestment) * 100
                    : 0;

                return (
                  <tr className="border-t border-slate-200 bg-slate-50/70">
                    <td colSpan={2} className="py-3.5 pl-6 pr-3 text-sm font-semibold text-slate-900">
                      Total Portfolio
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-xs font-medium text-slate-600 tabular-nums">
                      {formatQuantity(
                        filteredAndSorted.reduce((sum, item) => sum + item.quantity, 0)
                      )}{' '}
                      shares
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                      {formatCurrency(filteredDividends)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(filteredInvestment)}
                    </td>
                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                      <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                        {formatCurrency(filteredReturn)}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                        +{filteredYield.toFixed(2)}% yield
                      </div>
                    </td>
                    <td className="py-3.5 pl-3 pr-6" />
                  </tr>
                );
              })()}
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
