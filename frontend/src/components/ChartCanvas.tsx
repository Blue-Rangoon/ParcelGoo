import { useEffect, useRef } from 'react';
import {
  Chart,
  BarController,
  LineController,
  DoughnutController,
  ScatterController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend,
  type ChartConfiguration,
  type ChartType,
} from 'chart.js';
import { useTheme, type Theme } from '../context/ThemeContext';

Chart.register(
  BarController,
  LineController,
  DoughnutController,
  ScatterController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend
);

export interface ChartThemeTokens {
  text: string;
  textMuted: string;
  grid: string;
  border: string;
  surface: string;
  tooltipBg: string;
  tooltipTitle: string;
  tooltipBody: string;
  tooltipBorder: string;
  blue: string;
  blueFill: string;
  blueSoft: string;
  ink: string;
  inkSoft: string;
  lime: string;
  limeStroke: string;
  limeFill: string;
  teal: string;
  rose: string;
  amber: string;
  slate: string;
}

export function getChartTokens(theme: Theme): ChartThemeTokens {
  if (theme === 'dark') {
    return {
      text: '#E2E8F0',
      textMuted: '#94A3B8',
      grid: 'rgba(148, 163, 184, 0.12)',
      border: '#24334C',
      surface: '#152036',
      tooltipBg: '#0B1220',
      tooltipTitle: '#F8FAFC',
      tooltipBody: '#CBD5E1',
      tooltipBorder: '#334155',
      blue: '#3B82F6',
      blueFill: 'rgba(59, 130, 246, 0.88)',
      blueSoft: 'rgba(59, 130, 246, 0.15)',
      ink: '#64748B',
      inkSoft: 'rgba(148, 163, 184, 0.28)',
      lime: '#C4F013',
      limeStroke: '#C4F013',
      limeFill: 'rgba(196, 240, 19, 0.9)',
      teal: '#2DD4BF',
      rose: '#FB7185',
      amber: '#FBBF24',
      slate: '#475569',
    };
  }
  return {
    text: '#0F172A',
    textMuted: '#64748B',
    grid: 'rgba(15, 23, 42, 0.07)',
    border: '#E2E8F0',
    surface: '#FFFFFF',
    tooltipBg: '#0F172A',
    tooltipTitle: '#F8FAFC',
    tooltipBody: '#CBD5E1',
    tooltipBorder: '#1E293B',
    blue: '#1565D8',
    blueFill: 'rgba(21, 101, 216, 0.9)',
    blueSoft: 'rgba(21, 101, 216, 0.1)',
    ink: '#0F172A',
    inkSoft: 'rgba(15, 23, 42, 0.16)',
    lime: '#C4F013',
    limeStroke: '#658400',
    limeFill: 'rgba(196, 240, 19, 0.92)',
    teal: '#0D9488',
    rose: '#E11D48',
    amber: '#D97706',
    slate: '#CBD5E1',
  };
}

interface ChartCanvasProps<TType extends ChartType = ChartType> {
  buildConfig: (tokens: ChartThemeTokens, theme: Theme) => ChartConfiguration<TType>;
  deps?: ReadonlyArray<unknown>;
  height?: number;
  ariaLabel: string;
  className?: string;
}

export function ChartCanvas<TType extends ChartType = ChartType>({
  buildConfig,
  deps = [],
  height = 260,
  ariaLabel,
  className = '',
}: ChartCanvasProps<TType>) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const tokens = getChartTokens(theme);
    const config = buildConfig(tokens, theme);
    const existingOpts = (config.options ?? {}) as Record<string, unknown>;
    const existingPlugins = (existingOpts.plugins ?? {}) as Record<string, unknown>;
    const existingTooltip = (existingPlugins.tooltip ?? {}) as Record<string, unknown>;
    const existingLegend = (existingPlugins.legend ?? {}) as Record<string, unknown>;
    const existingLegendLabels = (existingLegend.labels ?? {}) as Record<string, unknown>;

    const mergedConfig = {
      ...config,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 280 },
        ...existingOpts,
        plugins: {
          ...existingPlugins,
          tooltip: {
            backgroundColor: tokens.tooltipBg,
            titleColor: tokens.tooltipTitle,
            bodyColor: tokens.tooltipBody,
            borderColor: tokens.tooltipBorder,
            borderWidth: 1,
            padding: 10,
            cornerRadius: 7,
            titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: 600 },
            bodyFont: { family: "'JetBrains Mono', monospace", size: 11.5 },
            displayColors: true,
            boxWidth: 8,
            boxHeight: 8,
            boxPadding: 4,
            ...existingTooltip,
          },
          legend: {
            ...existingLegend,
            labels: {
              color: tokens.textMuted,
              font: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: 500 },
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 7,
              boxHeight: 7,
              padding: 14,
              ...existingLegendLabels,
            },
          },
        },
      },
    } as ChartConfiguration;

    chartRef.current = new Chart(canvas, mergedConfig);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, ...deps]);

  return (
    <div className={`relative w-full ${className}`} style={{ height: `${height}px` }}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
    </div>
  );
}
