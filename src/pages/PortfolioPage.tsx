import { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  Info,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import {
  Holding,
  STOCK_CATEGORIES,
  StockCategory,
} from '../types/stockverse';
import { enrichHoldings, summarizePortfolio } from '../utils/calculations';
import {
  formatDateShort,
  formatMoney,
  formatPercent,
  formatPriceSourceLabel,
  formatQuantity,
} from '../utils/formatting';

interface PortfolioPageProps {
  onOpenAddStock: () => void;
  onEditHolding: (holding: Holding) => void;
  onInspectHolding: (holding: Holding) => void;
}

type SortKey = 'value' | 'price' | 'quantity' | 'performance' | 'symbol';

export function PortfolioPage({
  onOpenAddStock,
  onEditHolding,
  onInspectHolding,
}: PortfolioPageProps) {
  const {
    state,
    activePortfolio,
    activeHoldings,
    activeTransactions,
    setActivePortfolio,
    createPortfolio,
    deletePortfolio,
    deleteHolding,
    updateStockPrice,
    isInWatchlist,
    toggleWatchlist,
  } = useStockverse();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | StockCategory>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('value');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const [showCreatePf, setShowCreatePf] = useState(false);
  const [newPfName, setNewPfName] = useState('');
  const [newPfDesc, setNewPfDesc] = useState('');
  const [newPfGoal, setNewPfGoal] = useState('50000');
  const [pfError, setPfError] = useState('');

  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceValue, setInlinePriceValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { currency, numberFormat } = state.settings;
  const summary = useMemo(
    () => summarizePortfolio(activeHoldings, activeTransactions),
    [activeHoldings, activeTransactions]
  );

  const filteredHoldings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const enriched = enrichHoldings(activeHoldings).filter((h) => {
      if (categoryFilter !== 'ALL' && h.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        h.symbol.toLowerCase().includes(q) ||
        h.stockName.toLowerCase().includes(q) ||
        h.companyName.toLowerCase().includes(q)
      );
    });

    enriched.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'value') cmp = a.currentValue - b.currentValue;
      else if (sortBy === 'price') cmp = a.currentPrice - b.currentPrice;
      else if (sortBy === 'quantity') cmp = a.quantity - b.quantity;
      else if (sortBy === 'performance') cmp = a.returnPct - b.returnPct;
      else cmp = a.symbol.localeCompare(b.symbol);
      return sortDir === 'desc' ? -cmp : cmp;
    });

    return enriched;
  }, [activeHoldings, search, categoryFilter, sortBy, sortDir]);

  const handleCreatePortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    setPfError('');
    const res = createPortfolio(newPfName, newPfDesc, Number(newPfGoal || 0));
    if (!res.ok) {
      setPfError(res.error ?? 'Could not create portfolio.');
      return;
    }
    setNewPfName('');
    setNewPfDesc('');
    setShowCreatePf(false);
  };

  const handleSaveInlinePrice = (symbol: string) => {
    const num = Number(inlinePriceValue);
    const res = updateStockPrice(symbol, num, 'manual');
    if (res.ok) {
      setInlinePriceId(null);
      setInlinePriceValue('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Multi-Portfolio Switcher & Manager */}
      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Portfolio Manager
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Switch between multiple portfolios or create a dedicated strategy ledger.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RippleButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setShowCreatePf((v) => !v)}
            >
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showCreatePf ? 'Close Form' : 'New Portfolio'}</span>
            </RippleButton>
            <RippleButton
              type="button"
              size="sm"
              variant="primary"
              onClick={onOpenAddStock}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Stock</span>
            </RippleButton>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {state.portfolios.map((pf) => {
            const isSelected = pf.id === activePortfolio.id;
            return (
              <div key={pf.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setActivePortfolio(pf.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-600/10 text-indigo-700 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300'
                      : 'border-slate-200 bg-white/80 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {pf.name}
                </button>
                {state.portfolios.length > 1 && isSelected && (
                  <button
                    type="button"
                    onClick={() => deletePortfolio(pf.id)}
                    title={`Delete ${pf.name}`}
                    aria-label={`Delete ${pf.name}`}
                    className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {showCreatePf && (
          <form
            onSubmit={handleCreatePortfolio}
            className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-4"
          >
            {pfError && (
              <div className="sm:col-span-4 text-xs text-rose-600 dark:text-rose-400">
                {pfError}
              </div>
            )}
            <input
              type="text"
              value={newPfName}
              onChange={(e) => setNewPfName(e.target.value)}
              placeholder="Portfolio name"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={newPfDesc}
              onChange={(e) => setNewPfDesc(e.target.value)}
              placeholder="Description (optional)"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              min="0"
              step="any"
              value={newPfGoal}
              onChange={(e) => setNewPfGoal(e.target.value)}
              placeholder={`Goal (${currency})`}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <RippleButton type="submit" variant="primary">
              Create Portfolio
            </RippleButton>
          </form>
        )}
      </GlassCard>

      {/* Portfolio Totals Bar */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Invested</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(summary.totalInvestment, currency, numberFormat)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Current Value</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(summary.currentValue, currency, numberFormat)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Unrealized P&amp;L</div>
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
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Return %</div>
          <div
            className={`mt-1 font-mono text-lg font-bold tabular-nums ${
              summary.returnPct >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatPercent(summary.returnPct)}
          </div>
        </GlassCard>
      </div>

      {/* Filter, Search, Sort & Holdings Table */}
      <GlassCard className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search holdings by symbol or name..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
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

            <select
              aria-label="Sort holdings by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="value">Sort: Current Value</option>
              <option value="price">Sort: Current Price</option>
              <option value="quantity">Sort: Quantity</option>
              <option value="performance">Sort: Performance %</option>
              <option value="symbol">Sort: Symbol</option>
            </select>

            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {sortDir === 'desc' ? 'Desc ↓' : 'Asc ↑'}
            </button>
          </div>
        </div>

        {filteredHoldings.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {activeHoldings.length === 0
                ? 'No holdings in this portfolio yet.'
                : 'No holdings match your search or category filter.'}
            </p>
            <RippleButton
              type="button"
              size="sm"
              variant="primary"
              className="mt-3"
              onClick={onOpenAddStock}
            >
              Add First Stock
            </RippleButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Stock &amp; Date</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Buy Price</th>
                  <th className="px-4 py-3 text-right">Current Price</th>
                  <th className="px-4 py-3 text-right">Value</th>
                  <th className="px-4 py-3 text-right">P&amp;L / Return</th>
                  <th className="px-4 py-3 text-right">Alloc</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {filteredHoldings.map((h) => {
                  const watched = isInWatchlist(h.symbol);
                  const gain = h.unrealizedPnL >= 0;
                  const isEditingPrice = inlinePriceId === h.id;
                  const isConfirmingDel = confirmDeleteId === h.id;

                  return (
                    <tr
                      key={h.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white">
                          {h.symbol}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {h.companyName} · {h.category} · {formatDateShort(h.purchaseDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatQuantity(h.quantity)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatMoney(h.purchasePrice, currency, numberFormat)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {isEditingPrice ? (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              value={inlinePriceValue}
                              onChange={(e) => setInlinePriceValue(e.target.value)}
                              className="w-24 rounded-lg border border-cyan-500 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveInlinePrice(h.symbol)}
                              aria-label="Confirm manual price"
                              className="rounded-lg bg-emerald-600 p-1 text-white hover:bg-emerald-500"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setInlinePriceId(h.id);
                              setInlinePriceValue(String(h.currentPrice));
                            }}
                            title="Click to update manual price"
                            className="group text-right"
                          >
                            <div className="font-mono font-semibold text-slate-900 group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-400 tabular-nums">
                              {formatMoney(h.currentPrice, currency, numberFormat)}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatPriceSourceLabel(h.priceSource)}
                            </div>
                          </button>
                        )}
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
                        <div>
                          {formatMoney(h.unrealizedPnL, currency, numberFormat, {
                            signed: true,
                          })}
                        </div>
                        <div className="text-[11px] font-normal">
                          {formatPercent(h.returnPct)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {h.allocationPct.toFixed(1)}%
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {isConfirmingDel ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteHolding(h.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-500"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onInspectHolding(h)}
                              title="View detailed stock info"
                              aria-label={`View ${h.symbol} details`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-cyan-400"
                            >
                              <Info className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWatchlist(h.symbol)}
                              title={watched ? 'Remove from Watchlist' : 'Add to Watchlist'}
                              aria-label={watched ? `Unwatch ${h.symbol}` : `Watch ${h.symbol}`}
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
                            <button
                              type="button"
                              onClick={() => onEditHolding(h)}
                              title="Edit holding"
                              aria-label={`Edit ${h.symbol}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                            >
                              <Edit3 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(h.id)}
                              title="Delete holding"
                              aria-label={`Delete ${h.symbol}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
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
