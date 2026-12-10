import {
  ChartTimeframe,
  Holding,
  PriceAlert,
  StockCatalogItem,
  StockCategory,
  Transaction,
} from '../types/stockverse';

export interface HoldingMetrics extends Holding {
  investedAmount: number;
  currentValue: number;
  unrealizedPnL: number;
  returnPct: number;
  allocationPct: number;
  totalWithDividends: number;
}

export interface PortfolioSummaryMetrics {
  totalInvestment: number;
  currentValue: number;
  unrealizedPnL: number;
  realizedPnL: number;
  totalPnL: number;
  totalDividends: number;
  returnPct: number;
  totalStocks: number;
  totalQuantity: number;
  transactionCount: number;
  bestStock: HoldingMetrics | null;
  worstStock: HoldingMetrics | null;
}

export interface CategoryDistributionItem {
  category: StockCategory;
  invested: number;
  currentValue: number;
  allocationPct: number;
  pnl: number;
  count: number;
}

export interface MonthlySummaryItem {
  monthKey: string; // YYYY-MM
  label: string;
  buyCount: number;
  sellCount: number;
  buyAmount: number;
  sellAmount: number;
  netCashflow: number;
  realizedPnL: number;
}

export interface TransactionStats {
  totalCount: number;
  buyCount: number;
  sellCount: number;
  totalBoughtAmount: number;
  totalSoldAmount: number;
  avgTransactionAmount: number;
  realizedPnL: number;
  profitableSales: number;
  lossSales: number;
}

export interface EvaluatedAlert {
  alert: PriceAlert;
  currentPrice: number | null;
  stockName: string;
  isTriggered: boolean;
  priceSource: 'sample' | 'manual' | 'api' | null;
}

export interface TimeframeSeriesResult {
  labels: string[];
  investedSeries: number[];
  valueSeries: number[];
  hasRecordedHistory: boolean;
  isIllustrativeSample: boolean;
}

export function calcTotalInvestment(holdings: Holding[]): number {
  return holdings.reduce((sum, h) => {
    const qty = Number.isFinite(h.quantity) && h.quantity > 0 ? h.quantity : 0;
    const price =
      Number.isFinite(h.purchasePrice) && h.purchasePrice >= 0 ? h.purchasePrice : 0;
    return sum + qty * price;
  }, 0);
}

export function calcCurrentValue(holdings: Holding[]): number {
  return holdings.reduce((sum, h) => {
    const qty = Number.isFinite(h.quantity) && h.quantity > 0 ? h.quantity : 0;
    const price =
      Number.isFinite(h.currentPrice) && h.currentPrice >= 0 ? h.currentPrice : 0;
    return sum + qty * price;
  }, 0);
}

export function calcReturnPercentage(pnl: number, investment: number): number {
  if (!Number.isFinite(investment) || investment <= 0) return 0;
  if (!Number.isFinite(pnl)) return 0;
  return (pnl / investment) * 100;
}

export function calcRealizedPnL(transactions: Transaction[]): number {
  return transactions.reduce((sum, tx) => {
    if (tx.type === 'SELL' && Number.isFinite(tx.realizedPnL)) {
      return sum + (tx.realizedPnL ?? 0);
    }
    return sum;
  }, 0);
}

export function enrichHoldings(holdings: Holding[]): HoldingMetrics[] {
  const totalCurrentValue = calcCurrentValue(holdings);

  return holdings.map((h) => {
    const investedAmount = h.quantity * h.purchasePrice;
    const currentValue = h.quantity * h.currentPrice;
    const unrealizedPnL = currentValue - investedAmount;
    const returnPct = calcReturnPercentage(unrealizedPnL, investedAmount);
    const allocationPct =
      totalCurrentValue > 0 ? (currentValue / totalCurrentValue) * 100 : 0;
    const totalWithDividends = currentValue + (h.totalDividendsReceived || 0);

    return {
      ...h,
      investedAmount,
      currentValue,
      unrealizedPnL,
      returnPct,
      allocationPct,
      totalWithDividends,
    };
  });
}

