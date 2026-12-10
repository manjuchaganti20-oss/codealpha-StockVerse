import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Holding,
  NavPage,
  Portfolio,
  PriceAlert,
  PriceSource,
  StockCatalogItem,
  StockCategory,
  StockverseState,
  ToastMessage,
  Transaction,
  TransactionType,
  UserSettings,
} from '../types/stockverse';
import { EvaluatedAlert, evaluatePriceAlerts } from '../utils/calculations';
import { formatMoney } from '../utils/formatting';
import { playUiSound } from '../utils/sound';
import { SAMPLE_FX_FROM_INR, storageService } from '../services/storageService';

export interface AddHoldingInput {
  symbol: string;
  stockName: string;
  companyName: string;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate: string;
  category: StockCategory;
  priceSource: PriceSource;
  totalDividendsReceived?: number;
  notes?: string;
  recordBuyTransaction?: boolean;
}

export interface RecordTransactionInput {
  type: TransactionType;
  symbol: string;
  stockName: string;
  companyName?: string;
  category?: StockCategory;
  quantity: number;
  price: number;
  date: string;
  notes: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface StockverseContextValue {
  state: StockverseState;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  activePortfolio: Portfolio;
  activeHoldings: Holding[];
  activeTransactions: Transaction[];
  evaluatedAlerts: EvaluatedAlert[];
  triggeredAlerts: EvaluatedAlert[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  isPageTransitioning: boolean;

  // Portfolio actions
  setActivePortfolio: (id: string) => void;
  createPortfolio: (name: string, description: string, goalAmount: number) => ActionResult;
  updatePortfolio: (id: string, updates: Partial<Pick<Portfolio, 'name' | 'description' | 'goalAmount'>>) => void;
  deletePortfolio: (id: string) => ActionResult;

  // Holding actions
  addHolding: (input: AddHoldingInput) => ActionResult;
  updateHolding: (id: string, updates: Partial<Omit<Holding, 'id' | 'portfolioId'>>) => ActionResult;
  deleteHolding: (id: string) => void;

  // Transaction actions
  recordTransaction: (input: RecordTransactionInput) => ActionResult;
  deleteTransaction: (id: string) => void;

  // Catalog & manual price updates
  updateStockPrice: (symbol: string, newPrice: number, source?: PriceSource) => ActionResult;
  addCatalogStock: (item: {
    symbol: string;
    stockName: string;
    companyName: string;
    currentPrice: number;
    category: StockCategory;
    priceSource?: PriceSource;
  }) => ActionResult;

  // Watchlist actions
  isInWatchlist: (symbol: string) => boolean;
  toggleWatchlist: (symbol: string) => void;
  updateWatchlistNote: (symbol: string, targetPrice?: number, notes?: string) => void;

  // Alert actions
  addPriceAlert: (symbol: string, condition: 'above' | 'below', targetPrice: number) => ActionResult;
  togglePriceAlert: (id: string) => void;
  deletePriceAlert: (id: string) => void;

  // Settings & lifecycle
  updateSettings: (updates: Partial<UserSettings>) => void;
  switchCurrencyWithOptionalConvert: (newCurrency: UserSettings['currency'], convertAmounts: boolean) => void;
  resetDemoData: () => void;
  importBackupState: (nextState: StockverseState) => void;
}

const StockverseContext = createContext<StockverseContextValue | null>(null);

export function StockverseProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StockverseState>(() => storageService.loadState());
  const [activePage, setActivePageRaw] = useState<NavPage>('dashboard');
  const [isPageTransitioning, setIsPageTransitioning] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    storageService.saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (!state.settings.animationsEnabled || state.settings.reducedMotion) {
      root.classList.add('sv-no-motion');
    } else {
      root.classList.remove('sv-no-motion');
    }
  }, [state.settings.theme, state.settings.animationsEnabled, state.settings.reducedMotion]);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const setActivePage = (page: NavPage) => {
    if (page === activePage) return;
    playUiSound('click', state.settings.soundEnabled);
    if (state.settings.animationsEnabled && !state.settings.reducedMotion) {
      setIsPageTransitioning(true);
      window.setTimeout(() => setIsPageTransitioning(false), 180);
    }
    setActivePageRaw(page);
    window.scrollTo({ top: 0, behavior: state.settings.animationsEnabled ? 'smooth' : 'auto' });
  };

  const activePortfolio = useMemo(() => {
    return (
      state.portfolios.find((p) => p.id === state.settings.activePortfolioId) ??
      state.portfolios[0]
    );
  }, [state.portfolios, state.settings.activePortfolioId]);

  const activeHoldings = useMemo(
    () => state.holdings.filter((h) => h.portfolioId === activePortfolio.id),
    [state.holdings, activePortfolio.id]
  );

  const activeTransactions = useMemo(
    () =>
      state.transactions
        .filter((tx) => tx.portfolioId === activePortfolio.id)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [state.transactions, activePortfolio.id]
  );

  const evaluatedAlerts = useMemo(
    () => evaluatePriceAlerts(state.alerts, state.catalog),
    [state.alerts, state.catalog]
  );

  const triggeredAlerts = useMemo(
    () => evaluatedAlerts.filter((item) => item.isTriggered),
    [evaluatedAlerts]
  );

  const setActivePortfolio = (id: string) => {
    playUiSound('click', state.settings.soundEnabled);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, activePortfolioId: id },
    }));
  };

  const createPortfolio = (
    name: string,
    description: string,
    goalAmount: number
  ): ActionResult => {
    const trimmed = name.trim();
    if (!trimmed) {
      return { ok: false, error: 'Portfolio name is required.' };
    }
    if (!Number.isFinite(goalAmount) || goalAmount < 0) {
      return { ok: false, error: 'Goal amount must be zero or positive.' };
    }

    const id = `pf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newPortfolio: Portfolio = {
      id,
      name: trimmed,
      description: description.trim() || 'Custom portfolio',
      goalAmount,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      portfolios: [...prev.portfolios, newPortfolio],
      settings: { ...prev.settings, activePortfolioId: id },
    }));
    playUiSound('success', state.settings.soundEnabled);
    pushToast({
      title: `Created "${trimmed}"`,
      description: 'Switched to your new portfolio.',
      variant: 'success',
    });
    return { ok: true };
  };

  const updatePortfolio = (
    id: string,
    updates: Partial<Pick<Portfolio, 'name' | 'description' | 'goalAmount'>>
  ) => {
    setState((prev) => ({
      ...prev,
      portfolios: prev.portfolios.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
    playUiSound('success', state.settings.soundEnabled);
  };

  const deletePortfolio = (id: string): ActionResult => {
    if (state.portfolios.length <= 1) {
      return { ok: false, error: 'At least one portfolio must remain active.' };
    }
    const target = state.portfolios.find((p) => p.id === id);
    const remaining = state.portfolios.filter((p) => p.id !== id);
    setState((prev) => ({
      ...prev,
      portfolios: remaining,
      holdings: prev.holdings.filter((h) => h.portfolioId !== id),
      transactions: prev.transactions.filter((tx) => tx.portfolioId !== id),
      settings: {
        ...prev.settings,
        activePortfolioId:
          prev.settings.activePortfolioId === id
            ? remaining[0].id
            : prev.settings.activePortfolioId,
      },
    }));
    playUiSound('delete', state.settings.soundEnabled);
    pushToast({
      title: `Deleted "${target?.name ?? 'Portfolio'}"`,
      variant: 'info',
    });
    return { ok: true };
  };

  const addHolding = (input: AddHoldingInput): ActionResult => {
    const symbol = input.symbol.trim().toUpperCase();
    if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) {
      return { ok: false, error: 'Enter a valid stock symbol (1–12 characters).' };
    }
    if (!input.stockName.trim() || !input.companyName.trim()) {
      return { ok: false, error: 'Stock name and company name are required.' };
    }
    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
      return { ok: false, error: 'Quantity must be greater than 0.' };
    }
    if (!Number.isFinite(input.purchasePrice) || input.purchasePrice < 0) {
      return { ok: false, error: 'Purchase price cannot be negative.' };
    }
    if (!Number.isFinite(input.currentPrice) || input.currentPrice < 0) {
      return { ok: false, error: 'Current price cannot be negative.' };
    }

    const today = new Date().toISOString().slice(0, 10);
    const date = input.purchaseDate || today;

    setState((prev) => {
      const existingIdx = prev.holdings.findIndex(
        (h) => h.portfolioId === prev.settings.activePortfolioId && h.symbol === symbol
      );

      let nextHoldings: Holding[];
      if (existingIdx >= 0) {
        nextHoldings = [...prev.holdings];
        const existing = nextHoldings[existingIdx];
        const combinedQty = Number((existing.quantity + input.quantity).toFixed(4));
        const weightedBuy =
          (existing.quantity * existing.purchasePrice +
            input.quantity * input.purchasePrice) /
          combinedQty;

        nextHoldings[existingIdx] = {
          ...existing,
          stockName: input.stockName.trim(),
          companyName: input.companyName.trim(),
          quantity: combinedQty,
          purchasePrice: Number(weightedBuy.toFixed(4)),
          currentPrice: input.currentPrice,
          category: input.category,
          priceSource: input.priceSource,
          totalDividendsReceived:
            (existing.totalDividendsReceived || 0) +
            (input.totalDividendsReceived || 0),
          notes: input.notes ?? existing.notes,
        };
      } else {
        const created: Holding = {
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          portfolioId: prev.settings.activePortfolioId,
          symbol,
          stockName: input.stockName.trim(),
          companyName: input.companyName.trim(),
          quantity: Number(input.quantity.toFixed(4)),
          purchasePrice: input.purchasePrice,
          currentPrice: input.currentPrice,
          purchaseDate: date,
          category: input.category,
          priceSource: input.priceSource,
          totalDividendsReceived: input.totalDividendsReceived ?? 0,
          notes: input.notes,
        };
        nextHoldings = [created, ...prev.holdings];
      }

      const existingCat = prev.catalog[symbol];
      const nextCatalog: Record<string, StockCatalogItem> = {
        ...prev.catalog,
        [symbol]: existingCat
          ? {
              ...existingCat,
              currentPrice: input.currentPrice,
              priceSource: input.priceSource,
              lastUpdated: today,
            }
          : {
              symbol,
              stockName: input.stockName.trim(),
              companyName: input.companyName.trim(),
              currentPrice: input.currentPrice,
              previousClose: input.currentPrice,
              priceSource: input.priceSource,
              category: input.category,
              lastUpdated: today,
              priceHistory: [
                {
                  date,
                  price: input.purchasePrice,
                  source: input.priceSource,
                  note: 'Added position',
                },
                {
                  date: today,
                  price: input.currentPrice,
                  source: input.priceSource,
                  note: 'Initial current price',
                },
              ],
            },
      };

      const nextTransactions =
        input.recordBuyTransaction !== false
          ? [
              {
                id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                portfolioId: prev.settings.activePortfolioId,
                type: 'BUY' as const,
                symbol,
                stockName: input.stockName.trim(),
                quantity: Number(input.quantity.toFixed(4)),
                price: input.purchasePrice,
                date,
                notes: input.notes || 'Added stock holding',
                createdAt: new Date().toISOString(),
              },
              ...prev.transactions,
            ]
          : prev.transactions;

      return {
        ...prev,
        holdings: nextHoldings,
        catalog: nextCatalog,
        transactions: nextTransactions,
      };
    });

    playUiSound('success', state.settings.soundEnabled);
    pushToast({
      title: `Added ${symbol} to portfolio`,
      description: `${input.quantity} shares recorded.`,
      variant: 'success',
    });
    return { ok: true };
  };

  const updateHolding = (
    id: string,
    updates: Partial<Omit<Holding, 'id' | 'portfolioId'>>
  ): ActionResult => {
    if (updates.quantity !== undefined && (!Number.isFinite(updates.quantity) || updates.quantity <= 0)) {
      return { ok: false, error: 'Quantity must be greater than 0.' };
    }
    if (updates.purchasePrice !== undefined && (!Number.isFinite(updates.purchasePrice) || updates.purchasePrice < 0)) {
      return { ok: false, error: 'Purchase price cannot be negative.' };
    }
    if (updates.currentPrice !== undefined && (!Number.isFinite(updates.currentPrice) || updates.currentPrice < 0)) {
      return { ok: false, error: 'Current price cannot be negative.' };
    }

    setState((prev) => {
      const target = prev.holdings.find((h) => h.id === id);
      if (!target) return prev;
      const nextHoldings = prev.holdings.map((h) =>
        h.id === id ? { ...h, ...updates } : h
      );
      const nextCatalog = { ...prev.catalog };
      if (updates.currentPrice !== undefined && nextCatalog[target.symbol]) {
        const today = new Date().toISOString().slice(0, 10);
        const cat = nextCatalog[target.symbol];
        nextCatalog[target.symbol] = {
          ...cat,
          previousClose: cat.currentPrice,
          currentPrice: updates.currentPrice,
          priceSource: updates.priceSource ?? 'manual',
          lastUpdated: today,
          priceHistory: [
            ...cat.priceHistory,
            {
              date: today,
              price: updates.currentPrice,
              source: updates.priceSource ?? 'manual',
              note: 'Updated via holding editor',
            },
          ],
        };
      }
      return {
        ...prev,
        holdings: nextHoldings,
        catalog: nextCatalog,
      };
    });

    playUiSound('success', state.settings.soundEnabled);
    pushToast({ title: 'Holding updated', variant: 'success' });
    return { ok: true };
  };

  const deleteHolding = (id: string) => {
    const target = state.holdings.find((h) => h.id === id);
    setState((prev) => ({
      ...prev,
      holdings: prev.holdings.filter((h) => h.id !== id),
    }));
    playUiSound('delete', state.settings.soundEnabled);
    pushToast({
      title: `Removed ${target?.symbol ?? 'holding'}`,
      variant: 'info',
    });
  };

  const recordTransaction = (input: RecordTransactionInput): ActionResult => {
    const symbol = input.symbol.trim().toUpperCase();
    if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) {
      return { ok: false, error: 'Valid stock symbol is required.' };
    }
    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
      return { ok: false, error: 'Quantity must be greater than 0.' };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return { ok: false, error: 'Transaction price must be greater than 0.' };
    }
    if (!input.date) {
      return { ok: false, error: 'Transaction date is required.' };
    }

    const existingHolding = state.holdings.find(
      (h) => h.portfolioId === activePortfolio.id && h.symbol === symbol
    );

    if (input.type === 'SELL') {
      if (!existingHolding || existingHolding.quantity <= 0) {
        return {
          ok: false,
          error: `You do not hold any shares of ${symbol} in ${activePortfolio.name}.`,
        };
      }
      if (input.quantity > existingHolding.quantity + 1e-9) {
        return {
          ok: false,
          error: `Cannot sell ${input.quantity} shares of ${symbol}. Available quantity: ${existingHolding.quantity}.`,
        };
      }
    }

    let realizedPnL: number | undefined;
    if (input.type === 'SELL' && existingHolding) {
      realizedPnL = Number(
        ((input.price - existingHolding.purchasePrice) * input.quantity).toFixed(2)
      );
    }

    const catEntry = state.catalog[symbol];
    const resolvedStockName =
      input.stockName.trim() ||
      existingHolding?.stockName ||
      catEntry?.stockName ||
      symbol;
    const resolvedCompany =
      input.companyName?.trim() ||
      existingHolding?.companyName ||
      catEntry?.companyName ||
      resolvedStockName;
    const resolvedCategory =
      input.category ||
      existingHolding?.category ||
      catEntry?.category ||
      'Technology';
    const currentMarketRef = catEntry?.currentPrice ?? input.price;
    const currentPriceSource = catEntry?.priceSource ?? 'manual';

    const newTx: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      portfolioId: activePortfolio.id,
      type: input.type,
      symbol,
      stockName: resolvedStockName,
      quantity: Number(input.quantity.toFixed(4)),
      price: input.price,
      date: input.date,
      notes: input.notes.trim(),
      realizedPnL,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      let nextHoldings = [...prev.holdings];
      const idx = nextHoldings.findIndex(
        (h) => h.portfolioId === activePortfolio.id && h.symbol === symbol
      );

      if (input.type === 'BUY') {
        if (idx >= 0) {
          const curr = nextHoldings[idx];
          const newQty = Number((curr.quantity + input.quantity).toFixed(4));
          const newAvgPrice =
            (curr.quantity * curr.purchasePrice + input.quantity * input.price) /
            newQty;
          nextHoldings[idx] = {
            ...curr,
            quantity: newQty,
            purchasePrice: Number(newAvgPrice.toFixed(4)),
          };
        } else {
          nextHoldings = [
            {
              id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              portfolioId: activePortfolio.id,
              symbol,
              stockName: resolvedStockName,
              companyName: resolvedCompany,
              quantity: Number(input.quantity.toFixed(4)),
              purchasePrice: input.price,
              currentPrice: currentMarketRef,
              purchaseDate: input.date,
              category: resolvedCategory,
              priceSource: currentPriceSource,
              totalDividendsReceived: 0,
            },
            ...nextHoldings,
          ];
        }
      } else if (idx >= 0) {
        const curr = nextHoldings[idx];
        const remainingQty = Number((curr.quantity - input.quantity).toFixed(4));
        if (remainingQty <= 0.0001) {
          nextHoldings = nextHoldings.filter((_, i) => i !== idx);
        } else {
          nextHoldings[idx] = {
            ...curr,
            quantity: remainingQty,
          };
        }
      }

      const nextCatalog = { ...prev.catalog };
      if (!nextCatalog[symbol]) {
        nextCatalog[symbol] = {
          symbol,
          stockName: resolvedStockName,
          companyName: resolvedCompany,
          currentPrice: input.price,
          previousClose: input.price,
          priceSource: 'manual',
          category: resolvedCategory,
          lastUpdated: input.date,
          priceHistory: [
            {
              date: input.date,
              price: input.price,
              source: 'manual',
              note: 'Recorded from transaction',
            },
          ],
        };
      }

      return {
        ...prev,
        holdings: nextHoldings,
        transactions: [newTx, ...prev.transactions],
        catalog: nextCatalog,
      };
    });

    playUiSound('success', state.settings.soundEnabled);
    pushToast({
      title: `${input.type === 'BUY' ? 'Purchase' : 'Sale'} recorded: ${symbol}`,
      description:
        realizedPnL !== undefined
          ? `Realized P&L: ${formatMoney(realizedPnL, state.settings.currency, state.settings.numberFormat, { signed: true })}`
          : `${input.quantity} shares @ ${formatMoney(input.price, state.settings.currency, state.settings.numberFormat)}`,
      variant: 'success',
    });
    return { ok: true };
  };

  const deleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    playUiSound('delete', state.settings.soundEnabled);
    pushToast({ title: 'Transaction log entry deleted', variant: 'info' });
  };

  const updateStockPrice = (
    rawSymbol: string,
    newPrice: number,
    source: PriceSource = 'manual'
  ): ActionResult => {
    const symbol = rawSymbol.trim().toUpperCase();
    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      return { ok: false, error: 'Price must be greater than zero.' };
    }

    const today = new Date().toISOString().slice(0, 10);
    const matchingAlerts = state.alerts.filter(
      (a) =>
        a.enabled &&
        a.symbol === symbol &&
        ((a.condition === 'above' && newPrice >= a.targetPrice) ||
          (a.condition === 'below' && newPrice <= a.targetPrice))
    );

    setState((prev) => {
      const cat = prev.catalog[symbol];
      const nextCatalog = { ...prev.catalog };
      if (cat) {
        const filteredHist = cat.priceHistory.filter((pt) => pt.date !== today);
        nextCatalog[symbol] = {
          ...cat,
          previousClose: cat.currentPrice,
          currentPrice: newPrice,
          priceSource: source,
          lastUpdated: today,
          priceHistory: [
            ...filteredHist,
            {
              date: today,
              price: newPrice,
              source,
              note: source === 'manual' ? 'Manual user update' : 'Updated price',
            },
          ],
        };
      }

      const nextHoldings = prev.holdings.map((h) =>
        h.symbol === symbol
          ? { ...h, currentPrice: newPrice, priceSource: source }
          : h
      );

      return {
        ...prev,
        catalog: nextCatalog,
        holdings: nextHoldings,
      };
    });

    if (matchingAlerts.length > 0) {
      playUiSound('alert', state.settings.soundEnabled);
      pushToast({
        title: `Price alert triggered for ${symbol}`,
        description: `Manual price ${formatMoney(newPrice, state.settings.currency, state.settings.numberFormat)} crossed your alert target.`,
        variant: 'warning',
      });
    } else {
      playUiSound('success', state.settings.soundEnabled);
      pushToast({
        title: `Updated ${symbol} price`,
        description: `Set to ${formatMoney(newPrice, state.settings.currency, state.settings.numberFormat)} (${source === 'manual' ? 'Manual' : source}).`,
        variant: 'success',
      });
    }

    return { ok: true };
  };

  const addCatalogStock = (item: {
    symbol: string;
    stockName: string;
    companyName: string;
    currentPrice: number;
    category: StockCategory;
    priceSource?: PriceSource;
  }): ActionResult => {
    const symbol = item.symbol.trim().toUpperCase();
    if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) {
      return { ok: false, error: 'Symbol must be 1–12 alphanumeric characters.' };
    }
    if (!item.stockName.trim() || !item.companyName.trim()) {
      return { ok: false, error: 'Stock name and company name are required.' };
    }
    if (!Number.isFinite(item.currentPrice) || item.currentPrice <= 0) {
      return { ok: false, error: 'Current price must be greater than zero.' };
    }

    const today = new Date().toISOString().slice(0, 10);
    const source = item.priceSource ?? 'manual';

    setState((prev) => ({
      ...prev,
      catalog: {
        ...prev.catalog,
        [symbol]: {
          symbol,
          stockName: item.stockName.trim(),
          companyName: item.companyName.trim(),
          currentPrice: item.currentPrice,
          previousClose: item.currentPrice,
          priceSource: source,
          category: item.category,
          lastUpdated: today,
          priceHistory: [
            {
              date: today,
              price: item.currentPrice,
              source,
              note: 'Added to catalog',
            },
          ],
        },
      },
    }));

    playUiSound('success', state.settings.soundEnabled);
    pushToast({
      title: `Added ${symbol} to Stock Explorer`,
      variant: 'success',
    });
    return { ok: true };
  };

  const isInWatchlist = (symbol: string) =>
    state.watchlist.some((w) => w.symbol === symbol.toUpperCase());

  const toggleWatchlist = (rawSymbol: string) => {
    const symbol = rawSymbol.toUpperCase();
    const exists = isInWatchlist(symbol);
    const cat = state.catalog[symbol];
    const today = new Date().toISOString().slice(0, 10);

    setState((prev) => ({
      ...prev,
      watchlist: exists
        ? prev.watchlist.filter((w) => w.symbol !== symbol)
        : [
            {
              symbol,
              addedAt: today,
              baselinePrice: cat?.currentPrice ?? 0,
              notes: '',
            },
            ...prev.watchlist,
          ],
    }));

    playUiSound(exists ? 'delete' : 'success', state.settings.soundEnabled);
    pushToast({
      title: exists ? `Removed ${symbol} from Watchlist` : `Added ${symbol} to Watchlist`,
      variant: exists ? 'info' : 'success',
    });
  };

  const updateWatchlistNote = (
    symbol: string,
    targetPrice?: number,
    notes?: string
  ) => {
    setState((prev) => ({
      ...prev,
      watchlist: prev.watchlist.map((w) =>
        w.symbol === symbol ? { ...w, targetPrice, notes } : w
      ),
    }));
    playUiSound('success', state.settings.soundEnabled);
  };

  const addPriceAlert = (
    rawSymbol: string,
    condition: 'above' | 'below',
    targetPrice: number
  ): ActionResult => {
    const symbol = rawSymbol.trim().toUpperCase();
    if (!symbol) return { ok: false, error: 'Select a stock symbol.' };
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      return { ok: false, error: 'Target price must be greater than zero.' };
    }
    const created: PriceAlert = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      symbol,
      condition,
      targetPrice,
      enabled: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, alerts: [created, ...prev.alerts] }));
    playUiSound('success', state.settings.soundEnabled);
    pushToast({
      title: `Price alert saved for ${symbol}`,
      description: `Triggers when price is ${condition} ${formatMoney(targetPrice, state.settings.currency, state.settings.numberFormat)}.`,
      variant: 'success',
    });
    return { ok: true };
  };

  const togglePriceAlert = (id: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled } : a
      ),
    }));
    playUiSound('click', state.settings.soundEnabled);
  };

  const deletePriceAlert = (id: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.filter((a) => a.id !== id),
    }));
    playUiSound('delete', state.settings.soundEnabled);
  };

  const updateSettings = (updates: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  };

  const switchCurrencyWithOptionalConvert = (
    newCurrency: UserSettings['currency'],
    convertAmounts: boolean
  ) => {
    const oldCurrency = state.settings.currency;
    if (oldCurrency === newCurrency) return;

    if (!convertAmounts) {
      updateSettings({
        currency: newCurrency,
        numberFormat:
          newCurrency === 'INR' && state.settings.numberFormat === 'indian'
            ? 'indian'
            : newCurrency !== 'INR' && state.settings.numberFormat === 'indian'
              ? 'international'
              : state.settings.numberFormat,
      });
      playUiSound('click', state.settings.soundEnabled);
      pushToast({
        title: `Currency switched to ${newCurrency}`,
        variant: 'info',
      });
      return;
    }

    const oldToInr = 1 / SAMPLE_FX_FROM_INR[oldCurrency];
    const inrToNew = SAMPLE_FX_FROM_INR[newCurrency];
    const ratio = oldToInr * inrToNew;
    const scale = (n: number) => Number((n * ratio).toFixed(2));

    setState((prev) => {
      const nextCatalog: Record<string, StockCatalogItem> = {};
      for (const [sym, item] of Object.entries(prev.catalog)) {
        nextCatalog[sym] = {
          ...item,
          currentPrice: scale(item.currentPrice),
          previousClose: scale(item.previousClose),
          priceHistory: item.priceHistory.map((pt) => ({
            ...pt,
            price: scale(pt.price),
          })),
        };
      }

      return {
        ...prev,
        portfolios: prev.portfolios.map((p) => ({
          ...p,
          goalAmount: scale(p.goalAmount),
        })),
        holdings: prev.holdings.map((h) => ({
          ...h,
          purchasePrice: scale(h.purchasePrice),
          currentPrice: scale(h.currentPrice),
          totalDividendsReceived: scale(h.totalDividendsReceived || 0),
        })),
        transactions: prev.transactions.map((tx) => ({
          ...tx,
          price: scale(tx.price),
          realizedPnL:
            tx.realizedPnL !== undefined ? scale(tx.realizedPnL) : undefined,
        })),
        catalog: nextCatalog,
        watchlist: prev.watchlist.map((w) => ({
          ...w,
          baselinePrice: scale(w.baselinePrice),
          targetPrice:
            w.targetPrice !== undefined ? scale(w.targetPrice) : undefined,
        })),
        alerts: prev.alerts.map((a) => ({
          ...a,
          targetPrice: scale(a.targetPrice),
        })),
        settings: {
          ...prev.settings,
          currency: newCurrency,
          numberFormat:
            newCurrency === 'INR' ? 'indian' : 'international',
        },
      };
    });

    playUiSound('success', state.settings.soundEnabled);
    pushToast({
      title: `Converted portfolio values to ${newCurrency}`,
      description: 'Applied sample reference FX conversion.',
      variant: 'success',
    });
  };

  const resetDemoData = () => {
    const fresh = storageService.resetDemoState();
    setState(fresh);
    playUiSound('success', fresh.settings.soundEnabled);
    pushToast({
      title: 'Demo portfolio data restored',
      description: 'Sample holdings, transactions, and INR defaults are active.',
      variant: 'info',
    });
  };

  const importBackupState = (nextState: StockverseState) => {
    setState(nextState);
    playUiSound('success', nextState.settings.soundEnabled);
    pushToast({
      title: 'Backup restored',
      description: 'Your portfolio state has been loaded.',
      variant: 'success',
    });
  };

  return (
    <StockverseContext.Provider
      value={{
        state,
        activePage,
        setActivePage,
        activePortfolio,
        activeHoldings,
        activeTransactions,
        evaluatedAlerts,
        triggeredAlerts,
        toasts,
        dismissToast,
        pushToast,
        isPageTransitioning,
        setActivePortfolio,
        createPortfolio,
        updatePortfolio,
        deletePortfolio,
        addHolding,
        updateHolding,
        deleteHolding,
        recordTransaction,
        deleteTransaction,
        updateStockPrice,
        addCatalogStock,
        isInWatchlist,
        toggleWatchlist,
        updateWatchlistNote,
        addPriceAlert,
        togglePriceAlert,
        deletePriceAlert,
        updateSettings,
        switchCurrencyWithOptionalConvert,
        resetDemoData,
        importBackupState,
      }}
    >
      {children}
    </StockverseContext.Provider>
  );
}

export function useStockverse(): StockverseContextValue {
  const ctx = useContext(StockverseContext);
  if (!ctx) {
    throw new Error('useStockverse must be used inside StockverseProvider');
  }
  return ctx;
}
