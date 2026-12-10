import { useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { OnboardingModal } from './components/modals/OnboardingModal';
import { StockDetailModal } from './components/modals/StockDetailModal';
import { StockFormModal } from './components/modals/StockFormModal';
import { TransactionModal } from './components/modals/TransactionModal';
import { AnimatedBackground } from './components/ui/AnimatedBackground';
import { ToastStack } from './components/ui/ToastStack';
import { StockverseProvider, useStockverse } from './context/StockverseContext';
import { AboutPage } from './pages/AboutPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StockExplorerPage } from './pages/StockExplorerPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { Holding } from './types/stockverse';

function StockverseShell() {
  const { activePage, activeHoldings, isPageTransitioning } = useStockverse();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [stockFormOpen, setStockFormOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  const [prefillSymbol, setPrefillSymbol] = useState<string | undefined>(undefined);

  const [inspectingHoldingId, setInspectingHoldingId] = useState<string | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultSymbol, setTxDefaultSymbol] = useState<string | undefined>(undefined);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const inspectedHolding =
    activeHoldings.find((h) => h.id === inspectingHoldingId) ?? null;

  const openAddStock = (symbol?: string) => {
    setEditingHolding(null);
    setPrefillSymbol(symbol);
    setStockFormOpen(true);
  };

  const openEditHolding = (holding: Holding) => {
    setEditingHolding(holding);
    setPrefillSymbol(undefined);
    setStockFormOpen(true);
  };

  const openBuyTransaction = (symbol?: string) => {
    setTxDefaultSymbol(symbol);
    setTxModalOpen(true);
  };

  return (
    <div className="relative flex min-h-screen text-slate-900 dark:text-slate-100">
      <AnimatedBackground />

      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenQuickTransaction={() => openBuyTransaction()}
        />

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6">
          <div
            key={activePage}
            className={isPageTransitioning ? 'opacity-80' : 'sv-page-enter'}
          >
            {activePage === 'dashboard' && (
              <DashboardPage
                onOpenAddStock={() => openAddStock()}
                onOpenTransaction={() => openBuyTransaction()}
                onOpenOnboarding={() => setOnboardingOpen(true)}
                onInspectHolding={(h) => setInspectingHoldingId(h.id)}
              />
            )}
            {activePage === 'portfolio' && (
              <PortfolioPage
                onOpenAddStock={() => openAddStock()}
                onEditHolding={openEditHolding}
                onInspectHolding={(h) => setInspectingHoldingId(h.id)}
              />
            )}
            {activePage === 'explorer' && (
              <StockExplorerPage onAddStockSymbol={(sym) => openAddStock(sym)} />
            )}
            {activePage === 'watchlist' && (
              <WatchlistPage
                onBuyFromWatchlist={(sym) => openBuyTransaction(sym)}
              />
            )}
            {activePage === 'transactions' && <TransactionsPage />}
            {activePage === 'analytics' && <AnalyticsPage />}
            {activePage === 'reports' && <ReportsPage />}
            {activePage === 'settings' && <SettingsPage />}
            {activePage === 'about' && (
              <AboutPage onOpenOnboarding={() => setOnboardingOpen(true)} />
            )}
          </div>
        </main>

        <footer className="border-t border-slate-200/80 bg-white/60 px-6 py-4 text-xs text-slate-500 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0B1120]/60 dark:text-slate-400 no-print">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2">
            <span>StockVerse · Educational Portfolio Tracking Dashboard</span>
            <span>Sample &amp; manually entered prices only · Not financial advice</span>
          </div>
        </footer>
      </div>

      <StockFormModal
        isOpen={stockFormOpen}
        editingHolding={editingHolding}
        prefillSymbol={prefillSymbol}
        onClose={() => setStockFormOpen(false)}
      />

      <StockDetailModal
        holding={inspectedHolding}
        allHoldings={activeHoldings}
        onClose={() => setInspectingHoldingId(null)}
      />

      <TransactionModal
        isOpen={txModalOpen}
        defaultSymbol={txDefaultSymbol}
        defaultType="BUY"
        onClose={() => setTxModalOpen(false)}
      />

      <OnboardingModal
        isOpen={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
      />

      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <StockverseProvider>
      <StockverseShell />
    </StockverseProvider>
  );
}
