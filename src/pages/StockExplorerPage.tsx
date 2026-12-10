import { useMemo, useState } from 'react';
import {
  BellPlus,
  Check,
  Eye,
  EyeOff,
  Plus,
  Scale,
  Search,
} from 'lucide-react';
import { ChartCanvas } from '../components/charts/ChartCanvas';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import {
  PriceSource,
  STOCK_CATEGORIES,
  StockCategory,
} from '../types/stockverse';
import {
  formatDateShort,
  formatMoney,
  formatPercent,
  formatPriceSourceLabel,
} from '../utils/formatting';

interface StockExplorerPageProps {
  onAddStockSymbol: (symbol: string) => void;
}

export function StockExplorerPage({ onAddStockSymbol }: StockExplorerPageProps) {
  const {
    state,
    updateStockPrice,
    addCatalogStock,
    isInWatchlist,
    toggleWatchlist,
    addPriceAlert,
  } = useStockverse();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | StockCategory>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | PriceSource>('ALL');

  const [editingSymbol, setEditingSymbol] = useState<string | null>(null);
  const [editPriceVal, setEditPriceVal] = useState('');

  const [alertSymbol, setAlertSymbol] = useState<string | null>(null);
  const [alertCondition, setAlertCondition] = useState<'above' | 'below'>('above');
  const [alertTarget, setAlertTarget] = useState('');

  const [compareSymbols, setCompareSymbols] = useState<string[]>([
    'AAPL',
    'MSFT',
    'NVDA',
  ]);

  const [showNewCatalogForm, setShowNewCatalogForm] = useState(false);
  const [newSym, setNewSym] = useState('');
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCat, setNewCat] = useState<StockCategory>('Technology');
  const [newErr, setNewErr] = useState('');

  const { currency, numberFormat } = state.settings;

  const catalogList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(state.catalog)
      .filter((item) => {
        if (category !== 'ALL' && item.category !== category) return false;
        if (sourceFilter !== 'ALL' && item.priceSource !== sourceFilter)
          return false;
        if (!q) return true;
        return (
          item.symbol.toLowerCase().includes(q) ||
          item.stockName.toLowerCase().includes(q) ||
          item.companyName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.symbol.localeCompare(b.symbol));
  }, [state.catalog, search, category, sourceFilter]);

  const comparedItems = useMemo(
    () =>
      compareSymbols
        .map((sym) => state.catalog[sym])
        .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [compareSymbols, state.catalog]
  );

  const compareChartConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: comparedItems.map((i) => i.symbol),
        datasets: [
          {
            label: `Current Price (${currency})`,
            data: comparedItems.map((i) => i.currentPrice),
            backgroundColor: 'rgba(6, 182, 212, 0.78)',
            borderRadius: 6,
          },
          {
            label: `Previous Reference (${currency})`,
            data: comparedItems.map((i) => i.previousClose),
            backgroundColor: 'rgba(99, 102, 241, 0.45)',
            borderRadius: 6,
          },
        ],
      },
      options: {
        scales: { y: { beginAtZero: true } },
      },
    }),
    [comparedItems, currency]
  );

  const toggleCompare = (symbol: string) => {
    setCompareSymbols((prev) => {
      if (prev.includes(symbol)) {
        return prev.filter((s) => s !== symbol);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), symbol];
      }
      return [...prev, symbol];
    });
  };

  const handleSaveManualPrice = (symbol: string) => {
    const num = Number(editPriceVal);
    const res = updateStockPrice(symbol, num, 'manual');
    if (res.ok) {
      setEditingSymbol(null);
      setEditPriceVal('');
    }
  };

  const handleSaveAlert = (symbol: string) => {
    const res = addPriceAlert(symbol, alertCondition, Number(alertTarget));
    if (res.ok) {
      setAlertSymbol(null);
      setAlertTarget('');
    }
  };

  const handleAddCustomStock = (e: React.FormEvent) => {
    e.preventDefault();
    setNewErr('');
    const res = addCatalogStock({
      symbol: newSym,
      stockName: newName,
      companyName: newCompany,
      currentPrice: Number(newPrice),
      category: newCat,
      priceSource: 'manual',
    });
    if (!res.ok) {
      setNewErr(res.error ?? 'Unable to add stock.');
      return;
    }
    setNewSym('');
    setNewName('');
    setNewCompany('');
    setNewPrice('');
    setShowNewCatalogForm(false);
  };

  return (
    <div className="space-y-6">
      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Stock Price Dictionary &amp; Manual Editor
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              All catalog prices are clearly labeled as Sample Price or Manual Price. Updating a price logs price history and updates active holdings.
            </p>
          </div>
          <RippleButton
            type="button"
            size="sm"
            variant="primary"
            onClick={() => setShowNewCatalogForm((v) => !v)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showNewCatalogForm ? 'Close' : 'Add Custom Stock'}</span>
          </RippleButton>
        </div>

        {showNewCatalogForm && (
          <form
            onSubmit={handleAddCustomStock}
            className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-6"
          >
            {newErr && (
              <div className="sm:col-span-6 text-xs text-rose-600 dark:text-rose-400">
                {newErr}
              </div>
            )}
            <input
              type="text"
              value={newSym}
              onChange={(e) => setNewSym(e.target.value.toUpperCase())}
              placeholder="Symbol (e.g. WIPRO)"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Stock Name"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Company Name"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              step="any"
              min="0.01"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder={`Price (${currency})`}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as StockCategory)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {STOCK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <RippleButton type="submit" variant="primary">
              Save Stock
            </RippleButton>
          </form>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog by symbol or company..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'ALL' | StockCategory)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="ALL">All Categories</option>
            {STOCK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by price source"
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(e.target.value as 'ALL' | PriceSource)
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="ALL">All Price Sources</option>
            <option value="sample">Sample Price</option>
            <option value="manual">Manual Price</option>
            <option value="api">External API</option>
          </select>
        </div>
      </GlassCard>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {catalogList.map((item) => {
          const delta = item.currentPrice - item.previousClose;
          const deltaPct =
            item.previousClose > 0 ? (delta / item.previousClose) * 100 : 0;
          const isPositive = delta >= 0;
          const watched = isInWatchlist(item.symbol);
          const isCompared = compareSymbols.includes(item.symbol);

          return (
            <GlassCard key={item.symbol} tilt className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-sm font-bold text-indigo-600 dark:text-cyan-400">
                        {item.symbol}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {item.companyName}
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(item.currentPrice, currency, numberFormat)}
                    </div>
                    <div
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatPercent(deltaPct)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{formatPriceSourceLabel(item.priceSource)}</span>
                  <span>Updated {formatDateShort(item.lastUpdated)}</span>
                </div>

                {editingSymbol === item.symbol && (
                  <div className="mt-3 flex items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={editPriceVal}
                      onChange={(e) => setEditPriceVal(e.target.value)}
                      placeholder={`New price (${currency})`}
                      className="w-full rounded-lg border border-cyan-500 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveManualPrice(item.symbol)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save</span>
                    </button>
                  </div>
                )}

                {alertSymbol === item.symbol && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <select
                      value={alertCondition}
                      onChange={(e) =>
                        setAlertCondition(e.target.value as 'above' | 'below')
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="above">Above</option>
                      <option value="below">Below</option>
                    </select>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={alertTarget}
                      onChange={(e) => setAlertTarget(e.target.value)}
                      placeholder={`Target (${currency})`}
                      className="w-28 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveAlert(item.symbol)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 whitespace-nowrap"
                    >
                      Set Alert
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSymbol(
                        editingSymbol === item.symbol ? null : item.symbol
                      );
                      setEditPriceVal(String(item.currentPrice));
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Update Price
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.symbol)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                      isCompared
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Scale className="h-3 w-3" aria-hidden="true" />
                    <span>{isCompared ? 'Compared' : 'Compare'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAlertSymbol(
                        alertSymbol === item.symbol ? null : item.symbol
                      );
                      setAlertTarget(String(item.currentPrice));
                    }}
                    title="Set custom price alert"
                    aria-label={`Set alert for ${item.symbol}`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-amber-400"
                  >
                    <BellPlus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(item.symbol)}
                    title={watched ? 'Remove from Watchlist' : 'Add to Watchlist'}
                    aria-label={watched ? `Unwatch ${item.symbol}` : `Watch ${item.symbol}`}
                    className={`rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${
                      watched
                        ? 'text-cyan-600 dark:text-cyan-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {watched ? (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <RippleButton
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => onAddStockSymbol(item.symbol)}
                  >
                    + Portfolio
                  </RippleButton>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Side-by-Side Stock Comparison Tool */}
      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Stock Comparison Tool
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Select up to 4 stocks above to compare current vs previous reference prices side-by-side.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            {comparedItems.map((c) => (
              <button
                key={c.symbol}
                type="button"
                onClick={() => toggleCompare(c.symbol)}
                className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300"
              >
                {c.symbol} ×
              </button>
            ))}
          </div>
        </div>

        {comparedItems.length < 2 ? (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Select at least 2 stocks using the Compare button to visualize side-by-side metrics.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <ChartCanvas
                config={compareChartConfig}
                heightClass="h-[240px]"
                ariaLabel="Selected stocks comparison bar chart"
              />
            </div>
            <div className="overflow-x-auto lg:col-span-6">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200/80 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Symbol</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Current</th>
                    <th className="px-3 py-2 text-right">Change</th>
                    <th className="py-2 pl-3 text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                  {comparedItems.map((item) => {
                    const pct =
                      item.previousClose > 0
                        ? ((item.currentPrice - item.previousClose) /
                            item.previousClose) *
                          100
                        : 0;
                    return (
                      <tr key={item.symbol}>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 dark:text-white">
                          {item.symbol}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                          {item.category}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatMoney(item.currentPrice, currency, numberFormat)}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                            pct >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatPercent(pct)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-slate-500 dark:text-slate-400">
                          {formatPriceSourceLabel(item.priceSource)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
