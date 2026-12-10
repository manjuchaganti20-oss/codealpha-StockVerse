import { PortfolioHolding } from '../data/stockDictionary';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatQuantity(value: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 4,
  }).format(value);
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateCsvContent(
  holdings: PortfolioHolding[],
  totalValue: number,
  totalShares: number
): string {
  const header = [
    'Symbol',
    'Company',
    'Quantity',
    'Unit Price (USD)',
    'Investment Value (USD)',
    'Dividends Received (USD)',
    'Dividend Yield (%)',
    'Total Return (USD)',
  ];
  let totalDividends = 0;

  const rows = holdings.map((item) => {
    const positionValue = item.quantity * item.unitPrice;
    const dividends = item.totalDividendsReceived ?? 0;
    const yieldPct = positionValue > 0 ? (dividends / positionValue) * 100 : 0;
    const totalReturn = positionValue + dividends;
    totalDividends += dividends;

    return [
      escapeCsvCell(item.symbol),
      escapeCsvCell(item.name),
      item.quantity.toString(),
      item.unitPrice.toFixed(2),
      positionValue.toFixed(2),
      dividends.toFixed(2),
      yieldPct.toFixed(2),
      totalReturn.toFixed(2),
    ];
  });

  const overallYieldPct = totalValue > 0 ? (totalDividends / totalValue) * 100 : 0;
  const totalReturnValue = totalValue + totalDividends;

  const summaryRow = [
    'TOTAL',
    `${holdings.length} positions`,
    totalShares.toString(),
    '',
    totalValue.toFixed(2),
    totalDividends.toFixed(2),
    overallYieldPct.toFixed(2),
    totalReturnValue.toFixed(2),
  ];

  return [header, ...rows, summaryRow].map((row) => row.join(',')).join('\n');
}

export function generateTxtContent(
  holdings: PortfolioHolding[],
  totalValue: number,
  totalShares: number
): string {
  const timestamp = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const divider = '------------------------------------------------------------------------';
  const lines: string[] = [
    'STOCK PORTFOLIO SUMMARY',
    `Generated: ${timestamp}`,
    divider,
  ];

  let totalDividends = 0;

  if (holdings.length === 0) {
    lines.push('No stock holdings recorded.');
  } else {
    for (const item of holdings) {
      const subtotal = item.quantity * item.unitPrice;
      const dividends = item.totalDividendsReceived ?? 0;
      const yieldPct = subtotal > 0 ? (dividends / subtotal) * 100 : 0;
      const totalReturn = subtotal + dividends;
      totalDividends += dividends;

      const symbolCol = item.symbol.padEnd(7, ' ');
      const qtyCol = `${formatQuantity(item.quantity)} sh`.padStart(9, ' ');
      const priceCol = formatCurrency(item.unitPrice).padStart(10, ' ');
      const totalCol = formatCurrency(subtotal).padStart(12, ' ');
      const divCol = `+${formatCurrency(dividends)} div (${yieldPct.toFixed(2)}%)`;
      const returnCol = `Return: ${formatCurrency(totalReturn)}`;
      lines.push(
        `${symbolCol} | ${qtyCol} @ ${priceCol} = ${totalCol} | ${divCol} | ${returnCol}`
      );
    }
  }

  const overallYieldPct = totalValue > 0 ? (totalDividends / totalValue) * 100 : 0;
  const totalReturnValue = totalValue + totalDividends;

  lines.push(divider);
  lines.push(`Positions:                ${holdings.length}`);
  lines.push(`Total Shares:             ${formatQuantity(totalShares)}`);
  lines.push(`Total Investment Value:   ${formatCurrency(totalValue)}`);
  lines.push(
    `Total Dividends Received: ${formatCurrency(totalDividends)} (${overallYieldPct.toFixed(2)}% yield)`
  );
  lines.push(`Total Return (incl. Div): ${formatCurrency(totalReturnValue)}`);

  return lines.join('\n');
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildExportFilename(extension: 'csv' | 'txt'): string {
  const today = new Date().toISOString().slice(0, 10);
  return `stock_portfolio_${today}.${extension}`;
}
