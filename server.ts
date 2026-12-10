import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const CACHE_TTL_MS = 5 * 60 * 1000;
const TICKER_REGEX = /^[A-Z0-9.-]{1,10}$/;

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

const newsCache = new Map<string, { expiresAt: number; payload: MarketNewsPayload }>();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSafeHttpUrl(rawUri: string | undefined): rawUri is string {
  if (!rawUri) return false;
  try {
    const parsed = new URL(rawUri);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function parseHeadlinesFromModelText(rawText: string): {
  marketOverview: string;
  headlines: MarketHeadline[];
} {
  const cleaned = stripJsonCodeFences(rawText);
  try {
    const parsed = JSON.parse(cleaned) as {
      marketOverview?: unknown;
      headlines?: Array<{
        title?: unknown;
        source?: unknown;
        topic?: unknown;
        summary?: unknown;
      }>;
    };

    const overview =
      typeof parsed.marketOverview === 'string'
        ? parsed.marketOverview.trim()
        : '';

    const items: MarketHeadline[] = Array.isArray(parsed.headlines)
      ? parsed.headlines
          .filter(
            (item) =>
              item &&
              typeof item.title === 'string' &&
              item.title.trim().length > 0
          )
          .slice(0, 6)
          .map((item) => ({
            title: String(item.title).trim(),
            source:
              typeof item.source === 'string' && item.source.trim()
                ? item.source.trim()
                : 'Market Wire',
            topic:
              typeof item.topic === 'string' && item.topic.trim()
                ? item.topic.trim()
                : 'Equities',
            summary:
              typeof item.summary === 'string' ? item.summary.trim() : '',
          }))
      : [];

    if (items.length > 0) {
      return { marketOverview: overview, headlines: items };
    }
  } catch {
    // Fall back to line-based extraction below
  }

  const lines = rawText
    .split('\n')
    .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
    .filter((line) => line.length > 15);

  const fallbackOverview = lines[0] ?? 'Latest stock market conditions retrieved via Google Search.';
  const fallbackHeadlines: MarketHeadline[] = lines.slice(1, 7).map((line) => ({
    title: line.slice(0, 140),
    source: 'Market News',
    topic: 'Markets',
    summary: line.length > 140 ? line : '',
  }));

  return {
    marketOverview: fallbackOverview,
    headlines: fallbackHeadlines,
  };
}

async function fetchMarketNewsWithRetry(
  tickers: string[],
  scope: 'market' | 'portfolio'
): Promise<MarketNewsPayload> {
  const ai = getGeminiClient();
  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const focusInstruction =
    scope === 'portfolio' && tickers.length > 0
      ? `Focus on today's latest stock market news affecting ${tickers.join(
          ', '
        )} as well as major US equity indices (S&P 500, Nasdaq, Dow Jones).`
      : `Focus on today's latest daily US and global stock market news headlines, major index movements (S&P 500, Nasdaq, Dow Jones), macroeconomic drivers, and notable corporate movers.`;

  const prompt = [
    `Today is ${todayStr}. Use Google Search to retrieve the latest daily stock market news headlines.`,
    focusInstruction,
    `Return ONLY valid JSON (no markdown code fences) using this exact shape:`,
    `{`,
    `  "marketOverview": "2-sentence summary of broader stock market conditions today.",`,
    `  "headlines": [`,
    `    {`,
    `      "title": "Concise factual headline",`,
    `      "source": "Publisher name (e.g., Reuters, Bloomberg, CNBC, WSJ)",`,
    `      "topic": "Short category (e.g., Indices, Macro, Tech, Earnings)",`,
    `      "summary": "1-2 sentence factual summary of the story."`,
    `    }`,
    `  ]`,
    `}`,
    `Provide 4 to 6 recent, distinct headlines.`,
  ].join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const responseText = response.text ?? '';
      const { marketOverview, headlines } = parseHeadlinesFromModelText(responseText);

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUris = new Set<string>();
      const sources: GroundingSource[] = [];

      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (isSafeHttpUrl(uri) && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({
            title: title?.trim() || new URL(uri).hostname,
            uri,
          });
        }
      }

      return {
        marketOverview,
        headlines,
        sources: sources.slice(0, 8),
        fetchedAt: new Date().toISOString(),
        scope,
        tickers,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/market-news', async (req: Request, res: Response) => {
    const rawScope = req.query.scope === 'portfolio' ? 'portfolio' : 'market';
    const rawSymbols = typeof req.query.symbols === 'string' ? req.query.symbols : '';
    const forceRefresh = req.query.refresh === '1';

    const tickers = rawSymbols
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => TICKER_REGEX.test(s))
      .slice(0, 8);

    const effectiveScope: 'market' | 'portfolio' =
      rawScope === 'portfolio' && tickers.length > 0 ? 'portfolio' : 'market';
    const cacheKey = `${effectiveScope}:${tickers.join(',')}`;

    if (!forceRefresh) {
      const cached = newsCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        res.json(cached.payload);
        return;
      }
    }

    try {
      const payload = await fetchMarketNewsWithRetry(tickers, effectiveScope);
      newsCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload,
      });
      res.json(payload);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch market news.';

      if (message === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable live market news.',
        });
        return;
      }

      if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Please verify your API key in Settings > Secrets.',
        });
        return;
      }

      if (/429|RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error:
            'Rate limit reached while fetching market news. Please try again shortly.',
        });
        return;
      }

      console.error('Market news fetch failed:', err);
      res.status(502).json({
        error: 'Unable to retrieve daily stock market headlines right now. Please try again.',
      });
    }
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
