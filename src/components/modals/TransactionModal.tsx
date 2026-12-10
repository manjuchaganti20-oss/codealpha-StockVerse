import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';
import { TransactionType } from '../../types/stockverse';
import { formatMoney, formatQuantity } from '../../utils/formatting';
import { RippleButton } from '../ui/RippleButton';

interface TransactionModalProps {
  isOpen: boolean;
  defaultSymbol?: string;
  defaultType?: TransactionType;
  onClose: () => void;
}

export function TransactionModal({
  isOpen,
  defaultSymbol,
  defaultType = 'BUY',
  onClose,
}: TransactionModalProps) {
  const { state, activeHoldings, activePortfolio, recordTransaction } =
    useStockverse();
  const [type, setType] = useState<TransactionType>(defaultType);
  const [symbol, setSymbol] = useState('');
  const [stockName, setStockName] = useState('');
  const [quantity, setQuantity] = useState('5');
  const [price, setPrice] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setType(defaultType);
    const initialSym =
      defaultSymbol?.toUpperCase() ||
      activeHoldings[0]?.symbol ||
      Object.keys(state.catalog)[0] ||
      'AAPL';
    setSymbol(initialSym);
    const cat = state.catalog[initialSym];
    const held = activeHoldings.find((h) => h.symbol === initialSym);
    setStockName(held?.stockName ?? cat?.stockName ?? initialSym);
    setPrice(String(held?.currentPrice ?? cat?.currentPrice ?? ''));
    setQuantity('5');
    setDate(new Date().toISOString().slice(0, 10));
    setNotes('');
  }, [isOpen, defaultSymbol, defaultType, activeHoldings, state.catalog]);

  if (!isOpen) return null;

  const heldPosition = activeHoldings.find(
    (h) => h.symbol === symbol.trim().toUpperCase()
  );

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
    setError('');
    const result = recordTransaction({
      type,
      symbol,
      stockName,
      quantity: Number(quantity),
      price: Number(price),
      date,
      notes,
    });
    if (!result.ok) {
      setError(result.error ?? 'Could not record transaction.');
      return;
    }
    onClose();
  };

  const estimatedTotal = (Number(quantity) || 0) * (Number(price) || 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-tx-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="quick-tx-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Record Transaction
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Portfolio: {activePortfolio.name} · Educational ledger only
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setType('BUY')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                type === 'BUY'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Record Purchase (BUY)
            </button>
            <button
              type="button"
              onClick={() => setType('SELL')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                type === 'SELL'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Record Sale (SELL)
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Stock Symbol
              </label>
              <input
                type="text"
                list="tx-modal-symbols"
                value={symbol}
                onChange={(e) => handleSymbolChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <datalist id="tx-modal-symbols">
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
                {heldPosition && (
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Held: {formatQuantity(heldPosition.quantity)}
                  </span>
                )}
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
                Transaction Price ({state.settings.currency})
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
                placeholder="Optional note"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/60">
            <span className="text-slate-600 dark:text-slate-400">
              Estimated Transaction Value
            </span>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(
                estimatedTotal,
                state.settings.currency,
                state.settings.numberFormat
              )}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <RippleButton type="button" variant="secondary" onClick={onClose}>
              Cancel
            </RippleButton>
            <RippleButton type="submit" variant="primary">
              {type === 'BUY' ? 'Confirm Purchase' : 'Confirm Sale'}
            </RippleButton>
          </div>
        </form>
      </div>
    </div>
  );
}
