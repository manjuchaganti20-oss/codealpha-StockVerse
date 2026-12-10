import { useMemo, useState } from 'react';
import { Eye, EyeOff, TrendingDown, TrendingUp, X } from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';
import { Holding } from '../../types/stockverse';
import { enrichHoldings } from '../../utils/calculations';
import {
  formatDateShort,
  formatMoney,
  formatPercent,
  formatPriceSourceLabel,
  formatQuantity,
} from '../../utils/formatting';
import { ChartCanvas } from '../charts/ChartCanvas';
import { RippleButton } from '../ui/RippleButton';

interface StockDetailModalProps {
  holding: Holding | null;
  allHoldings: Holding[];
  onClose: () => void;
}

export function StockDetailModal({
  holding,
  allHoldings,
  onClose,
}: StockDetailModalProps) {
  const { state, isInWatchlist, toggleWatchlist, updateStockPrice } =
    useStockverse();
  const [priceInput, setPriceInput] = useState<string>('');
  const [priceError, setPriceError] = useState<string>('');

  const metrics = useMemo(() => {
    if (!holding) return null;
    return enrichHoldings(allHoldings).find((h) => h.id === holding.id) ?? null;
  }, [holding, allHoldings]);

  const catalogItem = holding ? state.catalog[holding.symbol] : undefined;

  const historyChartConfig = useMemo(() => {
    const history = catalogItem?.priceHistory ?? [];
    const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
    return {
      type: 'line' as const,
      data: {
        labels: sorted.map((p) => formatDateShort(p.date)),
        datasets: [
          {
            label: `${holding?.symbol ?? ''} Recorded Price`,
            data: sorted.map((p) => p.price),
            borderColor: '#06B6D4',
            backgroundColor: 'rgba(6, 182, 212, 0.14)',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: false },
        },
      },
    };
  }, [catalogItem, holding?.symbol]);

  if (!holding || !metrics) return null;

  const watched = isInWatchlist(holding.symbol);
  const { currency, numberFormat } = state.settings;
  const isGain = metrics.unrealizedPnL >= 0;

  const handleManualPriceSave = (e: React.FormEvent) => {
    e.preventDefault();
    setPriceError('');
    const parsed = Number(priceInput);
    const res = updateStockPrice(holding.symbol, parsed, 'manual');
    if (!res.ok) {
      setPriceError(res.error ?? 'Invalid price');
      return;
    }
    setPriceInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-indigo-600 dark:text-cyan-400">
                {holding.symbol}
              </span>
              <span aria-hidden="true">·</span>
              <span>{holding.category}</span>
              <span aria-hidden="true">·</span>
              <span>{formatPriceSourceLabel(holding.priceSource)}</span>
            </div>
            <h2
              id="stock-detail-title"
              className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              {holding.companyName}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <RippleButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => toggleWatchlist(holding.symbol)}
            >
              {watched ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unwatch</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Watchlist</span>
                </>
              )}
            </RippleButton>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail view"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Quantity Held
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {formatQuantity(metrics.quantity)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Avg Purchase Price
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(metrics.purchasePrice, currency, numberFormat)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Current Value
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(metrics.currentValue, currency, numberFormat)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Unrealized P&amp;L
            </div>
            <div
              className={`mt-1 flex items-center gap-1 font-mono text-sm font-bold tabular-nums ${
                isGain
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {isGain ? (
                <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{formatPercent(metrics.returnPct)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Portfolio Allocation:{' '}
            <strong className="font-mono text-slate-900 dark:text-white">
              {metrics.allocationPct.toFixed(2)}%
            </strong>
          </span>
          <span>
            Purchase Date:{' '}
            <strong className="font-mono text-slate-900 dark:text-white">
              {formatDateShort(metrics.purchaseDate)}
            </strong>
          </span>
          <span>
            Dividends:{' '}
            <strong className="font-mono text-slate-900 dark:text-white">
              {formatMoney(metrics.totalDividendsReceived || 0, currency, numberFormat)}
            </strong>
          </span>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Recorded Price History
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {catalogItem?.priceSource === 'sample'
                ? 'Illustrative sample baseline + manual updates'
                : 'Manual price update history'}
            </span>
          </div>
          {catalogItem && catalogItem.priceHistory.length > 0 ? (
            <ChartCanvas
              config={historyChartConfig}
              heightClass="h-[200px]"
              ariaLabel={`${holding.symbol} recorded price history chart`}
            />
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No historical price snapshots recorded for this symbol yet.
            </p>
          )}
        </div>

        <form
          onSubmit={handleManualPriceSave}
          className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800"
        >
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Update Current Price Manually ({currency})
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="number"
              step="any"
              min="0.01"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder={`Current: ${holding.currentPrice}`}
              className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <RippleButton type="submit" variant="primary" size="sm">
              Update Manual Price
            </RippleButton>
          </div>
          {priceError && (
            <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
              {priceError}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
