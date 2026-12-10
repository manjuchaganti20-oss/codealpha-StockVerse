import { CurrencyCode, NumberFormatStyle, PriceSource } from '../types/stockverse';

const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
};

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_SYMBOL[currency];
}

export function formatMoney(
  value: number,
  currency: CurrencyCode,
  numberFormat: NumberFormatStyle = 'indian',
  options?: { signed?: boolean; decimals?: number }
): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  const absVal = Math.abs(safeVal);
  const symbol = CURRENCY_SYMBOL[currency];
  const decimals = options?.decimals ?? 2;

  let formattedCore: string;

  if (numberFormat === 'compact') {
    if (currency === 'INR') {
      if (absVal >= 1e7) {
        formattedCore = `${(absVal / 1e7).toFixed(2)}Cr`;
      } else if (absVal >= 1e5) {
        formattedCore = `${(absVal / 1e5).toFixed(2)}L`;
      } else if (absVal >= 1e3) {
        formattedCore = `${(absVal / 1e3).toFixed(1)}K`;
      } else {
        formattedCore = absVal.toLocaleString('en-IN', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        });
      }
    } else if (absVal >= 1e6) {
      formattedCore = `${(absVal / 1e6).toFixed(2)}M`;
    } else if (absVal >= 1e3) {
      formattedCore = `${(absVal / 1e3).toFixed(1)}K`;
    } else {
      formattedCore = absVal.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    }
  } else {
    const locale = numberFormat === 'indian' ? 'en-IN' : 'en-US';
    formattedCore = absVal.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  const sign =
    safeVal < 0 ? '-' : options?.signed && safeVal > 0 ? '+' : '';
  return `${sign}${symbol}${formattedCore}`;
}

export function formatQuantity(value: number): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return Number.isInteger(safeVal)
    ? safeVal.toLocaleString('en-US')
    : safeVal.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 4,
      });
}

export function formatPercent(value: number, signed = true): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  const prefix = signed && safeVal > 0 ? '+' : '';
  return `${prefix}${safeVal.toFixed(2)}%`;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatPriceSourceLabel(source: PriceSource): string {
  if (source === 'manual') return 'Manual Price';
  if (source === 'api') return 'External API';
  return 'Sample Price';
}

export function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? '' : String(value);
  const sanitized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}
