import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatQuantity } from '../utils/portfolioExport';

export interface PortfolioHistoryPoint {
  id: string;
  timestamp: string;
  axisLabel: string;
  event: string;
  totalValue: number;
  totalShares: number;
  positionsCount: number;
  delta: number;
}

interface PortfolioHistoryChartProps {
  history: PortfolioHistoryPoint[];
  onResetHistory: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: PortfolioHistoryPoint;
  }>;
}

function formatAxisCurrency(value: number): string {
  if (Math.abs(value) >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 10000) {
    return `$${(value / 1000).toFixed(1)}k`;
  }
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function formatSignedCurrency(value: number): string {
  if (value > 0) return `+${formatCurrency(value)}`;
  if (value < 0) return `-${formatCurrency(Math.abs(value))}`;
  return formatCurrency(0);
}

function HistoryTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;
  const formattedTime = new Date(point.timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="min-w-[210px] rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-sm">
      <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500">
        <span className="font-medium text-slate-700">{point.event}</span>
        <span className="font-mono tabular-nums">{formattedTime}</span>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-4 border-t border-slate-100 pt-1.5">
        <span className="text-slate-500">Total Value</span>
        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
          {formatCurrency(point.totalValue)}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4">
        <span className="text-slate-500">Change</span>
        <span
          className={`font-mono font-medium tabular-nums ${
            point.delta > 0
              ? 'text-emerald-700'
              : point.delta < 0
                ? 'text-red-700'
                : 'text-slate-600'
          }`}
        >
          {formatSignedCurrency(point.delta)}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4 text-[11px] text-slate-500 font-mono tabular-nums">
        <span>
          {point.positionsCount} {point.positionsCount === 1 ? 'stock' : 'stocks'}
        </span>
        <span>{formatQuantity(point.totalShares)} shares</span>
      </div>
    </div>
  );
}

export function PortfolioHistoryChart({
  history,
  onResetHistory,
}: PortfolioHistoryChartProps) {
  const [viewMode, setViewMode] = useState<'chart' | 'log'>('chart');

  const latestPoint = history[history.length - 1];
  const firstPoint = history[0];
  const netChange =
    history.length >= 2 && latestPoint && firstPoint
      ? latestPoint.totalValue - firstPoint.totalValue
      : 0;
  const peakValue = history.reduce(
    (max, point) => (point.totalValue > max ? point.totalValue : max),
    0
  );

  return (
    <section
      id="history"
      aria-labelledby="history-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="history-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Historical Performance Summary
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span>
              Net change:{' '}
              <span
                className={`font-mono font-semibold tabular-nums ${
                  netChange > 0
                    ? 'text-emerald-700'
                    : netChange < 0
                      ? 'text-red-700'
                      : 'text-slate-700'
                }`}
              >
                {formatSignedCurrency(netChange)}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Peak:{' '}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {formatCurrency(peakValue)}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {history.length} {history.length === 1 ? 'snapshot' : 'snapshots'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="History view mode"
            className="inline-flex items-center rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'chart'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Trend Chart
            </button>
            <button
              type="button"
              onClick={() => setViewMode('log')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'log'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Change Log
            </button>
          </div>

          <button
            type="button"
            onClick={onResetHistory}
            disabled={history.length <= 1}
            title="Reset trend to current portfolio baseline"
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="mt-5 flex h-[220px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-6 text-center text-sm text-slate-500">
          Portfolio changes will be plotted here as you add or adjust stock positions.
        </div>
      ) : viewMode === 'chart' ? (
        <div className="mt-5 h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={history}
              margin={{ top: 10, right: 16, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
              />
              <XAxis
                dataKey="axisLabel"
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={formatAxisCurrency}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip content={<HistoryTooltip />} />
              <Line
                type="monotone"
                dataKey="totalValue"
                stroke="#047857"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#047857', stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#047857', stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-5 max-h-[240px] overflow-y-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 pl-4 pr-3 font-medium">Event</th>
                <th className="px-3 py-2.5 font-medium">Time</th>
                <th className="px-3 py-2.5 text-right font-medium">Change</th>
                <th className="py-2.5 pl-3 pr-4 text-right font-medium">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...history].reverse().map((point) => (
                <tr key={point.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pl-4 pr-3 font-medium text-slate-800">
                    {point.event}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                    {point.axisLabel}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                      point.delta > 0
                        ? 'text-emerald-700'
                        : point.delta < 0
                          ? 'text-red-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {formatSignedCurrency(point.delta)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(point.totalValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
