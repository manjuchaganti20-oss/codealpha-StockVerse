export type NavPage =
  | 'dashboard'
  | 'portfolio'
  | 'explorer'
  | 'watchlist'
  | 'transactions'
  | 'analytics'
  | 'reports'
  | 'settings'
  | 'about';

export type CurrencyCode = 'INR' | 'USD' | 'EUR';

export type NumberFormatStyle = 'indian' | 'international' | 'compact';

export type PriceSource = 'sample' | 'manual' | 'api';

export type ChartTimeframe = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | 'ALL';

export type StockCategory =
  | 'Technology'
  | 'Semiconductors'
  | 'Automotive'
  | 'E-Commerce'
  | 'Finance'
  | 'Healthcare'
  | 'Energy'
  | 'Consumer'
  | 'ETF'
  | 'Other';

export const STOCK_CATEGORIES: StockCategory[] = [
  'Technology',
  'Semiconductors',
  'Automotive',
  'E-Commerce',
  'Finance',
  'Healthcare',
  'Energy',
  'Consumer',
  'ETF',
  'Other',
];

export const CHART_TIMEFRAMES: ChartTimeframe[] = [
  '1D',
  '1W',
  '1M',
  '3M',
  '6M',
  '1Y',
  'ALL',
];

export interface PriceHistoryPoint {
  date: string; // YYYY-MM-DD or ISO string
  price: number;
  source: PriceSource;
  note?: string;
}

export interface StockCatalogItem {
  symbol: string;
  stockName: string;
  companyName: string;
  currentPrice: number;
  previousClose: number;
  priceSource: PriceSource;
  category: StockCategory;
  lastUpdated: string;
  priceHistory: PriceHistoryPoint[];
}

export interface Holding {
  id: string;
  portfolioId: string;
  symbol: string;
  stockName: string;
  companyName: string;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate: string; // YYYY-MM-DD
  category: StockCategory;
  priceSource: PriceSource;
  totalDividendsReceived: number;
  notes?: string;
}

export type TransactionType = 'BUY' | 'SELL';

export interface Transaction {
  id: string;
  portfolioId: string;
  type: TransactionType;
  symbol: string;
  stockName: string;
  quantity: number;
  price: number;
  date: string; // YYYY-MM-DD
  notes: string;
  realizedPnL?: number;
  createdAt: string;
}

export interface Portfolio {
  id: string;
  name: string;
  description: string;
  goalAmount: number;
  createdAt: string;
}

export interface WatchlistItem {
  symbol: string;
  addedAt: string;
  baselinePrice: number;
  targetPrice?: number;
  notes?: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'above' | 'below';
  targetPrice: number;
  enabled: boolean;
  createdAt: string;
}

export interface UserSettings {
  theme: 'dark' | 'light';
  currency: CurrencyCode;
  numberFormat: NumberFormatStyle;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  defaultTimeframe: ChartTimeframe;
  demoMode: boolean;
  onboardingCompleted: boolean;
  activePortfolioId: string;
}

export interface StockverseState {
  portfolios: Portfolio[];
  holdings: Holding[];
  transactions: Transaction[];
  catalog: Record<string, StockCatalogItem>;
  watchlist: WatchlistItem[];
  alerts: PriceAlert[];
  settings: UserSettings;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
