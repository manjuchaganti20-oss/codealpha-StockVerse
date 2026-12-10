import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';
import { NavPage } from '../../types/stockverse';
import { playUiSound } from '../../utils/sound';
import { RippleButton } from '../ui/RippleButton';

interface TopHeaderProps {
  onOpenMobileMenu: () => void;
  onOpenQuickTransaction: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  portfolio: 'My Portfolio',
  explorer: 'Stock Explorer',
  watchlist: 'Watchlist',
  transactions: 'Transactions',
  analytics: 'Analytics',
  reports: 'Reports',
  settings: 'Settings',
  about: 'About StockVerse',
};

export function TopHeader({
  onOpenMobileMenu,
  onOpenQuickTransaction,
}: TopHeaderProps) {
  const { state, activePage, activePortfolio, setActivePortfolio, updateSettings } =
    useStockverse();

  const isDark = state.settings.theme === 'dark';

  const handleToggleTheme = () => {
    playUiSound('click', state.settings.soundEnabled);
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0B1120]/85 no-print">
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:hidden shrink-0"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate">StockVerse</span>
              <span aria-hidden="true">/</span>
              <span className="truncate font-medium text-indigo-600 dark:text-cyan-400">
                {PAGE_TITLES[activePage]}
              </span>
            </div>
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {PAGE_TITLES[activePage]}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <label className="sr-only" htmlFor="header-portfolio-select">
            Active Portfolio
          </label>
          <select
            id="header-portfolio-select"
            value={activePortfolio.id}
            onChange={(e) => setActivePortfolio(e.target.value)}
            className="hidden sm:block max-w-[200px] min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {state.portfolios.map((pf) => (
              <option key={pf.id} value={pf.id}>
                {pf.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-500"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            )}
          </button>

          <RippleButton
            type="button"
            onClick={onOpenQuickTransaction}
            variant="primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Record Trade</span>
            <span className="sm:hidden">Trade</span>
          </RippleButton>
        </div>
      </div>
    </header>
  );
}
