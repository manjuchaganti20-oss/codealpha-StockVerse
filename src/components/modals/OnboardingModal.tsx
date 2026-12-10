import { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  X,
} from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';
import { NavPage } from '../../types/stockverse';
import { RippleButton } from '../ui/RippleButton';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS: Array<{
  title: string;
  subtitle: string;
  description: string;
  targetPage: NavPage;
  ctaLabel: string;
  icon: typeof Briefcase;
}> = [
  {
    title: '01. Manage Multiple Portfolios',
    subtitle: 'Organize separate strategies in one workspace',
    description:
      'Switch between your Core Wealth Portfolio and Global Tech & AI, or create new portfolios with custom investment goals. All holdings and transactions remain saved in your browser.',
    targetPage: 'portfolio',
    ctaLabel: 'Open My Portfolio',
    icon: Briefcase,
  },
  {
    title: '02. Sample & Manual Price System',
    subtitle: 'Transparent educational pricing',
    description:
      'StockVerse starts with sample dictionary prices (AAPL: 180, TSLA: 250, RELIANCE: 2950, and more). Update any stock price manually in Stock Explorer—every update logs price history and checks your custom alerts.',
    targetPage: 'explorer',
    ctaLabel: 'Explore Stock Prices',
    icon: Compass,
  },
  {
    title: '03. Record Purchases & Sales',
    subtitle: 'Automatic holding & realized P&L updates',
    description:
      'Use the Transactions module and interactive calendar to log buys and sales. Selling automatically calculates realized profit/loss and prevents overselling beyond owned shares.',
    targetPage: 'transactions',
    ctaLabel: 'Open Transactions',
    icon: ArrowLeftRight,
  },
  {
    title: '04. Analytics & Exportable Reports',
    subtitle: 'Interactive Chart.js insights, CSV, PDF & Print',
    description:
      'Inspect category diversification, monthly cashflows, and best/worst performers in Analytics, or generate filtered CSV, PDF, and printable financial reports anytime.',
    targetPage: 'reports',
    ctaLabel: 'View Reports',
    icon: BarChart3,
  },
];

export function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
  const { setActivePage, updateSettings } = useStockverse();
  const [stepIdx, setStepIdx] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[stepIdx];
  const Icon = current.icon;

  const handleFinish = () => {
    updateSettings({ onboardingCompleted: true });
    onClose();
  };

  const handleJump = () => {
    updateSettings({ onboardingCompleted: true });
    setActivePage(current.targetPage);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="onboarding-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {current.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {current.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleFinish}
            aria-label="Close guided tour"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {current.description}
        </p>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          Educational Notice: StockVerse tracks sample and user-entered prices only. It does not execute brokerage trades or provide investment advice.
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {STEPS.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIdx
                    ? 'w-6 bg-indigo-600 dark:bg-cyan-400'
                    : 'w-2 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <RippleButton type="button" size="sm" variant="secondary" onClick={handleJump}>
              {current.ctaLabel}
            </RippleButton>
            {stepIdx < STEPS.length - 1 ? (
              <RippleButton
                type="button"
                size="sm"
                variant="primary"
                onClick={() => setStepIdx((i) => i + 1)}
              >
                Next
              </RippleButton>
            ) : (
              <RippleButton
                type="button"
                size="sm"
                variant="primary"
                onClick={handleFinish}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Done</span>
              </RippleButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
