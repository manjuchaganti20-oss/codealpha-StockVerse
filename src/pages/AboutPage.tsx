import { BookOpen, Calculator, ShieldAlert, Sparkles } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { RippleButton } from '../components/ui/RippleButton';

interface AboutPageProps {
  onOpenOnboarding: () => void;
}

export function AboutPage({ onOpenOnboarding }: AboutPageProps) {
  return (
    <div className="space-y-6">
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              StockVerse — Educational Stock Portfolio Tracker
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              StockVerse is an interactive financial education and portfolio tracking workspace built to demonstrate multi-portfolio accounting, weighted average cost basis, realized and unrealized P&amp;L tracking, Chart.js visualizations, and exportable financial reporting.
            </p>
          </div>
          <RippleButton type="button" variant="primary" onClick={onOpenOnboarding}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Launch Guided Tour</span>
          </RippleButton>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-5">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-cyan-400">
            <Calculator className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Calculation Methodology
            </h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Total Investment:</strong>{' '}
              Sum of (Purchase Price × Quantity) across active holdings.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Current Value:</strong>{' '}
              Sum of (Current Price × Quantity).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Unrealized P&amp;L:</strong>{' '}
              Current Value − Total Investment.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Return %:</strong>{' '}
              (Profit / Loss ÷ Total Investment) × 100 (safely returns 0% when investment is 0).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Realized P&amp;L:</strong>{' '}
              Computed on recorded SELL transactions as (Sale Price − Weighted Average Cost) × Sold Quantity.
            </li>
          </ul>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-cyan-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Transparent Price Sources
            </h3>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Every stock price in StockVerse displays its origin clearly:
          </p>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Sample Price:</strong>{' '}
              Predefined educational catalog values (e.g., AAPL 180, TSLA 250, MSFT 420, RELIANCE 2950).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Manual Price:</strong>{' '}
              User-updated prices entered in Portfolio, Stock Explorer, or Watchlist.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">External API:</strong>{' '}
              Reserved tag for future backend quote integrations.
            </li>
          </ul>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Educational Disclaimer
            </h3>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            StockVerse is strictly an educational portfolio calculation and record-keeping application.
          </p>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>Sample prices are not live or real-time market feeds.</li>
            <li>No financial advice, buy/sell signals, or price predictions are provided.</li>
            <li>No live brokerage or automated trading execution occurs.</li>
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
