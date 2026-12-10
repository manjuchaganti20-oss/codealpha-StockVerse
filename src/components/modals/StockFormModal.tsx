import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';
import {
  Holding,
  PriceSource,
  STOCK_CATEGORIES,
  StockCategory,
} from '../../types/stockverse';
import { RippleButton } from '../ui/RippleButton';

interface StockFormModalProps {
  isOpen: boolean;
  editingHolding?: Holding | null;
  prefillSymbol?: string;
  onClose: () => void;
}

export function StockFormModal({
  isOpen,
  editingHolding,
  prefillSymbol,
  onClose,
}: StockFormModalProps) {
  const { state, addHolding, updateHolding } = useStockverse();
  const [symbol, setSymbol] = useState('');
  const [stockName, setStockName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState<StockCategory>('Technology');
  const [priceSource, setPriceSource] = useState<PriceSource>('manual');
  const [dividends, setDividends] = useState('0');
  const [notes, setNotes] = useState('');
  const [recordBuyTx, setRecordBuyTx] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingHolding) {
      setSymbol(editingHolding.symbol);
      setStockName(editingHolding.stockName);
      setCompanyName(editingHolding.companyName);
      setQuantity(String(editingHolding.quantity));
      setPurchasePrice(String(editingHolding.purchasePrice));
      setCurrentPrice(String(editingHolding.currentPrice));
      setPurchaseDate(editingHolding.purchaseDate);
      setCategory(editingHolding.category);
      setPriceSource(editingHolding.priceSource);
      setDividends(String(editingHolding.totalDividendsReceived || 0));
      setNotes(editingHolding.notes ?? '');
      setRecordBuyTx(false);
      return;
    }

    const sym = (prefillSymbol ?? '').toUpperCase();
    const catItem = sym ? state.catalog[sym] : undefined;
    if (catItem) {
      setSymbol(catItem.symbol);
      setStockName(catItem.stockName);
      setCompanyName(catItem.companyName);
      setPurchasePrice(String(catItem.currentPrice));
      setCurrentPrice(String(catItem.currentPrice));
      setCategory(catItem.category);
      setPriceSource(catItem.priceSource);
    } else {
      setSymbol('');
      setStockName('');
      setCompanyName('');
      setPurchasePrice('');
      setCurrentPrice('');
      setCategory('Technology');
      setPriceSource('manual');
    }
    setQuantity('10');
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setDividends('0');
    setNotes('');
    setRecordBuyTx(true);
  }, [isOpen, editingHolding, prefillSymbol, state.catalog]);

  if (!isOpen) return null;

  const handleSymbolAutofill = (val: string) => {
    const clean = val.toUpperCase();
    setSymbol(clean);
    const match = state.catalog[clean];
    if (match && !editingHolding) {
      setStockName(match.stockName);
      setCompanyName(match.companyName);
      setCurrentPrice(String(match.currentPrice));
      if (!purchasePrice) setPurchasePrice(String(match.currentPrice));
      setCategory(match.category);
      setPriceSource(match.priceSource);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const qtyNum = Number(quantity);
    const buyNum = Number(purchasePrice);
    const currNum = Number(currentPrice);
    const divNum = Number(dividends || 0);

    if (!symbol.trim()) {
      setError('Stock symbol is required.');
      return;
    }
    if (!stockName.trim() || !companyName.trim()) {
      setError('Stock name and company name are required.');
      return;
    }
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Quantity must be a positive number.');
      return;
    }
    if (!Number.isFinite(buyNum) || buyNum < 0) {
      setError('Purchase price must be zero or positive.');
      return;
    }
    if (!Number.isFinite(currNum) || currNum < 0) {
      setError('Current price must be zero or positive.');
      return;
    }
    if (!Number.isFinite(divNum) || divNum < 0) {
      setError('Dividends cannot be negative.');
      return;
    }

    const result = editingHolding
      ? updateHolding(editingHolding.id, {
          symbol: symbol.trim().toUpperCase(),
          stockName: stockName.trim(),
          companyName: companyName.trim(),
          quantity: qtyNum,
          purchasePrice: buyNum,
          currentPrice: currNum,
          purchaseDate,
          category,
          priceSource:
            currNum !== editingHolding.currentPrice ? 'manual' : priceSource,
          totalDividendsReceived: divNum,
          notes: notes.trim(),
        })
      : addHolding({
          symbol,
          stockName,
          companyName,
          quantity: qtyNum,
          purchasePrice: buyNum,
          currentPrice: currNum,
          purchaseDate,
          category,
          priceSource:
            state.catalog[symbol.trim().toUpperCase()] &&
            currNum === state.catalog[symbol.trim().toUpperCase()].currentPrice
              ? state.catalog[symbol.trim().toUpperCase()].priceSource
              : 'manual',
          totalDividendsReceived: divNum,
          notes: notes.trim(),
          recordBuyTransaction: recordBuyTx,
        });

    if (!result.ok) {
      setError(result.error ?? 'Unable to save holding.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="stock-form-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {editingHolding ? `Edit ${editingHolding.symbol}` : 'Add Stock Holding'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Select a sample dictionary symbol or enter custom stock details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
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
                list="stockverse-catalog-symbols"
                value={symbol}
                disabled={Boolean(editingHolding)}
                onChange={(e) => handleSymbolAutofill(e.target.value)}
                placeholder="e.g. AAPL, RELIANCE"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-cyan-500 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <datalist id="stockverse-catalog-symbols">
                {Object.values(state.catalog).map((item) => (
                  <option key={item.symbol} value={item.symbol}>
                    {item.stockName} — {item.currentPrice}
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StockCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {STOCK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Stock Name
              </label>
              <input
                type="text"
                value={stockName}
                onChange={(e) => setStockName(e.target.value)}
                placeholder="e.g. Apple"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Apple Inc."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Quantity (Shares)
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
                Purchase Date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Purchase Price ({state.settings.currency})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Current Price ({state.settings.currency})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Dividends Received ({state.settings.currency})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={dividends}
                onChange={(e) => setDividends(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Entry reason or label"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {!editingHolding && (
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={recordBuyTx}
                onChange={(e) => setRecordBuyTx(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-cyan-500"
              />
              <span>Also log this entry in the Transaction History ledger</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <RippleButton type="button" variant="secondary" onClick={onClose}>
              Cancel
            </RippleButton>
            <RippleButton type="submit" variant="primary">
              {editingHolding ? 'Save Changes' : 'Add Holding'}
            </RippleButton>
          </div>
        </form>
      </div>
    </div>
  );
}
