import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ChartCanvas } from '../components/charts/ChartCanvas';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import { STOCK_CATEGORIES, StockCategory } from '../types/stockverse';
import {
  formatDateShort,
  formatMoney,
  formatPercent,
  formatPriceSourceLabel,
} from '../utils/formatting';

interface WatchlistPageProps {
  onBuyFromWatchlist: (symbol: string) => void;
}

export function WatchlistPage({ onBuyFromWatchlist }: WatchlistPageProps) {
  const {
    state,
    toggleWatchlist,
    updateStockPrice,
    updateWatchlistNote,
    setActivePage,
  } = useStockverse();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | StockCategory>('ALL');
  const [changeFilter, setChangeFilter] = useState<'ALL' | 'GAIN' | 'LOSS'>('ALL');
  const [selectedCompare, setSelectedCompare] = useState<string[]>([]);
  const [editingPriceSymbol, setEditingPriceSymbol] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [editingNoteSymbol, setEditingNoteSymbol] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [targetDraft, setTargetDraft] = useState('');
  const [addSymbolChoice, setAddSymbolChoice] = useState('');

  const { currency, numberFormat } = state.settings;

  const nonWatchlistStocks = useMemo(
    () =>
      Object.values(state.catalog)
        .filter((cat) => !state.watchlist.some((w) => w.symbol === cat.symbol))
        .sort((a, b) => a.symbol.localeCompare(b.symbol)),
    [state.catalog, state.watchlist]
  );

  const enrichedWatchlist = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.watchlist
      .map((item) => {
        const cat = state.catalog[item.symbol];
        if (!cat) return null;
        const changeAmt = cat.currentPrice - item.baselinePrice;
        const changePct =
          item.baselinePrice > 0 ? (changeAmt / item.baselinePrice) * 100 : 0;
        return {
          ...item,
          catalog: cat,
          changeAmt,
          changePct,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .filter((entry) => {
        if (categoryFilter !== 'ALL' && entry.catalog.category !== categoryFilter) {
          return false;
        }
        if (changeFilter === 'GAIN' && entry.changeAmt < 0) return false;
        if (changeFilter === 'LOSS' && entry.changeAmt >= 0) return false;
        if (!q) return true;
        return (
          entry.symbol.toLowerCase().includes(q) ||
          entry.catalog.stockName.toLowerCase().includes(q) ||
          entry.catalog.companyName.toLowerCase().includes(q)
        );
      });
  }, [state.watchlist, state.catalog, search, categoryFilter, changeFilter]);

  const compareItems = useMemo(
    () =>
      enrichedWatchlist.filter((item) => selectedCompare.includes(item.symbol)),
    [enrichedWatchlist, selectedCompare]
  );

  const compareConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: compareItems.map((i) => i.symbol),
        datasets: [
          {
            label: `Baseline Price (${currency})`,
            data: compareItems.map((i) => i.baselinePrice),
            backgroundColor: 'rgba(129, 140, 248, 0.5)',
            borderRadius: 6,
          },
          {
            label: `Current Price (${currency})`,
            data: compareItems.map((i) => i.catalog.currentPrice),
            backgroundColor: 'rgba(6, 182, 212, 0.85)',
            borderRadius: 6,
          },
        ],
      },
      options: {
        scales: { y: { beginAtZero: true } },
      },
    }),
    [compareItems, currency]
  );

  const toggleCompare = (sym: string) => {
    setSelectedCompare((prev) =>
      prev.includes(sym)
        ? prev.filter((s) => s !== sym)
        : prev.length >= 4
          ? [...prev.slice(1), sym]
          : [...prev, sym]
    );
  };

  const handleQuickAdd = () => {
    const chosen = addSymbolChoice || nonWatchlistStocks[0]?.symbol;
    if (!chosen) return;
    toggleWatchlist(chosen);
    setAddSymbolChoice('');
  };

  return (
    <div className="space-y-6">
      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Tracked Stock Watchlist
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Monitor manually updated prices, compare selected tickers, and jump directly to a purchase.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nonWatchlistStocks.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Select stock to add to watchlist"
                  value={addSymbolChoice || nonWatchlistStocks[0]?.symbol || ''}
                  onChange={(e) => setAddSymbolChoice(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {nonWatchlistStocks.map((s) => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol} — {s.stockName}
                    </option>
                  ))}
                </select>
                <RippleButton
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={handleQuickAdd}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </RippleButton>
              </div>
            )}
          </div>
        </div>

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
              placeholder="Search watchlist by symbol or company..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            aria-label="Filter watchlist by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'ALL' | StockCategory)
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="ALL">All Categories</option>
            {STOCK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Filter by price movement"
            className="inline-flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            {(['ALL', 'GAIN', 'LOSS'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setChangeFilter(mode)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  changeFilter === mode
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {mode === 'ALL' ? 'All' : mode === 'GAIN' ? 'Up' : 'Down'}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {enrichedWatchlist.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No stocks match your current watchlist view.
          </p>
          <RippleButton
            type="button"
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => setActivePage('explorer')}
          >
            Browse Stock Explorer
          </RippleButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {enrichedWatchlist.map((entry) => {
            const isUp = entry.changeAmt >= 0;
            const isChecked = selectedCompare.includes(entry.symbol);
            const cat = entry.catalog;

            return (
              <GlassCard key={entry.symbol} tilt className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-sm font-bold text-indigo-600 dark:text-cyan-400">
                        {entry.symbol}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cat.category}</span>
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {cat.companyName}
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(cat.currentPrice, currency, numberFormat)}
                    </div>
                    <div
                      className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${
                        isUp
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{formatPercent(entry.changePct)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center justify-between">
                    <span>Baseline ({formatDateShort(entry.addedAt)})</span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatMoney(entry.baselinePrice, currency, numberFormat)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Price Source</span>
                    <span>{formatPriceSourceLabel(cat.priceSource)}</span>
                  </div>
                  {entry.targetPrice !== undefined && entry.targetPrice > 0 && (
                    <div className="flex items-center justify-between">
                      <span>Target Watch Price</span>
                      <span className="font-mono font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums">
                        {formatMoney(entry.targetPrice, currency, numberFormat)}
                      </span>
                    </div>
                  )}
                  {entry.notes && (
                    <p className="pt-1 text-slate-600 dark:text-slate-300">
                      {entry.notes}
                    </p>
                  )}
                </div>

                {editingPriceSymbol === entry.symbol && (
                  <div className="mt-3 flex items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={priceDraft}
                      onChange={(e) => setPriceDraft(e.target.value)}
                      className="w-full rounded-lg border border-cyan-500 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateStockPrice(
                          entry.symbol,
                          Number(priceDraft),
                          'manual'
                        );
                        if (res.ok) setEditingPriceSymbol(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save</span>
                    </button>
                  </div>
                )}

                {editingNoteSymbol === entry.symbol && (
                  <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={targetDraft}
                      onChange={(e) => setTargetDraft(e.target.value)}
                      placeholder={`Target price (${currency})`}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Watch note..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNoteSymbol(null)}
                        className="rounded-lg px-2.5 py-1 text-xs text-slate-500"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateWatchlistNote(
                            entry.symbol,
                            targetDraft ? Number(targetDraft) : undefined,
                            noteDraft
                          );
                          setEditingNoteSymbol(null);
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCompare(entry.symbol)}
                      className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                    />
                    <span>Compare</span>
                  </label>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPriceSymbol(
                          editingPriceSymbol === entry.symbol ? null : entry.symbol
                        );
                        setPriceDraft(String(cat.currentPrice));
                      }}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Price
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteSymbol(
                          editingNoteSymbol === entry.symbol ? null : entry.symbol
                        );
                        setTargetDraft(
                          entry.targetPrice !== undefined
                            ? String(entry.targetPrice)
                            : ''
                        );
                        setNoteDraft(entry.notes ?? '');
                      }}
                      title="Edit watch note & target"
                      aria-label={`Edit ${entry.symbol} note`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWatchlist(entry.symbol)}
                      title="Remove from watchlist"
                      aria-label={`Remove ${entry.symbol} from watchlist`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <RippleButton
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => onBuyFromWatchlist(entry.symbol)}
                    >
                      Buy
                    </RippleButton>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {compareItems.length >= 2 && (
        <GlassCard className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Watchlist Selection Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparing {compareItems.map((i) => i.symbol).join(' vs ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCompare([])}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-cyan-400"
            >
              Clear Comparison
            </button>
          </div>
          <ChartCanvas
            config={compareConfig}
            heightClass="h-[240px]"
            ariaLabel="Watchlist comparison bar chart"
          />
        </GlassCard>
      )}
    </div>
  );
}