export function summarizePortfolio(
  holdings: Holding[],
  transactions: Transaction[]
): PortfolioSummaryMetrics {
  const enriched = enrichHoldings(holdings);
  const totalInvestment = calcTotalInvestment(holdings);
  const currentValue = calcCurrentValue(holdings);
  const unrealizedPnL = currentValue - totalInvestment;
  const realizedPnL = calcRealizedPnL(transactions);
  const totalPnL = unrealizedPnL + realizedPnL;
  const totalDividends = holdings.reduce(
    (sum, h) => sum + (Number.isFinite(h.totalDividendsReceived) ? h.totalDividendsReceived : 0),
    0
  );
  const returnPct = calcReturnPercentage(unrealizedPnL, totalInvestment);
  const totalQuantity = holdings.reduce((sum, h) => sum + h.quantity, 0);

  let bestStock: HoldingMetrics | null = null;
  let worstStock: HoldingMetrics | null = null;

  for (const item of enriched) {
    if (!bestStock || item.returnPct > bestStock.returnPct) {
      bestStock = item;
    }
    if (!worstStock || item.returnPct < worstStock.returnPct) {
      worstStock = item;
    }
  }

  return {
    totalInvestment,
    currentValue,
    unrealizedPnL,
    realizedPnL,
    totalPnL,
    totalDividends,
    returnPct,
    totalStocks: holdings.length,
    totalQuantity,
    transactionCount: transactions.length,
    bestStock,
    worstStock,
  };
}

export function calcCategoryDistribution(
  holdings: Holding[]
): CategoryDistributionItem[] {
  const totalValue = calcCurrentValue(holdings);
  const map = new Map<StockCategory, CategoryDistributionItem>();

  for (const h of holdings) {
    const invested = h.quantity * h.purchasePrice;
    const value = h.quantity * h.currentPrice;
    const existing = map.get(h.category);
    if (existing) {
      existing.invested += invested;
      existing.currentValue += value;
      existing.pnl += value - invested;
      existing.count += 1;
    } else {
      map.set(h.category, {
        category: h.category,
        invested,
        currentValue: value,
        allocationPct: 0,
        pnl: value - invested,
        count: 1,
      });
    }
  }

  return Array.from(map.values())
    .map((item) => ({
      ...item,
      allocationPct: totalValue > 0 ? (item.currentValue / totalValue) * 100 : 0,
    }))
    .sort((a, b) => b.currentValue - a.currentValue);
}

