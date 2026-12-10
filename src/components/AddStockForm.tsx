import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { StockDefinition } from '../data/stockDictionary';
import { formatCurrency } from '../utils/portfolioExport';

interface AddStockFormProps {
  dictionary: Record<string, StockDefinition>;
  selectedSymbol: string;
  onSymbolSelected: (symbol: string) => void;
  onAddHolding: (params: {
    symbol: string;
    name: string;
    quantity: number;
    unitPrice: number;
    totalDividendsReceived: number;
    saveToDictionary: boolean;
  }) => void;
}

export function AddStockForm({
  dictionary,
  selectedSymbol,
  onSymbolSelected,
  onAddHolding,
}: AddStockFormProps) {
  const [symbolInput, setSymbolInput] = useState(selectedSymbol || 'AAPL');
  const [quantityInput, setQuantityInput] = useState('10');
  const [dividendsInput, setDividendsInput] = useState('0');
  const [customPriceInput, setCustomPriceInput] = useState('');
  const [customNameInput, setCustomNameInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (selectedSymbol) {
      setSymbolInput(selectedSymbol);
      setErrorMessage('');
    }
  }, [selectedSymbol]);

  const normalizedSymbol = symbolInput.trim().toUpperCase();
  const matchedEntry = normalizedSymbol ? dictionary[normalizedSymbol] : undefined;
  const isUnknownSymbol = normalizedSymbol.length > 0 && !matchedEntry;

  const parsedQuantity = Number(quantityInput);
  const parsedDividends = dividendsInput.trim() === '' ? 0 : Number(dividendsInput);
  const effectiveUnitPrice = matchedEntry
    ? matchedEntry.price
    : Number(customPriceInput);

  const hasValidPreview =
    normalizedSymbol.length > 0 &&
    Number.isFinite(parsedQuantity) &&
    parsedQuantity > 0 &&
    Number.isFinite(parsedDividends) &&
    parsedDividends >= 0 &&
    Number.isFinite(effectiveUnitPrice) &&
    effectiveUnitPrice > 0;

  const previewSubtotal = hasValidPreview ? parsedQuantity * effectiveUnitPrice : 0;
  const previewTotalReturn = hasValidPreview ? previewSubtotal + parsedDividends : 0;
  const previewYieldPct =
    hasValidPreview && previewSubtotal > 0
      ? (parsedDividends / previewSubtotal) * 100
      : 0;

  function handleSymbolChange(value: string) {
    const cleaned = value.toUpperCase();
    setSymbolInput(cleaned);
    onSymbolSelected(cleaned.trim());
    setErrorMessage('');
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!normalizedSymbol) {
      setErrorMessage('Enter a stock ticker symbol (for example, AAPL or TSLA).');
      return;
    }

    if (!/^[A-Z0-9.-]{1,10}$/.test(normalizedSymbol)) {
      setErrorMessage('Ticker symbols may contain 1 to 10 letters, numbers, dots, or hyphens.');
      return;
    }

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setErrorMessage('Quantity must be greater than 0.');
      return;
    }

    if (!Number.isFinite(parsedDividends) || parsedDividends < 0) {
      setErrorMessage('Dividends received must be $0 or greater.');
      return;
    }

    if (isUnknownSymbol && (!Number.isFinite(effectiveUnitPrice) || effectiveUnitPrice <= 0)) {
      setErrorMessage(
        `${normalizedSymbol} is not in the price dictionary. Enter a valid unit price greater than $0.`
      );
      return;
    }

    onAddHolding({
      symbol: normalizedSymbol,
      name: matchedEntry?.name || customNameInput.trim() || normalizedSymbol,
      quantity: parsedQuantity,
      unitPrice: effectiveUnitPrice,
      totalDividendsReceived: parsedDividends,
      saveToDictionary: isUnknownSymbol,
    });

    setErrorMessage('');
    setDividendsInput('0');
    if (isUnknownSymbol) {
      setCustomPriceInput('');
      setCustomNameInput('');
    }
  }

  const availableSymbols = Object.keys(dictionary);

  return (
    <section
      id="add-holding"
      aria-labelledby="add-holding-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="add-holding-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Add Stock Position
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter a stock symbol and share quantity. Known symbols resolve prices automatically from the dictionary.
          </p>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {availableSymbols.length} reference symbols loaded
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label
              htmlFor="stock-symbol-input"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Stock Symbol
            </label>
            <input
              id="stock-symbol-input"
              list="stock-symbol-suggestions"
              type="text"
              value={symbolInput}
              onChange={(e) => handleSymbolChange(e.target.value)}
              placeholder="e.g. AAPL, TSLA"
              autoComplete="off"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
            <datalist id="stock-symbol-suggestions">
              {Object.values(dictionary).map((stock) => (
                <option key={stock.symbol} value={stock.symbol}>
                  {stock.name} ({formatCurrency(stock.price)})
                </option>
              ))}
            </datalist>
            <div className="mt-1.5 min-h-[18px] text-xs text-slate-500 truncate">
              {matchedEntry ? (
                <span>
                  {matchedEntry.name} ·{' '}
                  <span className="font-mono font-medium text-slate-700 tabular-nums">
                    {formatCurrency(matchedEntry.price)}
                  </span>
                </span>
              ) : normalizedSymbol ? (
                <span className="text-amber-700">
                  Custom symbol · enter price below
                </span>
              ) : (
                <span>Select or type a ticker</span>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="stock-quantity-input"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Quantity
            </label>
            <input
              id="stock-quantity-input"
              type="number"
              min="0.0001"
              step="any"
              value={quantityInput}
              onChange={(e) => {
                setQuantityInput(e.target.value);
                setErrorMessage('');
              }}
              placeholder="10"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
            <div className="mt-1.5 min-h-[18px] text-xs text-slate-500">Shares</div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="stock-dividends-input"
              className="mb-1.5 block text-sm font-medium text-slate-700 whitespace-nowrap"
            >
              Dividends ($)
            </label>
            <input
              id="stock-dividends-input"
              type="number"
              min="0"
              step="0.01"
              value={dividendsInput}
              onChange={(e) => {
                setDividendsInput(e.target.value);
                setErrorMessage('');
              }}
              placeholder="0.00"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
            <div className="mt-1.5 min-h-[18px] text-xs text-slate-500">Received</div>
          </div>

          <div className="sm:col-span-4 flex flex-col justify-between">
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Estimated Total Return
              </span>
              <div className="flex min-h-[42px] items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
                <span className="text-xs text-slate-500">Value + Div</span>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {hasValidPreview ? formatCurrency(previewTotalReturn) : '—'}
                </span>
              </div>
            </div>
            <div className="mt-1.5 min-h-[18px] text-xs text-slate-500 font-mono tabular-nums truncate">
              {hasValidPreview
                ? `${formatCurrency(previewSubtotal)} · ${previewYieldPct.toFixed(2)}% yield`
                : 'Awaiting valid inputs'}
            </div>
          </div>
        </div>

        {isUnknownSymbol && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="custom-price-input"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Unit Price for {normalizedSymbol} (USD)
              </label>
              <input
                id="custom-price-input"
                type="number"
                min="0.01"
                step="0.01"
                value={customPriceInput}
                onChange={(e) => {
                  setCustomPriceInput(e.target.value);
                  setErrorMessage('');
                }}
                placeholder="e.g. 145.00"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>
            <div>
              <label
                htmlFor="custom-name-input"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Company Name (optional)
              </label>
              <input
                id="custom-name-input"
                type="text"
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                placeholder={`e.g. ${normalizedSymbol} Holdings`}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quick select:</span>
            {['AAPL', 'TSLA', 'MSFT', 'NVDA'].map((ticker) =>
              dictionary[ticker] ? (
                <button
                  key={ticker}
                  type="button"
                  onClick={() => handleSymbolChange(ticker)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                    normalizedSymbol === ticker
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {ticker} · ${dictionary[ticker].price}
                </button>
              ) : null
            )}
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add to Portfolio</span>
          </button>
        </div>
      </form>
    </section>
  );
}
