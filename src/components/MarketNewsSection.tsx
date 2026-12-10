import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, Newspaper, RefreshCw } from 'lucide-react';

interface MarketHeadline {
  title: string;
  source: string;
  topic: string;
  summary: string;
}

interface GroundingSource {
  title: string;
  uri: string;
}

interface MarketNewsPayload {
  marketOverview: string;
  headlines: MarketHeadline[];
  sources: GroundingSource[];
  fetchedAt: string;
  scope: 'market' | 'portfolio';
  tickers: string[];
}

interface MarketNewsSectionProps {
  holdingSymbols: string[];
}

export function MarketNewsSection({ holdingSymbols }: MarketNewsSectionProps) {
  const [scope, setScope] = useState<'market' | 'portfolio'>('market');
  const [data, setData] = useState<MarketNewsPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const symbolsQuery = holdingSymbols.slice(0, 8).join(',');

  const loadMarketNews = useCallback(
    async (targetScope: 'market' | 'portfolio', forceRefresh = false) => {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const params = new URLSearchParams();
        params.set('scope', targetScope);
        if (targetScope === 'portfolio' && symbolsQuery) {
          params.set('symbols', symbolsQuery);
        }
        if (forceRefresh) {
          params.set('refresh', '1');
        }

        const response = await fetch(`/api/market-news?${params.toString()}`);
        const body = (await response.json()) as MarketNewsPayload & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(
            body.error || `Request failed with status ${response.status}`
          );
        }

        setData(body);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to load daily market headlines.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [symbolsQuery]
  );

  const effectiveScope =
    scope === 'portfolio' && holdingSymbols.length === 0 ? 'market' : scope;

  useEffect(() => {
    void loadMarketNews(effectiveScope, false);
  }, [effectiveScope, loadMarketNews]);

  const formattedUpdatedAt = data?.fetchedAt
    ? new Date(data.fetchedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <section
      id="market-news"
      aria-labelledby="market-news-heading"
      className="mt-6 rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="market-news-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Daily Stock Market News
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Broader market conditions and daily headlines grounded via Google Search.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {holdingSymbols.length > 0 && (
            <div
              role="group"
              aria-label="News coverage scope"
              className="inline-flex items-center rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setScope('market')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  effectiveScope === 'market'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Broader Market
              </button>
              <button
                type="button"
                onClick={() => setScope('portfolio')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  effectiveScope === 'portfolio'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Portfolio Tickers
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void loadMarketNews(effectiveScope, true)}
            disabled={isLoading}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-600 ${
                isLoading ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isLoading ? 'Updating...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {isLoading && !data ? (
        <div className="space-y-4 p-6" aria-busy="true" aria-label="Loading market headlines">
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/50 p-4"
              >
                <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-11/12 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ) : errorMessage ? (
        <div className="p-6">
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3.5 text-xs text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadMarketNews(effectiveScope, true)}
              className="min-h-[34px] rounded-md border border-red-300 bg-white px-3 py-1.5 font-medium text-red-800 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : data ? (
        <div className="p-6">
          {data.marketOverview && (
            <div className="mb-5 flex items-start gap-3 border-b border-slate-200 pb-5">
              <Newspaper
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <p className="text-sm leading-relaxed text-slate-700">
                {data.marketOverview}
              </p>
            </div>
          )}

          {data.headlines.length === 0 ? (
            <p className="text-sm text-slate-500">
              No market headlines were returned for this query. Try refreshing.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
              {data.headlines.map((headline, idx) => (
                <article
                  key={`${headline.title}-${idx}`}
                  className="border-t border-slate-100 pt-4 first:border-t-0 first:pt-0 md:[&:nth-child(2)]:border-t-0 md:[&:nth-child(2)]:pt-0"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {headline.source}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{headline.topic}</span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-semibold leading-snug text-slate-900">
                    {headline.title}
                  </h3>
                  {headline.summary && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {headline.summary}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}

          {data.sources.length > 0 && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Sources referenced via Google Search
                </span>
                {formattedUpdatedAt && (
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    Updated {formattedUpdatedAt}
                  </span>
                )}
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2">
                {data.sources.map((src) => (
                  <li key={src.uri}>
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline underline-offset-4"
                    >
                      <span className="max-w-[240px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
