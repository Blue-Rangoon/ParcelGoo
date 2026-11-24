import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  FileSpreadsheet,
  Info,
  Package,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ChartCanvas } from '../../components/ChartCanvas';
import {
  DEMO_OVERVIEW_KPIS,
  DEMO_SAMPLE_RECORDS,
  DEMO_SHIPPING_MODES,
} from '../../services/api';

export type DashboardTab = 'overview' | 'predict' | 'insights' | 'batch' | 'model';

interface OverviewSectionProps {
  onSelectTab: (tab: DashboardTab) => void;
  apiConnected: boolean;
}

function getRiskStyle(risk: 'Low' | 'Moderate' | 'High'): React.CSSProperties {
  if (risk === 'Low') {
    return {
      color: 'var(--risk-low-text)',
      backgroundColor: 'var(--risk-low-bg)',
      borderColor: 'var(--risk-low-border)',
    };
  }
  if (risk === 'Moderate') {
    return {
      color: 'var(--risk-mod-text)',
      backgroundColor: 'var(--risk-mod-bg)',
      borderColor: 'var(--risk-mod-border)',
    };
  }
  return {
    color: 'var(--risk-high-text)',
    backgroundColor: 'var(--risk-high-bg)',
    borderColor: 'var(--risk-high-border)',
  };
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  onSelectTab,
  apiConnected,
}) => {
  const [modeFilter, setModeFilter] = useState<string>('ALL');

  const filteredRecords = useMemo(() => {
    if (modeFilter === 'ALL') return DEMO_SAMPLE_RECORDS;
    return DEMO_SAMPLE_RECORDS.filter((r) => r.shippingMode === modeFilter);
  }, [modeFilter]);

  const kpis = [
    {
      label: 'Total Orders Analyzed',
      value: DEMO_OVERVIEW_KPIS.totalOrders.toLocaleString('en-US'),
      meta: 'Historical cohort size',
      icon: Package,
      accent: false,
    },
    {
      label: 'Late-Delivery Probability',
      value: `${(DEMO_OVERVIEW_KPIS.overallLateRate * 100).toFixed(1)}%`,
      meta: 'Baseline P(Y = Late)',
      icon: TrendingUp,
      accent: false,
    },
    {
      label: 'On-Time Delivery Rate',
      value: `${(DEMO_OVERVIEW_KPIS.onTimeRate * 100).toFixed(1)}%`,
      meta: 'Complement 1 − P(Late)',
      icon: TrendingDown,
      accent: true,
    },
    {
      label: 'Avg. Scheduled Shipping',
      value: `${DEMO_OVERVIEW_KPIS.avgScheduledDays.toFixed(2)} d`,
      meta: `Median ${DEMO_OVERVIEW_KPIS.medianScheduledDays.toFixed(1)} days`,
      icon: Clock,
      accent: false,
    },
  ];

  return (
    <div className="space-y-6 pg-fade-in">
      {/* Transparent data notice */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-[8px] border text-[13px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <Info size={15} className="shrink-0" style={{ color: 'var(--brand-blue-accent)' }} />
          <span>
            <strong style={{ color: 'var(--text-primary)' }}>Demonstration dataset summary:</strong>{' '}
            Aggregate KPIs below reflect historical reference shipping patterns.{' '}
            {apiConnected
              ? 'FastAPI server is connected for live order scoring.'
              : 'Connect your local FastAPI backend to score live predictions and batch files.'}
          </span>
        </div>
        <span className="pg-tag-demo">Demo Data</span>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="pg-card p-5 relative overflow-hidden">
              {kpi.accent && (
                <div
                  className="absolute top-0 left-0 right-0 h-[2.5px]"
                  style={{ backgroundColor: 'var(--brand-blue)' }}
                />
              )}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {kpi.label}
                </span>
                <span
                  className="w-7 h-7 rounded-[6px] inline-flex items-center justify-center"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
                >
                  <Icon size={14} strokeWidth={2} />
                </span>
              </div>
              <div
                className="font-mono-data text-[28px] font-semibold tracking-[-0.02em] leading-none"
                style={{ color: 'var(--text-primary)' }}
              >
                {kpi.value}
              </div>
              <div className="font-mono-data text-[11px] mt-2.5" style={{ color: 'var(--text-muted)' }}>
                {kpi.meta}
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary analytics row */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Main shipping mode chart */}
        <div className="lg:col-span-8 pg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[15.5px] font-bold">Delay Rate vs. On-Time by Shipping Mode</h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Comparison across pre-shipment fulfillment classes (percentage of orders)
              </p>
            </div>
            <span className="pg-tag-demo">Sample Stats</span>
          </div>

          <ChartCanvas
            height={265}
            ariaLabel="Grouped bar chart comparing late delivery and on-time percentage across shipping modes"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: DEMO_SHIPPING_MODES.map((m) => m.mode),
                datasets: [
                  {
                    label: 'Late Delivery %',
                    data: DEMO_SHIPPING_MODES.map((m) => Number((m.lateRate * 100).toFixed(1))),
                    backgroundColor: t.blueFill,
                    borderRadius: 4,
                    barPercentage: 0.72,
                    categoryPercentage: 0.62,
                  },
                  {
                    label: 'On-Time %',
                    data: DEMO_SHIPPING_MODES.map((m) => Number((m.onTimeRate * 100).toFixed(1))),
                    backgroundColor: t.inkSoft,
                    borderColor: t.border,
                    borderWidth: 1,
                    borderRadius: 4,
                    barPercentage: 0.72,
                    categoryPercentage: 0.62,
                  },
                ],
              },
              options: {
                plugins: {
                  legend: { position: 'top', align: 'end' },
                  tooltip: {
                    callbacks: {
                      label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%`,
                    },
                  },
                },
                scales: {
                  x: {
                    grid: { display: false },
                    ticks: {
                      color: t.textMuted,
                      font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 },
                    },
                  },
                  y: {
                    min: 0,
                    max: 100,
                    grid: { color: t.grid },
                    ticks: {
                      color: t.textMuted,
                      callback: (v) => `${v}%`,
                      font: { family: "'JetBrains Mono', monospace", size: 11 },
                    },
                  },
                },
              },
            })}
          />
        </div>

        {/* Right column: Mode share & quick actions */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="pg-card p-5 flex-1">
            <h2 className="text-[15px] font-bold mb-1">Volume &amp; Risk Snapshot</h2>
            <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>
              Empirical order distribution (n = 180,519)
            </p>
            <div className="space-y-3.5">
              {DEMO_SHIPPING_MODES.map((m) => {
                const share = (m.orders / DEMO_OVERVIEW_KPIS.totalOrders) * 100;
                const high = m.lateRate >= 0.65;
                return (
                  <div key={m.mode}>
                    <div className="flex items-center justify-between text-[12.5px] mb-1">
                      <span className="font-medium">{m.mode}</span>
                      <span className="font-mono-data text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {(m.lateRate * 100).toFixed(1)}% late · {share.toFixed(0)}% vol
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${m.lateRate * 100}%`,
                          backgroundColor: high ? 'var(--brand-blue)' : 'var(--risk-low-bar)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action card */}
          <div className="pg-card p-5 space-y-2.5">
            <h3 className="text-[13.5px] font-bold mb-2">Quick Actions</h3>
            <button
              type="button"
              onClick={() => onSelectTab('predict')}
              className="pg-btn pg-btn-lime w-full h-10 justify-between px-4 font-bold text-[13px]"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal size={15} />
                Run Individual Prediction
              </span>
              <ArrowUpRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('batch')}
              className="pg-btn pg-btn-secondary w-full h-9.5 justify-between px-4 text-[13px]"
            >
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet size={15} />
                Upload Batch File
              </span>
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Reference sample orders table */}
      <div className="pg-card overflow-hidden">
        <div
          className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-[15px] font-bold">Illustrative Order Scenarios</h2>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Sample order profiles comparing scheduled shipping window to typical delay risk (demo data)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by shipping mode">
            {['ALL', 'Standard Class', 'Second Class', 'First Class', 'Same Day'].map((mode) => {
              const active = modeFilter === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className="px-2.5 py-1 rounded-[5px] text-[11.5px] font-medium border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--brand-blue-soft)' : 'transparent',
                    borderColor: active ? 'var(--brand-blue-border)' : 'var(--border-subtle)',
                    color: active ? 'var(--brand-blue-accent)' : 'var(--text-secondary)',
                  }}
                >
                  {mode === 'ALL' ? 'All Modes' : mode}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr
                className="border-b font-mono-data text-[11px] uppercase tracking-[0.04em]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="py-2.5 px-5 font-medium">Sample ID</th>
                <th className="py-2.5 px-4 font-medium">Shipping Mode</th>
                <th className="py-2.5 px-4 font-medium">Order Region</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium text-right">Sched. Days</th>
                <th className="py-2.5 px-4 font-medium text-right">Price</th>
                <th className="py-2.5 px-4 font-medium text-right">P(Late)</th>
                <th className="py-2.5 px-5 font-medium text-right">Risk Class</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((row) => (
                <tr
                  key={row.refId}
                  className="border-b last:border-b-0 transition-colors hover:bg-[var(--bg-hover)]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <td className="py-3 px-5 font-mono-data text-[12px] font-medium">
                    {row.refId}
                  </td>
                  <td className="py-3 px-4 font-medium">{row.shippingMode}</td>
                  <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>
                    {row.region}
                  </td>
                  <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>
                    {row.category}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-data">{row.scheduledDays}d</td>
                  <td className="py-3 px-4 text-right font-mono-data">${row.price.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right font-mono-data font-semibold">
                    {(row.sampleProbLate * 100).toFixed(0)}%
                  </td>
                  <td className="py-3 px-5 text-right">
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-[4px] border font-mono-data text-[11px] font-medium"
                      style={getRiskStyle(row.risk)}
                    >
                      {row.risk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
