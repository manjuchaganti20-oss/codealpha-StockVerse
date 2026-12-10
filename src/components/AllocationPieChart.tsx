import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PortfolioHolding } from '../data/stockDictionary';
import { formatCurrency } from '../utils/portfolioExport';

const SLICE_COLORS = [
  '#047857', // emerald-700
  '#0369A1', // sky-700
  '#0D9488', // teal-600
  '#334155', // slate-700
  '#B45309', // amber-700
  '#4338CA', // indigo-700
  '#0F766E', // teal-700
  '#64748B', // slate-500
];

interface AllocationDatum {
  symbol: string;
  name: string;
  value: number;
  percentage: number;
  color: string;
}

interface AllocationPieChartProps {
  holdings: PortfolioHolding[];
  totalValue: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: AllocationDatum;
  }>;
}

function AllocationTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const datum = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
      <div className="flex items-center gap-2 font-medium text-slate-900">
        <span
          className="inline-block h-2.5 w-2.5 rounded-xs shrink-0"
          style={{ backgroundColor: datum.color }}
          aria-hidden="true"
        />
        <span className="font-mono font-semibold">{datum.symbol}</span>
        <span className="text-slate-500 truncate max-w-[140px]">{datum.name}</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4 font-mono tabular-nums">
        <span className="text-slate-700">{formatCurrency(datum.value)}</span>
        <span className="font-semibold text-emerald-700">
          {datum.percentage.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

export function AllocationPieChart({ holdings, totalValue }: AllocationPieChartProps) {
  const chartData: AllocationDatum[] =
    totalValue > 0
      ? [...holdings]
          .map((item) => {
            const value = item.quantity * item.unitPrice;
            return {
              symbol: item.symbol,
              name: item.name,
              value,
              percentage: (value / totalValue) * 100,
              color: '',
            };
          })
          .sort((a, b) => b.value - a.value)
          .map((item, index) => ({
            ...item,
            color: SLICE_COLORS[index % SLICE_COLORS.length],
          }))
      : [];

  return (
    <div className="flex flex-col justify-center px-6 py-4">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">
          Allocation by Total Value
        </span>
        {chartData.length > 0 && (
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            100.0%
          </span>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-[144px] items-center gap-4">
          <div
            className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-full border border-dashed border-slate-200 bg-slate-50"
            aria-hidden="true"
          >
            <span className="font-mono text-xs text-slate-400">0%</span>
          </div>
          <p className="text-xs text-slate-500">
            Add stock holdings to view percentage allocation across your portfolio.
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="h-[144px] w-[144px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="symbol"
                  cx="50%"
                  cy="50%"
                  outerRadius={66}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.symbol} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<AllocationTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul
            aria-label="Stock allocation breakdown"
            className="max-h-[144px] w-full space-y-1.5 overflow-y-auto pr-1"
          >
            {chartData.map((entry) => (
              <li
                key={entry.symbol}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: entry.color }}
                    aria-hidden="true"
                  />
                  <span className="font-mono font-semibold text-slate-900">
                    {entry.symbol}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono tabular-nums shrink-0">
                  <span className="text-slate-500">
                    {formatCurrency(entry.value)}
                  </span>
                  <span className="w-12 text-right font-semibold text-slate-900">
                    {entry.percentage.toFixed(1)}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
