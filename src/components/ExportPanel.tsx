import { useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { PortfolioHolding } from '../data/stockDictionary';
import {
  buildExportFilename,
  downloadTextFile,
  generateCsvContent,
  generateTxtContent,
} from '../utils/portfolioExport';

interface ExportPanelProps {
  holdings: PortfolioHolding[];
  totalValue: number;
  totalShares: number;
}

export function ExportPanel({ holdings, totalValue, totalShares }: ExportPanelProps) {
  const [previewFormat, setPreviewFormat] = useState<'csv' | 'txt'>('txt');
  const [copied, setCopied] = useState(false);

  const csvContent = generateCsvContent(holdings, totalValue, totalShares);
  const txtContent = generateTxtContent(holdings, totalValue, totalShares);
  const activePreview = previewFormat === 'csv' ? csvContent : txtContent;

  function handleDownloadCsv() {
    downloadTextFile(csvContent, buildExportFilename('csv'), 'text/csv');
  }

  function handleDownloadTxt() {
    downloadTextFile(txtContent, buildExportFilename('txt'), 'text/plain');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activePreview);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="export"
      aria-labelledby="export-heading"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="export-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Export Report
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Save your calculated portfolio summary as a .txt or .csv file.
          </p>
        </div>

        <div
          role="group"
          aria-label="Export preview format"
          className="inline-flex items-center rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => setPreviewFormat('txt')}
            className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              previewFormat === 'txt'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            .txt
          </button>
          <button
            type="button"
            onClick={() => setPreviewFormat('csv')}
            className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              previewFormat === 'csv'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            .csv
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/70 px-3 py-2">
          <span className="font-mono text-[11px] text-slate-600">
            {buildExportFilename(previewFormat)}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <pre className="max-h-56 overflow-x-auto overflow-y-auto p-3 font-mono text-[11px] leading-relaxed text-slate-800">
          {activePreview}
        </pre>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadTxt}
          disabled={holdings.length === 0}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <FileText className="h-4 w-4 text-slate-600 shrink-0" aria-hidden="true" />
          <span>Save .txt</span>
        </button>
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={holdings.length === 0}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Save .csv</span>
        </button>
      </div>

      {holdings.length === 0 && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Add at least one stock holding to enable file downloads.</span>
        </p>
      )}
    </section>
  );
}
