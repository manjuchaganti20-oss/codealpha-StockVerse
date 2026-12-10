import React, { useState } from 'react';
import { AlertTriangle, Plus, RotateCcw } from 'lucide-react';
import { StockDefinition } from '../data/stockDictionary';
import { formatCurrency } from '../utils/portfolioExport';

interface PriceDictionaryPanelProps {
  dictionary: Record<string, StockDefinition>;
  selectedSymbol: string;
  hasCustomChanges: boolean;
  breachedPriceSymbols: Set<string>;
  onSelectSymbol: (symbol: string) => void;
  onUpsertDictionaryEntry: (entry: StockDefinition) => void;
  onResetDictionary: () => void;
}

export function PriceDictionaryPanel({
  dictionary,
  selectedSymbol,
  hasCustomChanges,
  breachedPriceSymbols,
  onSelectSymbol,
  onUpsertDictionaryEntry,
  onResetDictionary,
}: PriceDictionaryPanelProps) {
  const [showAddRow, setShowAddRow] = useState(false);
  const [newSymbol, setNewSymbol] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newName, setNewName] = useState('');
  const [formError, setFormError] = useState('');

  const entries = Object.values(dictionary);

  function handleSaveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedSymbol = newSymbol.trim().toUpperCase();
    const parsedPrice = Number(newPrice);

    if (!cleanedSymbol || !/^[A-Z0-9.-]{1,10}$/.test(cleanedSymbol)) {
      setFormError('Enter a valid ticker symbol (1–10 characters).');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Price must be greater than $0.');
      return;
    }

    onUpsertDictionaryEntry({
      symbol: cleanedSymbol,
      name: newName.trim() || dictionary[cleanedSymbol]?.name || cleanedSymbol,
      price: parsedPrice,
      isCustom: true,
    });

    onSelectSymbol(cleanedSymbol);
    setNewSymbol('');
    setNewPrice('');
    setNewName('');
    setFormError('');
    setShowAddRow(false);
  }

  return (
    <section
      id="dictionary"
      aria-labelledby="dictionary-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="dictionary-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Stock Price Dictionary
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click a symbol to fill the entry form.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasCustomChanges && (
            <button
              type="button"
              onClick={onResetDictionary}
              title="Restore default hardcoded prices"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowAddRow((prev) => !prev);
              setFormError('');
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showAddRow ? 'Close' : 'Set Price'}</span>
          </button>
        </div>
      </div>

      {showAddRow && (
        <form
          onSubmit={handleSaveEntry}
          className="space-y-3 border-b border-slate-200 bg-slate-50 px-5 py-4"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="dict-symbol" className="mb-1 block text-xs font-medium text-slate-700">
                Symbol
              </label>
              <input
                id="dict-symbol"
                type="text"
                value={newSymbol}
                onChange={(e) => {
                  setNewSymbol(e.target.value.toUpperCase());
                  setFormError('');
                }}
                placeholder="IBM"
                className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-slate-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="dict-price" className="mb-1 block text-xs font-medium text-slate-700">
                Price (USD)
              </label>
              <input
                id="dict-price"
                type="number"
                min="0.01"
                step="0.01"
                value={newPrice}
                onChange={(e) => {
                  setNewPrice(e.target.value);
                  setFormError('');
                }}
                placeholder="190.00"
                className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="dict-name" className="mb-1 block text-xs font-medium text-slate-700">
              Company Name (optional)
            </label>
            <input
              id="dict-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="International Business Machines"
              className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
          {formError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {formError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[34px] rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              Save to Dictionary
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-100">
        {entries.map((entry) => {
          const isSelected = selectedSymbol === entry.symbol;
          const isPriceBreached = breachedPriceSymbols.has(entry.symbol);
          return (
            <button
              key={entry.symbol}
              type="button"
              onClick={() => onSelectSymbol(entry.symbol)}
              className={`flex w-full items-center justify-between gap-3 px-5 py-2.5 text-left transition-colors duration-100 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-700 ${
                isSelected ? 'bg-emerald-50/70' : isPriceBreached ? 'bg-amber-50/50' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {entry.symbol}
                  </span>
                  {entry.isCustom && (
                    <span className="text-[11px] text-slate-500">· Custom</span>
                  )}
                  {isPriceBreached && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                      <AlertTriangle className="h-3 w-3 text-amber-700" aria-hidden="true" />
                      <span>Alert</span>
                    </span>
                  )}
                </div>
                <div className="truncate text-xs text-slate-500">{entry.name}</div>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                {formatCurrency(entry.price)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
