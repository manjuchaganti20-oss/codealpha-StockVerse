import { createDemoState, DEFAULT_SETTINGS } from '../data/defaultCatalog';
import { CurrencyCode, StockverseState } from '../types/stockverse';

const STORAGE_KEYS = {
  portfolios: 'stockverse_v1_portfolios',
  holdings: 'stockverse_v1_holdings',
  transactions: 'stockverse_v1_transactions',
  catalog: 'stockverse_v1_catalog',
  watchlist: 'stockverse_v1_watchlist',
  alerts: 'stockverse_v1_alerts',
  settings: 'stockverse_v1_settings',
} as const;

export const SAMPLE_FX_FROM_INR: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 1 / 84.5,
  EUR: 1 / 91.5,
};

function safeReadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export const storageService = {
  loadState(): StockverseState {
    const demo = createDemoState();

    const portfolios = safeReadJson<StockverseState['portfolios']>(
      STORAGE_KEYS.portfolios
    );
    const holdings = safeReadJson<StockverseState['holdings']>(
      STORAGE_KEYS.holdings
    );
    const transactions = safeReadJson<StockverseState['transactions']>(
      STORAGE_KEYS.transactions
    );
    const catalog = safeReadJson<StockverseState['catalog']>(
      STORAGE_KEYS.catalog
    );
    const watchlist = safeReadJson<StockverseState['watchlist']>(
      STORAGE_KEYS.watchlist
    );
    const alerts = safeReadJson<StockverseState['alerts']>(STORAGE_KEYS.alerts);
    const settings = safeReadJson<StockverseState['settings']>(
      STORAGE_KEYS.settings
    );

    const hasExistingData = Boolean(portfolios && portfolios.length > 0);
    if (!hasExistingData) {
      this.saveState(demo);
      return demo;
    }

    const mergedSettings = { ...DEFAULT_SETTINGS, ...(settings ?? {}) };
    const LIGHT_MIGRATION_KEY = 'stockverse_v1_light_theme_default_applied';
    try {
      if (!localStorage.getItem(LIGHT_MIGRATION_KEY)) {
        mergedSettings.theme = 'light';
        localStorage.setItem(LIGHT_MIGRATION_KEY, '1');
        safeWriteJson(STORAGE_KEYS.settings, mergedSettings);
      }
    } catch {
      // Ignore storage access issues
    }
    const validPortfolio = portfolios!.some(
      (p) => p.id === mergedSettings.activePortfolioId
    );
    if (!validPortfolio && portfolios!.length > 0) {
      mergedSettings.activePortfolioId = portfolios![0].id;
    }

    return {
      portfolios: portfolios!,
      holdings: Array.isArray(holdings) ? holdings : demo.holdings,
      transactions: Array.isArray(transactions) ? transactions : demo.transactions,
      catalog:
        catalog && typeof catalog === 'object' && Object.keys(catalog).length > 0
          ? catalog
          : demo.catalog,
      watchlist: Array.isArray(watchlist) ? watchlist : demo.watchlist,
      alerts: Array.isArray(alerts) ? alerts : demo.alerts,
      settings: mergedSettings,
    };
  },

  saveState(state: StockverseState): void {
    safeWriteJson(STORAGE_KEYS.portfolios, state.portfolios);
    safeWriteJson(STORAGE_KEYS.holdings, state.holdings);
    safeWriteJson(STORAGE_KEYS.transactions, state.transactions);
    safeWriteJson(STORAGE_KEYS.catalog, state.catalog);
    safeWriteJson(STORAGE_KEYS.watchlist, state.watchlist);
    safeWriteJson(STORAGE_KEYS.alerts, state.alerts);
    safeWriteJson(STORAGE_KEYS.settings, state.settings);
  },

  resetDemoState(): StockverseState {
    const fresh = createDemoState();
    this.saveState(fresh);
    return fresh;
  },

  exportBackupJson(state: StockverseState): void {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stockverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
