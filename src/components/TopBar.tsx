import { Download } from 'lucide-react';

interface TopBarProps {
  hasHoldings: boolean;
  onDownloadCsv: () => void;
}

export function TopBar({ hasHoldings, onDownloadCsv }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-3.5">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          Portfolio Ledger
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#holdings"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-900 hover:underline underline-offset-4"
          >
            Holdings
          </a>
          <a
            href="#history"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-900 hover:underline underline-offset-4"
          >
            History
          </a>
          <a
            href="#alerts"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-900 hover:underline underline-offset-4"
          >
            Alerts
          </a>
          <a
            href="#market-news"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-900 hover:underline underline-offset-4"
          >
            Market News
          </a>
          <a
            href="#export"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-900 hover:underline underline-offset-4"
          >
            File Export
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={!hasHoldings}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
