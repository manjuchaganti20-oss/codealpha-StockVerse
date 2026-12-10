import { PortfolioHolding, StockDefinition } from '../data/stockDictionary';

export type AlertScope = 'portfolio' | 'stock_price' | 'stock_value';
export type AlertCondition = 'above' | 'below';

export interface PortfolioAlert {
  id: string;
  scope: AlertScope;
  symbol?: string;
  condition: AlertCondition;
  targetValue: number;
  enabled: boolean;
  createdAt: string;
}

export interface EvaluatedAlert {
  alert: PortfolioAlert;
  currentValue: number | null;
  isBreached: boolean;
  deltaFromTarget: number | null;
  label: string;
  shortRule: string;
}

export function evaluateAlert(
  alert: PortfolioAlert,
  totalValue: number,
  holdings: PortfolioHolding[],
  dictionary: Record<string, StockDefinition>
): EvaluatedAlert {
  const symbol = alert.symbol?.toUpperCase() ?? '';
  let currentValue: number | null = null;
  let label = 'Portfolio Total Value';

  if (alert.scope === 'portfolio') {
    currentValue = totalValue;
    label = 'Portfolio Total Value';
  } else if (alert.scope === 'stock_price') {
    const dictPrice = dictionary[symbol]?.price;
    const holdingPrice = holdings.find((h) => h.symbol === symbol)?.unitPrice;
    currentValue = dictPrice ?? holdingPrice ?? null;
    label = `${symbol} Unit Price`;
  } else {
    const holding = holdings.find((h) => h.symbol === symbol);
    currentValue = holding ? holding.quantity * holding.unitPrice : 0;
    label = `${symbol} Holding Value`;
  }

  const comparatorSymbol = alert.condition === 'above' ? '≥' : '≤';
  const shortRule = `${comparatorSymbol} $${alert.targetValue.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  if (!alert.enabled || currentValue === null) {
    return {
      alert,
      currentValue,
      isBreached: false,
      deltaFromTarget: currentValue !== null ? currentValue - alert.targetValue : null,
      label,
      shortRule,
    };
  }

  const isBreached =
    alert.condition === 'above'
      ? currentValue >= alert.targetValue
      : currentValue <= alert.targetValue;

  return {
    alert,
    currentValue,
    isBreached,
    deltaFromTarget: currentValue - alert.targetValue,
    label,
    shortRule,
  };
}