export function calcMonthlyInvestmentSummary(
  transactions: Transaction[]
): MonthlySummaryItem[] {
  const map = new Map<string, MonthlySummaryItem>();

  for (const tx of transactions) {
    const monthKey = tx.date.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;

    const existing = map.get(monthKey) ?? {
      monthKey,
      label: new Date(`${monthKey}-01T00:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      }),
      buyCount: 0,
      sellCount: 0,
      buyAmount: 0,
      sellAmount: 0,
      netCashflow: 0,
      realizedPnL: 0,
    };

    const amount = tx.quantity * tx.price;
    if (tx.type === 'BUY') {
      existing.buyCount += 1;
      existing.buyAmount += amount;
      existing.netCashflow += amount;
    } else {
      existing.sellCount += 1;
      existing.sellAmount += amount;
      existing.netCashflow -= amount;
      existing.realizedPnL += tx.realizedPnL ?? 0;
    }

    map.set(monthKey, existing);
  }

  return Array.from(map.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );
}

export function calcTransactionStats(transactions: Transaction[]): TransactionStats {
  let buyCount = 0;
  let sellCount = 0;
  let totalBoughtAmount = 0;
  let totalSoldAmount = 0;
  let realizedPnL = 0;
  let profitableSales = 0;
  let lossSales = 0;

  for (const tx of transactions) {
    const amount = tx.quantity * tx.price;
    if (tx.type === 'BUY') {
      buyCount += 1;
      totalBoughtAmount += amount;
    } else {
      sellCount += 1;
      totalSoldAmount += amount;
      const pnl = tx.realizedPnL ?? 0;
      realizedPnL += pnl;
      if (pnl > 0) profitableSales += 1;
      else if (pnl < 0) lossSales += 1;
    }
  }

  const totalCount = transactions.length;
  const avgTransactionAmount =
    totalCount > 0 ? (totalBoughtAmount + totalSoldAmount) / totalCount : 0;

  return {
    totalCount,
    buyCount,
    sellCount,
    totalBoughtAmount,
    totalSoldAmount,
    avgTransactionAmount,
    realizedPnL,
    profitableSales,
    lossSales,
  };
}

function getTimeframeCutoff(timeframe: ChartTimeframe): string | null {
  if (timeframe === 'ALL') return null;
  const now = new Date();
  const daysMap: Record<Exclude<ChartTimeframe, 'ALL'>, number> = {
    '1D': 1,
    '1W': 7,
    '1M': 30,
    '3M': 90,
    '6M': 180,
    '1Y': 365,
  };
  now.setDate(now.getDate() - daysMap[timeframe]);
  return now.toISOString().slice(0, 10);
}

/**
 * Reconstructs historical portfolio value & cost basis strictly from recorded
 * transactions and recorded priceHistory points (no fabricated live quotes).
 */
export function buildTimeframeSeries(
  holdings: Holding[],
  transactions: Transaction[],
  catalog: Record<string, StockCatalogItem>,
  timeframe: ChartTimeframe,
  isDemoMode: boolean
): TimeframeSeriesResult {
  const cutoff = getTimeframeCutoff(timeframe);
  const dateSet = new Set<string>();

  for (const tx of transactions) {
    if (tx.date) dateSet.add(tx.date);
  }
  for (const h of holdings) {
    if (h.purchaseDate) dateSet.add(h.purchaseDate);
    const cat = catalog[h.symbol];
    if (cat) {
      for (const pt of cat.priceHistory) {
        if (pt.date) dateSet.add(pt.date);
      }
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  if (holdings.length > 0 || transactions.length > 0) {
    dateSet.add(today);
  }

  const allDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
  const filteredDates = cutoff
    ? allDates.filter((d) => d >= cutoff)
    : allDates;

  // Ensure at least 2 dates if there is recorded data inside or before cutoff
  const activeDates =
    filteredDates.length >= 2
      ? filteredDates
      : allDates.slice(-Math.min(allDates.length, 4));

  if (activeDates.length === 0) {
    return {
      labels: [],
      investedSeries: [],
      valueSeries: [],
      hasRecordedHistory: false,
      isIllustrativeSample: isDemoMode,
    };
  }

  const sortedTxs = [...transactions].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Build price lookup helper per symbol at or before a given date
  const getPriceAtDate = (symbol: string, date: string, fallback: number): number => {
    const cat = catalog[symbol];
    if (!cat || cat.priceHistory.length === 0) return fallback;
    const sorted = [...cat.priceHistory].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    let chosen = sorted[0].price;
    for (const pt of sorted) {
      if (pt.date <= date) {
        chosen = pt.price;
      }
    }
    if (date === today) {
      return cat.currentPrice;
    }
    return chosen;
  };

  const labels: string[] = [];
  const investedSeries: number[] = [];
  const valueSeries: number[] = [];

  for (const d of activeDates) {
    let investedAtDate = 0;
    let valueAtDate = 0;

    if (sortedTxs.length > 0) {
      const posMap = new Map<string, { qty: number; avgCost: number }>();
      for (const tx of sortedTxs) {
        if (tx.date > d) break;
        const curr = posMap.get(tx.symbol) ?? { qty: 0, avgCost: 0 };
        if (tx.type === 'BUY') {
          const newQty = curr.qty + tx.quantity;
          const totalCost = curr.qty * curr.avgCost + tx.quantity * tx.price;
          posMap.set(tx.symbol, {
            qty: newQty,
            avgCost: newQty > 0 ? totalCost / newQty : 0,
          });
        } else {
          const newQty = Math.max(0, curr.qty - tx.quantity);
          posMap.set(tx.symbol, {
            qty: newQty,
            avgCost: newQty > 0 ? curr.avgCost : 0,
          });
        }
      }

      // Include manual holdings without transactions if purchaseDate <= d
      for (const h of holdings) {
        if (!posMap.has(h.symbol) && h.purchaseDate <= d) {
          posMap.set(h.symbol, { qty: h.quantity, avgCost: h.purchasePrice });
        }
      }

      for (const [sym, pos] of posMap.entries()) {
        if (pos.qty <= 0) continue;
        const holding = holdings.find((h) => h.symbol === sym);
        const latestPrice = holding?.currentPrice ?? catalog[sym]?.currentPrice ?? pos.avgCost;
        const px = getPriceAtDate(sym, d, latestPrice);
        investedAtDate += pos.qty * pos.avgCost;
        valueAtDate += pos.qty * px;
      }
    } else {
      for (const h of holdings) {
        if (h.purchaseDate <= d) {
          investedAtDate += h.quantity * h.purchasePrice;
          valueAtDate += h.quantity * getPriceAtDate(h.symbol, d, h.currentPrice);
        }
      }
    }

    const formattedLabel = new Date(`${d}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    labels.push(formattedLabel);
    investedSeries.push(Number(investedAtDate.toFixed(2)));
    valueSeries.push(Number(valueAtDate.toFixed(2)));
  }

  // Snap final point to exact live portfolio totals for mathematical consistency
  if (labels.length > 0 && holdings.length > 0) {
    investedSeries[investedSeries.length - 1] = Number(
      calcTotalInvestment(holdings).toFixed(2)
    );
    valueSeries[valueSeries.length - 1] = Number(
      calcCurrentValue(holdings).toFixed(2)
    );
  }

  const hasManualUpdates = Object.values(catalog).some(
    (c) => c.priceSource === 'manual'
  );

  return {
    labels,
    investedSeries,
    valueSeries,
    hasRecordedHistory: labels.length > 0,
    isIllustrativeSample: isDemoMode && !hasManualUpdates,
  };
}

export function evaluatePriceAlerts(
  alerts: PriceAlert[],
  catalog: Record<string, StockCatalogItem>
): EvaluatedAlert[] {
  return alerts.map((alert) => {
    const item = catalog[alert.symbol];
    if (!item) {
      return {
        alert,
        currentPrice: null,
        stockName: alert.symbol,
        isTriggered: false,
        priceSource: null,
      };
    }

    const isTriggered =
      alert.enabled &&
      (alert.condition === 'above'
        ? item.currentPrice >= alert.targetPrice
        : item.currentPrice <= alert.targetPrice);

    return {
      alert,
      currentPrice: item.currentPrice,
      stockName: item.stockName,
      isTriggered,
      priceSource: item.priceSource,
    };
  });
}

export function buildNeutralAllocationInsights(holdings: Holding[]): string[] {
  if (holdings.length === 0) {
    return [
      'No active holdings recorded in this portfolio yet. Add positions or record a purchase transaction to generate an allocation breakdown.',
    ];
  }

  const enriched = enrichHoldings(holdings).sort(
    (a, b) => b.allocationPct - a.allocationPct
  );
  const categories = calcCategoryDistribution(holdings);
  const insights: string[] = [];

  const topHolding = enriched[0];
  if (topHolding) {
    insights.push(
      `Largest single holding concentration: ${topHolding.symbol} (${topHolding.stockName}) accounts for ${topHolding.allocationPct.toFixed(1)}% of total portfolio value.`
    );
  }

  if (categories.length > 0) {
    const topCategory = categories[0];
    insights.push(
      `Primary sector weight: ${topCategory.category} represents ${topCategory.allocationPct.toFixed(1)}% across ${topCategory.count} ${topCategory.count === 1 ? 'position' : 'positions'}.`
    );
  }

  if (holdings.length < 3) {
    insights.push(
      `Position count note: This portfolio currently tracks ${holdings.length} ${holdings.length === 1 ? 'stock' : 'stocks'} across ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}.`
    );
  } else {
    insights.push(
      `Spread summary: Holdings span ${holdings.length} stocks across ${categories.length} distinct categories.`
    );
  }

  return insights;
}
