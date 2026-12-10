import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { PortfolioHolding, StockDefinition } from '../data/stockDictionary';
import { formatCurrency, formatQuantity, downloadTextFile } from '../utils/portfolioExport';
import {
  CSV_TEMPLATE_CONTENT,
  CsvParseResult,
  parseAndValidatePortfolioCsv,
} from '../utils/portfolioImport';

interface CsvImportModalProps {
  isOpen: boolean;
  hasExistingHoldings: boolean;
  dictionary: Record<string, StockDefinition>;
  onClose: () => void;
  onConfirmImport: (params: {
    holdings: PortfolioHolding[];
    customDefinitions: StockDefinition[];
    mode: 'merge' | 'replace';
    fileName: string;
  }) => void;
}

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;

export function CsvImportModal({
  isOpen,
  hasExistingHoldings,
  dictionary,
  onClose,
  onConfirmImport,
}: CsvImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [parseResult, setParseResult] = useState<CsvParseResult | null>(null);
  const [fileError, setFileError] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function resetState() {
    setSelectedFileName('');
    setParseResult(null);
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function processFile(file: File) {
    setFileError('');
    setParseResult(null);

    const isCsvName = file.name.toLowerCase().endsWith('.csv');
    const isCsvMime =
      file.type === 'text/csv' ||
      file.type === 'application/vnd.ms-excel' ||
      file.type === 'text/plain' ||
      file.type === '';

    if (!isCsvName && !isCsvMime) {
      setSelectedFileName(file.name);
      setFileError('Invalid file type. Please upload a .csv file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFileName(file.name);
      setFileError('File exceeds the 2 MB limit. Upload a smaller CSV file.');
      return;
    }

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidatePortfolioCsv(text, dictionary);
      setParseResult(result);
    };
    reader.onerror = () => {
      setFileError('Unable to read the selected file. Please try again.');
    };
    reader.readAsText(file);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }

  function handleDownloadTemplate() {
    downloadTextFile(CSV_TEMPLATE_CONTENT, 'portfolio_import_template.csv', 'text/csv');
  }

  function handleConfirm() {
    if (!parseResult || !parseResult.valid) return;
    onConfirmImport({
      holdings: parseResult.holdings,
      customDefinitions: parseResult.customDefinitions,
      mode: hasExistingHoldings ? importMode : 'replace',
      fileName: selectedFileName || 'portfolio.csv',
    });
    resetState();
    onClose();
  }

  const previewTotalValue =
    parseResult?.holdings.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    ) ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="csv-import-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Import Holdings from CSV
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload a CSV file matching the portfolio schema to bulk import positions.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close import modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-medium text-slate-800">
                Required columns:{' '}
                <span className="font-mono text-slate-900">Symbol</span>,{' '}
                <span className="font-mono text-slate-900">Quantity</span>
              </div>
              <div className="text-slate-500">
                Optional: <span className="font-mono">Company</span>,{' '}
                <span className="font-mono">Unit Price (USD)</span> (required if symbol is not in the price dictionary),{' '}
                <span className="font-mono">Dividends Received (USD)</span>.
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Template</span>
            </button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
              isDragging
                ? 'border-emerald-600 bg-emerald-50/60'
                : 'border-slate-300 bg-white hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              id="csv-file-upload"
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
            />
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-800">
              {selectedFileName ? (
                <span className="font-mono">{selectedFileName}</span>
              ) : (
                'Drop your .csv file here, or browse from your device'
              )}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports exported Portfolio Ledger CSVs and custom spreadsheets up to 2 MB.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <label
                htmlFor="csv-file-upload"
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap focus-within:outline-2 focus-within:outline-emerald-700"
              >
                <FileSpreadsheet className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>{selectedFileName ? 'Choose Another File' : 'Select CSV File'}</span>
              </label>
              {selectedFileName && (
                <button
                  type="button"
                  onClick={resetState}
                  className="min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          {parseResult && !parseResult.valid && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-900"
            >
              <div className="flex items-center gap-2 font-semibold text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>
                  Validation failed ({parseResult.errors.length}{' '}
                  {parseResult.errors.length === 1 ? 'issue' : 'issues'})
                </span>
              </div>
              <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-red-800">
                {parseResult.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {parseResult && parseResult.valid && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>
                    Validated {parseResult.summary.validPositions}{' '}
                    {parseResult.summary.validPositions === 1 ? 'position' : 'positions'}
                    {parseResult.summary.skippedSummaryRow
                      ? ' (summary TOTAL row skipped)'
                      : ''}
                  </span>
                </div>
                <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                  Import value: {formatCurrency(previewTotalValue)}
                </span>
              </div>

              {hasExistingHoldings && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-700">
                    When matching existing portfolio holdings:
                  </span>
                  <div
                    role="group"
                    aria-label="Import merge strategy"
                    className="inline-flex items-center rounded-lg bg-slate-100 p-1"
                  >
                    <button
                      type="button"
                      onClick={() => setImportMode('merge')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        importMode === 'merge'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Merge &amp; Add Quantities
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        importMode === 'replace'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Replace Portfolio
                    </button>
                  </div>
                </div>
              )}

              <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2 pl-3.5 pr-2 font-medium">Symbol</th>
                      <th className="px-2 py-2 font-medium">Company</th>
                      <th className="px-2 py-2 text-right font-medium">Quantity</th>
                      <th className="px-2 py-2 text-right font-medium">Unit Price</th>
                      <th className="px-2 py-2 text-right font-medium">Dividends</th>
                      <th className="py-2 pl-2 pr-3.5 text-right font-medium">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parseResult.holdings.map((item) => (
                      <tr key={item.symbol}>
                        <td className="py-2 pl-3.5 pr-2 font-mono font-semibold text-slate-900">
                          {item.symbol}
                        </td>
                        <td className="px-2 py-2 text-slate-600 truncate max-w-[140px]">
                          {item.name}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-slate-800 tabular-nums">
                          {formatQuantity(item.quantity)}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-slate-700 tabular-nums">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-slate-700 tabular-nums">
                          {formatCurrency(item.totalDividendsReceived ?? 0)}
                        </td>
                        <td className="py-2 pl-2 pr-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!parseResult?.valid}
            className="min-h-[40px] rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            {parseResult?.valid
              ? `Import ${parseResult.holdings.length} ${
                  parseResult.holdings.length === 1 ? 'Holding' : 'Holdings'
                }`
              : 'Import Holdings'}
          </button>
        </div>
      </div>
    </div>
  );
}
