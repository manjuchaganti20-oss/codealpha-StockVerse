import { useEffect, useRef } from 'react';
import {
  Chart,
  ChartConfiguration,
  ChartType,
  registerables,
} from 'chart.js';
import { useStockverse } from '../../context/StockverseContext';

Chart.register(...registerables);

interface ChartCanvasProps<TType extends ChartType = ChartType> {
  config: ChartConfiguration<TType>;
  heightClass?: string;
  ariaLabel: string;
}

export function ChartCanvas<TType extends ChartType = ChartType>({
  config,
  heightClass = 'h-[280px]',
  ariaLabel,
}: ChartCanvasProps<TType>) {
  const { state } = useStockverse();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<TType> | null>(null);
  const allowMotion =
    state.settings.animationsEnabled && !state.settings.reducedMotion;
  const isDark = state.settings.theme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const textColor = isDark ? '#CBD5E1' : '#334155';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';
    const tooltipBg = isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)';
    const tooltipText = isDark ? '#F8FAFC' : '#0F172A';
    const tooltipBorder = isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(99, 102, 241, 0.28)';

    const baseOptions = (config.options ?? {}) as Record<string, unknown>;
    const existingPlugins = (baseOptions.plugins ?? {}) as Record<string, unknown>;
    const existingLegend = (existingPlugins.legend ?? {}) as Record<string, unknown>;
    const existingTooltip = (existingPlugins.tooltip ?? {}) as Record<string, unknown>;
    const existingScales = (baseOptions.scales ?? {}) as Record<string, Record<string, unknown>>;

    const themedScales: Record<string, Record<string, unknown>> = {};
    for (const [axisKey, axisVal] of Object.entries(existingScales)) {
      themedScales[axisKey] = {
        ...axisVal,
        ticks: {
          color: textColor,
          font: { family: 'JetBrains Mono, monospace', size: 11 },
          ...((axisVal.ticks as Record<string, unknown>) ?? {}),
        },
        grid: {
          color: gridColor,
          ...((axisVal.grid as Record<string, unknown>) ?? {}),
        },
      };
    }

    const mergedConfig = {
      ...config,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: allowMotion
          ? { duration: 550, easing: 'easeOutQuart' as const }
          : false,
        ...baseOptions,
        plugins: {
          ...existingPlugins,
          legend: {
            labels: {
              color: textColor,
              font: { family: 'DM Sans, sans-serif', size: 12 },
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              ...((existingLegend.labels as Record<string, unknown>) ?? {}),
            },
            ...existingLegend,
          },
          tooltip: {
            backgroundColor: tooltipBg,
            titleColor: tooltipText,
            bodyColor: tooltipText,
            borderColor: tooltipBorder,
            borderWidth: 1,
            padding: 10,
            cornerRadius: 10,
            titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: 'bold' },
            bodyFont: { family: 'JetBrains Mono, monospace', size: 11 },
            ...existingTooltip,
          },
        },
        ...(Object.keys(themedScales).length > 0 ? { scales: themedScales } : {}),
      },
    } as ChartConfiguration<TType>;

    chartRef.current = new Chart(canvas, mergedConfig);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config, allowMotion, isDark]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
    </div>
  );
}
