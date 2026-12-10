import { PortfolioHolding, StockDefinition } from '../data/stockDictionary';

export interface CsvImportSummary {
  totalRowsRead: number;
  validPositions: number;
  skippedSummaryRow: boolean;
}

export interface CsvParseResult {
  valid: boolean;
  holdings: PortfolioHolding[];
  customDefinitions: StockDefinition[];
  errors: string[];
  summary: CsvImportSummary;
}

const SYMBOL_REGEX = /^[A-Z0-9.-]{1,10}$/;

function parseCsvLine(line: string): { cells: string[]; error?: string } {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      if (current.length > 0) {
        return { cells: [], error: 'Unexpected quote character inside unquoted field.' };
      }
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  if (inQuotes) {
    return { cells: [], error: 'Unclosed quotation mark in row.' };
  }

  cells.push(current.trim());
  return { cells };
}

function splitCsvLines(rawText: string): string[] {
  const normalized = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if (ch === '\n' && !inQuotes) {
      if (current.trim().length > 0) {
        lines.push(current);
      }
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.trim().length > 0) {
    lines.push(current);
  }

  return lines;
}

function normalizeHeader(label: string): string {
  return label
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseNumericCell(raw: string): number {
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!cleaned) return NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

export function parseAndValidatePortfolioCsv(
  rawText: string,
  dictionary: Record<string, StockDefinition>
): CsvParseResult {
  const errors: string[] = [];
  const lines = splitCsvLines(rawText);

  if (lines.length === 0) {
    return {
      valid: false,
      holdings: [],
      customDefinitions: [],
      errors: ['The uploaded CSV file is empty.'],
      summary: { totalRowsRead: 0, validPositions: 0, skippedSummaryRow: false },
    };
  }

  if (lines.length < 2) {
    return {
      valid: false,
      holdings: [],
      customDefinitions: [],
      errors: ['CSV must include a header row and at least one holding row.'],
      summary: { totalRowsRead: 0, validPositions: 0, skippedSummaryRow: false },
    };
  }

  const parsedHeader = parseCsvLine(lines[0]);
  if (parsedHeader.error) {
    return {
      valid: false,
      holdings: [],
      customDefinitions: [],
      errors: [`Header row (line 1): ${parsedHeader.error}`],
      summary: { totalRowsRead: 0, validPositions: 0, skippedSummaryRow: false },
    };
  }

  const headers = parsedHeader.cells.map(normalizeHeader);
  const symbolIdx = headers.findIndex((h) =>
    ['symbol', 'ticker', 'stock', 'stock symbol'].includes(h)
  );
  const quantityIdx = headers.findIndex((h) =>
    ['quantity', 'qty', 'shares'].includes(h)
  );
  const companyIdx = headers.findIndex((h) =>
    ['company', 'company name', 'name'].includes(h)
  );
  const priceIdx = headers.findIndex((h) =>
    ['unit price', 'price', 'stock price', 'share price'].includes(h)
  );
  const dividendsIdx = headers.findIndex((h) =>
    ['dividends', 'dividends received', 'total dividends', 'total dividends received'].includes(
      h
    )
  );

  if (symbolIdx === -1) {
    errors.push(
      'Header row is missing a required "Symbol" column (accepted headers: Symbol, Ticker, Stock).'
    );
  }
  if (quantityIdx === -1) {
    errors.push(
      'Header row is missing a required "Quantity" column (accepted headers: Quantity, Qty, Shares).'
    );
  }

  if (errors.length > 0) {
    return {
      valid: false,
      holdings: [],
      customDefinitions: [],
      errors,
      summary: { totalRowsRead: 0, validPositions: 0, skippedSummaryRow: false },
    };
  }

  const aggregated = new Map<string, PortfolioHolding>();
  const customMap = new Map<string, StockDefinition>();
  let totalRowsRead = 0;
  let skippedSummaryRow = false;

  for (let i = 1; i < lines.length; i += 1) {
    const lineNum = i + 1;
    const parsedRow = parseCsvLine(lines[i]);
    if (parsedRow.error) {
      errors.push(`Line ${lineNum}: ${parsedRow.error}`);
      continue;
    }

    const cells = parsedRow.cells;
    if (cells.length !== parsedHeader.cells.length) {
      errors.push(
        `Line ${lineNum}: Expected ${parsedHeader.cells.length} columns to match header, found ${cells.length}.`
      );
      continue;
    }

    const rawSymbol = cells[symbolIdx].trim().toUpperCase();
    if (rawSymbol === 'TOTAL') {
      skippedSummaryRow = true;
      continue;
    }

    totalRowsRead += 1;

    if (!rawSymbol || !SYMBOL_REGEX.test(rawSymbol)) {
      errors.push(
        `Line ${lineNum}: Invalid stock symbol "${cells[symbolIdx]}". Use 1–10 letters, numbers, dots, or hyphens.`
      );
      continue;
    }

    const rawQty = cells[quantityIdx];
    const quantity = parseNumericCell(rawQty);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      errors.push(
        `Line ${lineNum} (${rawSymbol}): Quantity "${rawQty}" must be a number greater than 0.`
      );
      continue;
    }

    const dictEntry = dictionary[rawSymbol];
    const rawPrice = priceIdx >= 0 ? cells[priceIdx].trim() : '';
    let unitPrice: number | undefined;

    if (rawPrice.length > 0) {
      const parsedPrice = parseNumericCell(rawPrice);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        errors.push(
          `Line ${lineNum} (${rawSymbol}): Unit Price "${rawPrice}" must be a positive number.`
        );
        continue;
      }
      unitPrice = parsedPrice;
    } else if (dictEntry) {
      unitPrice = dictEntry.price;
    } else {
      errors.push(
        `Line ${lineNum} (${rawSymbol}): Unit Price is required because "${rawSymbol}" is not in the price dictionary.`
      );
      continue;
    }

    const rawDividends = dividendsIdx >= 0 ? cells[dividendsIdx].trim() : '';
    let dividendsReceived = 0;
    if (rawDividends.length > 0) {
      const parsedDividends = parseNumericCell(rawDividends);
      if (!Number.isFinite(parsedDividends) || parsedDividends < 0) {
        errors.push(
          `Line ${lineNum} (${rawSymbol}): Dividends "${rawDividends}" must be 0 or greater.`
        );
        continue;
      }
      dividendsReceived = parsedDividends;
    }

    const rawCompany = companyIdx >= 0 ? cells[companyIdx].trim() : '';
    const companyName = rawCompany || dictEntry?.name || rawSymbol;

    if (!dictEntry || (rawPrice.length > 0 && dictEntry.price !== unitPrice)) {
      customMap.set(rawSymbol, {
        symbol: rawSymbol,
        name: companyName,
        price: unitPrice,
        isCustom: true,
      });
    }

    const existing = aggregated.get(rawSymbol);
    if (existing) {
      aggregated.set(rawSymbol, {
        symbol: rawSymbol,
        name: existing.name || companyName,
        quantity: Number((existing.quantity + quantity).toFixed(4)),
        unitPrice,
        totalDividendsReceived: Number(
          (existing.totalDividendsReceived + dividendsReceived).toFixed(2)
        ),
      });
    } else {
      aggregated.set(rawSymbol, {
        symbol: rawSymbol,
        name: companyName,
        quantity,
        unitPrice,
        totalDividendsReceived: dividendsReceived,
      });
    }
  }

  if (totalRowsRead === 0 && errors.length === 0) {
    errors.push('No stock holding rows were found in the uploaded CSV.');
  }

  const holdings = Array.from(aggregated.values());

  return {
    valid: errors.length === 0 && holdings.length > 0,
    holdings,
    customDefinitions: Array.from(customMap.values()),
    errors,
    summary: {
      totalRowsRead,
      validPositions: holdings.length,
      skippedSummaryRow,
    },
  };
}

export const CSV_TEMPLATE_CONTENT = [
  'Symbol,Company,Quantity,Unit Price (USD),Dividends Received (USD)',
  'AAPL,Apple Inc.,10,180.00,24.00',
  'NVDA,NVIDIA Corp.,6,135.00,4.80',
  'MSFT,Microsoft Corp.,3,420.00,18.00',
].join('\n');
