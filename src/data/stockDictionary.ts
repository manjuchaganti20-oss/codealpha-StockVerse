export interface StockDefinition {
  symbol: string;
  name: string;
  price: number;
  isCustom?: boolean;
}

export interface PortfolioHolding {
  symbol: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalDividendsReceived: number;
}

/**
 * Hardcoded reference dictionary of stock prices ($ USD per share).
 * Matches the core specification (e.g., {"AAPL": 180, "TSLA": 250}).
 */
export const HARDCODED_STOCK_PRICES: Record<string, number> = {
  AAPL: 180,
  TSLA: 250,
  MSFT: 420,
  GOOGL: 175,
  AMZN: 195,
  NVDA: 135,
  META: 510,
  NFLX: 680,
  AMD: 155,
  INTC: 25,
};

export const STOCK_COMPANY_NAMES: Record<string, string> = {
  AAPL: 'Apple Inc.',
  TSLA: 'Tesla, Inc.',
  MSFT: 'Microsoft Corp.',
  GOOGL: 'Alphabet Inc.',
  AMZN: 'Amazon.com, Inc.',
  NVDA: 'NVIDIA Corp.',
  META: 'Meta Platforms, Inc.',
  NFLX: 'Netflix, Inc.',
  AMD: 'Advanced Micro Devices',
  INTC: 'Intel Corp.',
};

export function createInitialDictionary(): Record<string, StockDefinition> {
  const entries: Record<string, StockDefinition> = {};
  for (const [symbol, price] of Object.entries(HARDCODED_STOCK_PRICES)) {
    entries[symbol] = {
      symbol,
      name: STOCK_COMPANY_NAMES[symbol] ?? symbol,
      price,
      isCustom: false,
    };
  }
  return entries;
}
