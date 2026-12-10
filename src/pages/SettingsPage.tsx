import { useState } from 'react';
import { Bell, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';
import { useStockverse } from '../context/StockverseContext';
import { storageService } from '../services/storageService';
import {
  CHART_TIMEFRAMES,
  ChartTimeframe,
  CurrencyCode,
  NumberFormatStyle,
  StockverseState,
} from '../types/stockverse';
import { formatMoney } from '../utils/formatting';

export function SettingsPage() {
  const {
    state,
    evaluatedAlerts,
    updateSettings,
    switchCurrencyWithOptionalConvert,
    addPriceAlert,
    togglePriceAlert,
    deletePriceAlert,
    resetDemoData,
    importBackupState,
    pushToast,
  } = useStockverse();

  const [convertOnSwitch, setConvertOnSwitch] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [alertSym, setAlertSym] = useState(
    Object.keys(state.catalog)[0] || 'AAPL'
  );
  const [alertCond, setAlertCond] = useState<'above' | 'below'>('above');
  const [alertPrice, setAlertPrice] = useState('');
  const [alertErr, setAlertErr] = useState('');

  const { currency, numberFormat } = state.settings;

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    setAlertErr('');
    const res = addPriceAlert(alertSym, alertCond, Number(alertPrice));
    if (!res.ok) {
      setAlertErr(res.error ?? 'Invalid alert parameters.');
      return;
    }
    setAlertPrice('');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StockverseState;
      if (
        parsed &&
        Array.isArray(parsed.portfolios) &&
        Array.isArray(parsed.holdings) &&
        parsed.settings
      ) {
        importBackupState(parsed);
      } else {
        pushToast({
          title: 'Invalid backup file',
          description: 'Please select a valid StockVerse JSON export.',
          variant: 'error',
        });
      }
    } catch {
      pushToast({
        title: 'Unable to read backup file',
        variant: 'error',
      });
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Display, Theme & Currency Preferences */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Appearance &amp; Accessibility
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Configure theme, motion preferences, and UI audio feedback.
          </p>

          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Color Theme
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between dark navy glassmorphism and light mode.
                </div>
              </div>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ theme: mode })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      state.settings.theme === mode
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Animations &amp; Background Effects
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Toggle 3D card tilt, counters, ripples, and floating particles.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.settings.animationsEnabled}
                onClick={() =>
                  updateSettings({
                    animationsEnabled: !state.settings.animationsEnabled,
                  })
                }
                className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  state.settings.animationsEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {state.settings.animationsEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Reduced Motion (Accessibility)
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Minimize all UI transitions and disable background motion.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.settings.reducedMotion}
                onClick={() =>
                  updateSettings({ reducedMotion: !state.settings.reducedMotion })
                }
                className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  state.settings.reducedMotion
                    ? 'bg-indigo-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {state.settings.reducedMotion ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Sound Effects
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Subtle Web Audio feedback on clicks, trades, and price alerts.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.settings.soundEnabled}
                onClick={() =>
                  updateSettings({ soundEnabled: !state.settings.soundEnabled })
                }
                className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  state.settings.soundEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {state.settings.soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Currency, Number Formatting &amp; Portfolio Defaults
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            INR (₹) is the default currency. Adjust formatting and default chart ranges.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Active Currency
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['INR', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() =>
                      switchCurrencyWithOptionalConvert(code, convertOnSwitch)
                    }
                    className={`rounded-xl border py-2 font-mono text-xs font-semibold transition-colors ${
                      currency === code
                        ? 'border-indigo-500 bg-indigo-600/10 text-indigo-700 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {code === 'INR' ? 'INR (₹)' : code === 'USD' ? 'USD ($)' : 'EUR (€)'}
                  </button>
                ))}
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={convertOnSwitch}
                  onChange={(e) => setConvertOnSwitch(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>
                  Scale existing amounts using sample FX rates when switching currency
                </span>
              </label>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Number Formatting Style
              </label>
              <select
                value={numberFormat}
                onChange={(e) =>
                  updateSettings({
                    numberFormat: e.target.value as NumberFormatStyle,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="indian">Indian Grouping (1,00,000.00)</option>
                <option value="international">International Grouping (100,000.00)</option>
                <option value="compact">Compact Shorthand (1.00L / 100.0K)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Default Chart Timeframe
              </label>
              <select
                value={state.settings.defaultTimeframe}
                onChange={(e) =>
                  updateSettings({
                    defaultTimeframe: e.target.value as ChartTimeframe,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {CHART_TIMEFRAMES.map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Custom Price Alerts */}
      <GlassCard className="p-5">
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <Bell className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Custom Price Alerts (Manual Price Triggers)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluated whenever you update stock prices manually in Portfolio or Stock Explorer.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddAlert}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
        >
          {alertErr && (
            <div className="sm:col-span-4 text-xs text-rose-600 dark:text-rose-400">
              {alertErr}
            </div>
          )}
          <select
            value={alertSym}
            onChange={(e) => setAlertSym(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {Object.values(state.catalog).map((c) => (
              <option key={c.symbol} value={c.symbol}>
                {c.symbol} ({formatMoney(c.currentPrice, currency, numberFormat)})
              </option>
            ))}
          </select>
          <select
            value={alertCond}
            onChange={(e) =>
              setAlertCond(e.target.value as 'above' | 'below')
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="above">Price is Above or Equal (≥)</option>
            <option value="below">Price is Below or Equal (≤)</option>
          </select>
          <input
            type="number"
            step="any"
            min="0.01"
            value={alertPrice}
            onChange={(e) => setAlertPrice(e.target.value)}
            placeholder={`Target price (${currency})`}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <RippleButton type="submit" variant="primary">
            Add Price Alert
          </RippleButton>
        </form>

        <div className="mt-4 divide-y divide-slate-200/70 dark:divide-slate-800">
          {evaluatedAlerts.length === 0 ? (
            <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
              No price alerts configured yet.
            </p>
          ) : (
            evaluatedAlerts.map((item) => (
              <div
                key={item.alert.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {item.alert.symbol}
                  </span>{' '}
                  <span className="text-slate-600 dark:text-slate-300">
                    {item.alert.condition === 'above' ? '≥' : '≤'}{' '}
                    {formatMoney(item.alert.targetPrice, currency, numberFormat)}
                  </span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">
                    (Current:{' '}
                    {item.currentPrice !== null
                      ? formatMoney(item.currentPrice, currency, numberFormat)
                      : '—'}
                    )
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      item.isTriggered
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.isTriggered
                      ? 'TRIGGERED'
                      : item.alert.enabled
                        ? 'Monitoring'
                        : 'Paused'}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePriceAlert(item.alert.id)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    {item.alert.enabled ? 'Pause' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePriceAlert(item.alert.id)}
                    aria-label={`Delete alert for ${item.alert.symbol}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Data Persistence, Backup & Reset Demo Data */}
      <GlassCard className="p-5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Local Storage Backup &amp; Demo Data
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          All portfolios, transactions, watchlist, and preferences persist in browser localStorage.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <RippleButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => storageService.exportBackupJson(state)}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON Backup</span>
          </RippleButton>

          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore JSON Backup</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <RippleButton
                type="button"
                size="sm"
                variant="danger"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
              >
                Confirm Reset Demo Data
              </RippleButton>
              <RippleButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </RippleButton>
            </div>
          ) : (
            <RippleButton
              type="button"
              size="sm"
              variant="danger"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </RippleButton>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
