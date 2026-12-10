import { jsPDF } from 'jspdf';
import {
  CurrencyCode,
  NumberFormatStyle,
  Portfolio,
  Transaction,
} from '../types/stockverse';
import {
  calcCategoryDistribution,
  enrichHoldings,
  summarizePortfolio,
} from './calculations';
import {
  escapeCsvCell,
  formatDateShort,
  formatMoney,
  formatPercent,
  formatQuantity,
} from './formatting';
import { Holding } from '../types/stockverse';

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPortfolioHoldingsCsv(
  portfolio: Portfolio,
  holdings: Holding[],
  currency: CurrencyCode,
  numberFormat: NumberFormatStyle
): void {
  const enriched = enrichHoldings(holdings);
  const headers = [
    'Portfolio',
    'Symbol',
    'Stock Name',
    'Company',
    'Category',
    'Quantity',
    'Purchase Price',
    'Current Price',
    'Price Source',
    'Invested Amount',
    'Current Value',
    'Unrealized P&L',
    'Return %',
    'Allocation %',
    'Purchase Date',
    'Dividends Received',
  ];

  const rows = enriched.map((h) => [
    portfolio.name,
    h.symbol,
    h.stockName,
    h.companyName,
    h.category,
    h.quantity,
    formatMoney(h.purchasePrice, currency, numberFormat),
    formatMoney(h.currentPrice, currency, numberFormat),
    h.priceSource.toUpperCase(),
    h.investedAmount.toFixed(2),
    h.currentValue.toFixed(2),
    h.unrealizedPnL.toFixed(2),
    h.returnPct.toFixed(2),
    h.allocationPct.toFixed(2),
    h.purchaseDate,
    (h.totalDividendsReceived || 0).toFixed(2),
  ]);

  const slug = portfolio.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`stockverse-${slug}-${dateStamp}.csv`, headers, rows);
}

export function exportTransactionsCsv(
  portfolio: Portfolio,
  transactions: Transaction[]
): void {
  const headers = [
    'Portfolio',
    'Date',
    'Type',
    'Symbol',
    'Stock Name',
    'Quantity',
    'Transaction Price',
    'Total Amount',
    'Realized P&L',
    'Notes',
  ];

  const rows = transactions.map((tx) => [
    portfolio.name,
    tx.date,
    tx.type,
    tx.symbol,
    tx.stockName,
    tx.quantity,
    tx.price.toFixed(2),
    (tx.quantity * tx.price).toFixed(2),
    tx.realizedPnL !== undefined ? tx.realizedPnL.toFixed(2) : '',
    tx.notes,
  ]);

  const slug = portfolio.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`stockverse-transactions-${slug}-${dateStamp}.csv`, headers, rows);
}

export function downloadPortfolioPdfReport({
  reportTitle,
  portfolio,
  holdings,
  transactions,
  currency,
  numberFormat,
  dateFrom,
  dateTo,
}: {
  reportTitle: string;
  portfolio: Portfolio;
  holdings: Holding[];
  transactions: Transaction[];
  currency: CurrencyCode;
  numberFormat: NumberFormatStyle;
  dateFrom?: string;
  dateTo?: string;
}): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  const addLineIfNearBottom = (needed = 24) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(`StockVerse — ${reportTitle}`, 40, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const rangeLabel =
    dateFrom || dateTo
      ? `Date Filter: ${dateFrom || 'Start'} to ${dateTo || 'Today'}`
      : 'Date Filter: All Recorded Dates';
  doc.text(
    `Portfolio: ${portfolio.name}   |   Currency: ${currency}   |   ${rangeLabel}   |   Generated: ${formatDateShort(new Date().toISOString().slice(0, 10))}`,
    40,
    y
  );
  y += 14;

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Educational Portfolio Tracker Notice: Prices are sample or manually entered values. Not financial advice.',
    40,
    y
  );
  y += 18;

  doc.setDrawColor(203, 213, 225);
  doc.line(40, y, pageWidth - 40, y);
  y += 20;

  const summary = summarizePortfolio(holdings, transactions);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Executive Summary', 40, y);
  y += 18;

  const summaryRows = [
    ['Total Invested Amount', formatMoney(summary.totalInvestment, currency, numberFormat)],
    ['Current Portfolio Value', formatMoney(summary.currentValue, currency, numberFormat)],
    [
      'Unrealized Profit / Loss',
      `${formatMoney(summary.unrealizedPnL, currency, numberFormat, { signed: true })} (${formatPercent(summary.returnPct)})`,
    ],
    ['Realized Profit / Loss', formatMoney(summary.realizedPnL, currency, numberFormat, { signed: true })],
    ['Total Dividends Recorded', formatMoney(summary.totalDividends, currency, numberFormat)],
    ['Holdings / Transactions', `${summary.totalStocks} positions / ${summary.transactionCount} transactions`],
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const [label, val] of summaryRows) {
    addLineIfNearBottom(18);
    doc.setTextColor(71, 85, 105);
    doc.text(label, 44, y);
    doc.setTextColor(15, 23, 42);
    doc.text(val, 260, y);
    y += 16;
  }

  y += 12;
  addLineIfNearBottom(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Holdings Breakdown', 40, y);
  y += 16;

  const enriched = enrichHoldings(holdings);
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Symbol', 40, y);
  doc.text('Qty', 115, y);
  doc.text('Buy Price', 165, y);
  doc.text('Curr Price', 240, y);
  doc.text('Value', 320, y);
  doc.text('Return', 410, y);
  doc.text('Alloc', 485, y);
  doc.text('Source', 525, y);
  y += 6;
  doc.line(40, y, pageWidth - 40, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  if (enriched.length === 0) {
    doc.text('No holdings in this selection.', 40, y);
    y += 16;
  } else {
    for (const h of enriched) {
      addLineIfNearBottom(18);
      doc.setTextColor(15, 23, 42);
      doc.text(h.symbol, 40, y);
      doc.text(formatQuantity(h.quantity), 115, y);
      doc.text(formatMoney(h.purchasePrice, currency, numberFormat), 165, y);
      doc.text(formatMoney(h.currentPrice, currency, numberFormat), 240, y);
      doc.text(formatMoney(h.currentValue, currency, numberFormat), 320, y);
      doc.text(formatPercent(h.returnPct), 410, y);
      doc.text(`${h.allocationPct.toFixed(1)}%`, 485, y);
      doc.text(h.priceSource, 525, y);
      y += 16;
    }
  }

  y += 12;
  addLineIfNearBottom(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Category Allocation', 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const categories = calcCategoryDistribution(holdings);
  for (const cat of categories) {
    addLineIfNearBottom(16);
    doc.text(
      `${cat.category}: ${formatMoney(cat.currentValue, currency, numberFormat)} (${cat.allocationPct.toFixed(1)}%) — ${cat.count} ${cat.count === 1 ? 'stock' : 'stocks'}`,
      44,
      y
    );
    y += 15;
  }

  y += 12;
  addLineIfNearBottom(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Recorded Transactions (${transactions.length})`, 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  for (const tx of transactions.slice(0, 35)) {
    addLineIfNearBottom(16);
    const total = formatMoney(tx.quantity * tx.price, currency, numberFormat);
    doc.text(
      `${tx.date}  |  ${tx.type}  |  ${tx.symbol}  |  Qty ${formatQuantity(tx.quantity)} @ ${formatMoney(tx.price, currency, numberFormat)}  =  ${total}`,
      44,
      y
    );
    y += 14;
  }

  const slug = reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`stockverse-${slug}-${dateStamp}.pdf`);
}
