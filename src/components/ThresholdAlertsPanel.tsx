import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { PortfolioHolding, StockDefinition } from '../data/stockDictionary';
import {
  AlertCondition,
  AlertScope,
  EvaluatedAlert,
  PortfolioAlert,
} from '../utils/alerts';
import { formatCurrency } from '../utils/portfolioExport';

interface ThresholdAlertsPanelProps {
  evaluatedAlerts: EvaluatedAlert[];
  dictionary: Record<string, StockDefinition>;
  holdings: PortfolioHolding[];
  onAddAlert: (alert: Omit<PortfolioAlert, 'id' | 'createdAt'>) => void;
  onToggleAlert: (id: string) => void;
  onRemoveAlert: (id: string) => void;
}

export function ThresholdAlertsPanel({
  evaluatedAlerts,
  dictionary,
  holdings,
  onAddAlert,
  onToggleAlert,
  onRemoveAlert,
}: ThresholdAlertsPanelProps) {
  const [isFormOpen, setIsFormOpen] = useState(evaluatedAlerts.length === 0);
  const [scope, setScope] = useState<AlertScope>('portfolio');
  const [symbol, setSymbol] = useState<string>('AAPL');
  const [condition, setCondition] = useState<AlertCondition>('above');
  const [targetInput, setTargetInput] = useState<string>('3000');
  const [formError, setFormError] = useState<string>('');

  const availableSymbols = useMemo(() => {
    const set = new Set<string>(Object.keys(dictionary));
    for (const h of holdings) {
      set.add(h.symbol);
    }
    return Array.from(set).sort();
  }, [dictionary, holdings]);

  const breachedCount = evaluatedAlerts.filter((item) => item.isBreached).length;
  const activeCount = evaluatedAlerts.filter((item) => item.alert.enabled).length;

  function handleScopeChange(nextScope: AlertScope) {
    setScope(nextScope);
    setFormError('');
    if (nextScope === 'portfolio') {
      setTargetInput('3000');
    } else if (nextScope === 'stock_price') {
      const current = dictionary[symbol]?.price ?? 180;
      setTargetInput(String(current));
    } else {
      const holding = holdings.find((h) => h.symbol === symbol);
      const current = holding ? holding.quantity * holding.unitPrice : 2000;
      setTargetInput(String(Math.round(current)));
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedTarget = Number(targetInput);

    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setFormError('Enter a target amount greater than $0.');
      return;
    }

    if (scope !== 'portfolio' && !symbol.trim()) {
      setFormError('Select a stock symbol for this alert.');
      return;
    }

    onAddAlert({
      scope,
      symbol: scope === 'portfolio' ? undefined : symbol.trim().toUpperCase(),
      condition,
      targetValue: parsedTarget,
      enabled: true,
    });

    setFormError('');
    setIsFormOpen(false);
  }

  return (
    <section
      id="alerts"
      aria-labelledby="alerts-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="alerts-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Threshold Alerts
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
            {evaluatedAlerts.length === 0
              ? 'No alerts configured'
              : `${breachedCount} breached · ${activeCount} active`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsFormOpen((prev) => !prev);
            setFormError('');
          }}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isFormOpen ? 'Close' : 'New Alert'}</span>
        </button>
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-3 border-b border-slate-200 bg-slate-50 px-5 py-4"
        >
          <div>
            <label
              htmlFor="alert-scope-select"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Alert Target
            </label>
            <select
              id="alert-scope-select"
              value={scope}
              onChange={(e) => handleScopeChange(e.target.value as AlertScope)}
              className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              <option value="portfolio">Entire Portfolio Value</option>
              <option value="stock_price">Specific Stock Unit Price</option>
              <option value="stock_value">Specific Stock Holding Value</option>
            </select>
          </div>

          {scope !== 'portfolio' && (
            <div>
              <label
                htmlFor="alert-symbol-select"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Stock Symbol
              </label>
              <select
                id="alert-symbol-select"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                {availableSymbols.map((sym) => (
                  <option key={sym} value={sym}>
                    {sym}
                    {dictionary[sym] ? ` — ${dictionary[sym].name}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="alert-condition-select"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Condition
              </label>
              <select
                id="alert-condition-select"
                value={condition}
                onChange={(e) => setCondition(e.target.value as AlertCondition)}
                className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value="above">At or Above (≥)</option>
                <option value="below">At or Below (≤)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="alert-target-input"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Target (USD)
              </label>
              <input
                id="alert-target-input"
                type="number"
                min="0.01"
                step="0.01"
                value={targetInput}
                onChange={(e) => {
                  setTargetInput(e.target.value);
                  setFormError('');
                }}
                placeholder="3000.00"
                className="min-h-[36px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[36px] rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              Create Alert
            </button>
          </div>
        </form>
      )}

      {evaluatedAlerts.length === 0 ? (
        <div className="px-5 py-6 text-center text-xs text-slate-500">
          Set a target price for a stock or a total portfolio threshold above to monitor breaches in real time.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {evaluatedAlerts.map((item) => {
            const { alert, currentValue, isBreached, label, shortRule } = item;
            return (
              <div
                key={alert.id}
                className={`px-5 py-3.5 transition-colors ${
                  isBreached ? 'bg-amber-50/70' : 'bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      {isBreached ? (
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                      ) : alert.enabled ? (
                        <Bell
                          className="h-3.5 w-3.5 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      ) : (
                        <BellOff
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{label}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono font-medium text-slate-700 tabular-nums">
                        Target {shortRule}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        Now {currentValue !== null ? formatCurrency(currentValue) : '—'}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-medium">
                      {isBreached ? (
                        <span className="text-amber-800">
                          Breached — threshold condition met
                        </span>
                      ) : alert.enabled ? (
                        <span className="text-slate-500">Watching</span>
                      ) : (
                        <span className="text-slate-400">Paused</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleAlert(alert.id)}
                      aria-label={alert.enabled ? `Pause ${label} alert` : `Resume ${label} alert`}
                      title={alert.enabled ? 'Pause alert' : 'Resume alert'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-700"
                    >
                      {alert.enabled ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveAlert(alert.id)}
                      aria-label={`Delete ${label} alert`}
                      title="Delete alert"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
