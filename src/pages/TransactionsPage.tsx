import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import { TransactionType } from '../types/stockverse';
import {
  formatDateShort,
  formatMoney,
  formatQuantity,
} from '../utils/formatting';

export function TransactionsPage() {
  const {
    state,
    activeHoldings,
    activeTransactions,
    activePortfolio,
    recordTransaction,
    deleteTransaction,
  } = useStockverse();

  const [txType, setTxType] = useState<TransactionType>('BUY');
  const [symbol, setSymbol] = useState(
    activeHoldings[0]?.symbol || Object.keys(state.catalog)[0] || 'AAPL'
  );
  const [stockName, setStockName] = useState(
    activeHoldings[0]?.stockName || state.catalog.AAPL?.stockName || 'Apple'
  );
  const [quantity, setQuantity] = useState('5');
  const [price, setPrice] = useState(
    String(
      activeHoldings[0]?.currentPrice ?? state.catalog.AAPL?.currentPrice ?? 180
    )
  );
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'quantity' | 'symbol'>('date');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const { currency, numberFormat } = state.settings;

  const heldShareInfo = activeHoldings.find(
    (h) => h.symbol === symbol.trim().toUpperCase()
  );

  const txDatesMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of activeTransactions) {
      map.set(tx.date, (map.get(tx.date) ?? 0) + 1);
    }
    return map;
  }, [activeTransactions]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string }> = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ day: null, iso: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [calendarMonth]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activeTransactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (selectedCalendarDate && tx.date !== selectedCalendarDate) return false;
      if (!q) return true;
      return (
        tx.symbol.toLowerCase().includes(q) ||
        tx.stockName.toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'date') return b.date.localeCompare(a.date);
      if (sortBy === 'amount')
        return b.quantity * b.price - a.quantity * a.price;
      if (sortBy === 'quantity') return b.quantity - a.quantity;
      return a.symbol.localeCompare(b.symbol);
    });

    return list;
  }, [activeTransactions, search, typeFilter, selectedCalendarDate, sortBy]);

  const handleSymbolChange = (val: string) => {
    const clean = val.toUpperCase();
    setSymbol(clean);
    const held = activeHoldings.find((h) => h.symbol === clean);
    const cat = state.catalog[clean];
    if (held) {
      setStockName(held.stockName);
      setPrice(String(held.currentPrice));
    } else if (cat) {
      setStockName(cat.stockName);
      setPrice(String(cat.currentPrice));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = recordTransaction({
      type: txType,
      symbol,
      stockName,
      quantity: Number(quantity),
      price: Number(price),
      date,
      notes,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to record transaction.');
      return;
    }
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Record Purchase / Sale Form */}
        <GlassCard className="p-5 lg:col-span-7">
          <div className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Record Purchase or Sale
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Portfolio: {activePortfolio.name} · Holdings and realized P&amp;L update automatically.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTxType('BUY')}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  txType === 'BUY'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Purchase (BUY)
              </button>
              <button
                type="button"
                onClick={() => setTxType('SELL')}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  txType === 'SELL'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Sale (SELL)
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Stock Symbol
                </label>
                <input
                  type="text"
                  list="tx-page-symbols"
                  value={symbol}
                  onChange={(e) => handleSymbolChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <datalist id="tx-page-symbols">
                  {Object.values(state.catalog).map((item) => (
                    <option key={item.symbol} value={item.symbol}>
                      {item.stockName}
                    </option>
                  ))}
                </datalist>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Stock Name
                </label>
                <input
                  type="text"
                  value={stockName}
                  onChange={(e) => setStockName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Quantity</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Available: {heldShareInfo ? formatQuantity(heldShareInfo.quantity) : '0'}
                  </span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Transaction Price ({currency})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Transaction Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional trade memo"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Total Value:{' '}
                <strong className="font-mono text-sm text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(
                    (Number(quantity) || 0) * (Number(price) || 0),
                    currency,
                    numberFormat
                  )}
                </strong>
              </div>
              <RippleButton type="submit" variant="primary">
                {txType === 'BUY' ? 'Record Purchase' : 'Record Sale'}
              </RippleButton>
            </div>
          </form>
        </GlassCard>

        {/* Interactive Transaction Calendar */}
        <GlassCard className="p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CalendarIcon
                className="h-4 w-4 text-indigo-600 dark:text-cyan-400"
                aria-hidden="true"
              />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Transaction Calendar
              </h2>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setCalendarMonth(
                    (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1)
                  )
                }
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[110px] text-center font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                {calendarMonth.toLocaleDateString('en-US', {
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setCalendarMonth(
                    (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1)
                  )
                }
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell) => {
              if (cell.day === null) {
                return <div key={cell.iso} className="h-9" />;
              }
              const count = txDatesMap.get(cell.iso) ?? 0;
              const isSelected = selectedCalendarDate === cell.iso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setDate(cell.iso);
                    setSelectedCalendarDate((prev) =>
                      prev === cell.iso ? '' : cell.iso
                    );
                  }}
                  title={
                    count > 0
                      ? `${count} recorded transaction(s) on ${cell.iso}`
                      : `Set transaction date to ${cell.iso}`
                  }
                  className={`relative flex h-9 flex-col items-center justify-center rounded-lg font-mono text-xs transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white dark:bg-cyan-500 dark:text-slate-950 font-bold'
                      : count > 0
                        ? 'bg-indigo-500/15 font-semibold text-indigo-700 hover:bg-indigo-500/25 dark:bg-cyan-500/20 dark:text-cyan-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{cell.day}</span>
                  {count > 0 && (
                    <span className="text-[9px] leading-none opacity-80">
                      {count}tx
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              {selectedCalendarDate
                ? `Filtering date: ${formatDateShort(selectedCalendarDate)}`
                : 'Click a date to set form date or filter history'}
            </span>
            {selectedCalendarDate && (
              <button
                type="button"
                onClick={() => setSelectedCalendarDate('')}
                className="font-medium text-indigo-600 hover:underline dark:text-cyan-400"
              >
                Clear date
              </button>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Transaction History Ledger */}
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
              placeholder="Search transaction history by symbol, name, or notes..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(['ALL', 'BUY', 'SELL'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    typeFilter === t
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <select
              aria-label="Sort transactions by"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'date' | 'amount' | 'quantity' | 'symbol')
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="date">Sort: Date (Newest)</option>
              <option value="amount">Sort: Total Value</option>
              <option value="quantity">Sort: Quantity</option>
              <option value="symbol">Sort: Symbol</option>
            </select>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Total Value</th>
                  <th className="px-4 py-3 text-right">Realized P&amp;L</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-5 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatDateShort(tx.date)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold">
                      <span
                        className={
                          tx.type === 'BUY'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-slate-900 dark:text-white">
                        {tx.symbol}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {tx.stockName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {formatQuantity(tx.quantity)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatMoney(tx.price, currency, numberFormat)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatMoney(tx.quantity * tx.price, currency, numberFormat)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {tx.realizedPnL !== undefined ? (
                        <span
                          className={
                            tx.realizedPnL >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {formatMoney(tx.realizedPnL, currency, numberFormat, {
                            signed: true,
                          })}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {tx.notes || '—'}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={`Delete transaction ${tx.symbol}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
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
