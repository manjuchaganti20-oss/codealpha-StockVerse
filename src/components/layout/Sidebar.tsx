import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Compass,
  Eye,
  FileSpreadsheet,
  Info,
  LayoutDashboard,
  Settings,
  TrendingUp,
  X,
} from 'lucide-react';
import { useStockverse } from '../../context/StockverseContext';
import { NavPage } from '../../types/stockverse';
import { formatMoney } from '../../utils/formatting';
import { summarizePortfolio } from '../../utils/calculations';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'portfolio', label: 'My Portfolio', icon: Briefcase },
  { id: 'explorer', label: 'Stock Explorer', icon: Compass },
  { id: 'watchlist', label: 'Watchlist', icon: Eye },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: Info },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const {
    state,
    activePage,
    setActivePage,
    activePortfolio,
    activeHoldings,
    activeTransactions,
    triggeredAlerts,
  } = useStockverse();

  const summary = summarizePortfolio(activeHoldings, activeTransactions);

  const handleNav = (id: NavPage) => {
    setActivePage(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden no-print"
        />
      )}

      <aside
        aria-label="Primary sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[256px] shrink-0 flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-xl transition-transform duration-200 dark:border-slate-800/80 dark:bg-[#0B1120]/90 lg:static lg:translate-x-0 no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-cyan-500 rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-sm">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              StockVerse
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const showWatchlistCount =
              item.id === 'watchlist' && state.watchlist.length > 0;
            const showAlertCount =
              item.id === 'settings' && triggeredAlerts.length > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-cyan-500 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600/12 via-violet-500/10 to-cyan-500/12 text-indigo-700 dark:from-indigo-500/20 dark:via-violet-500/15 dark:to-cyan-500/20 dark:text-cyan-300'
                    : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      isActive
                        ? 'text-indigo-600 dark:text-cyan-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>

                {showWatchlistCount && (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {state.watchlist.length}
                  </span>
                )}
                {showAlertCount && (
                  <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {triggeredAlerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/80 p-4 dark:border-slate-800/80">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              {activePortfolio.name}
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(
                summary.currentValue,
                state.settings.currency,
                state.settings.numberFormat
              )}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {state.settings.demoMode ? 'Sample Demo Data' : 'User Ledger'} · {state.settings.currency}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
