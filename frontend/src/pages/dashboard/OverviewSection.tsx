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
import type { DatasetAnalytics } from '../../services/api';

export type DashboardTab = 'overview' | 'predict' | 'insights' | 'batch' | 'model';

interface OverviewSectionProps {
  onSelectTab: (tab: DashboardTab) => void;
  apiConnected: boolean;
  analytics: DatasetAnalytics | null;
  analyticsLoading: boolean;
  analyticsError: string | null;
}

function DataState({
  loading,
  error,
}: {
  loading: boolean;
  error: string | null;
}) {
  return (
    <div className="pg-card p-8 text-center">
      <Info size={20} className="mx-auto mb-2" style={{ color: 'var(--brand-blue-accent)' }} />
      <h2 className="font-semibold">{loading ? 'Loading dataset analytics…' : 'Dataset analytics unavailable'}</h2>
      <p className="text-[13px] mt-1" style={{ color: 'var(--text-muted)' }}>
        {loading ? 'Reading the configured dataset from FastAPI.' : error ?? 'Connect to the local FastAPI backend to view live dataset results.'}
      </p>
    </div>
  );
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  onSelectTab,
  apiConnected,
  analytics,
  analyticsLoading,
  analyticsError,
}) => {
  const [modeFilter, setModeFilter] = useState<string>('ALL');

  const modes = analytics?.shipping_modes ?? [];
  const filteredModes = useMemo(
    () => (modeFilter === 'ALL' ? modes : modes.filter((mode) => mode.mode === modeFilter)),
    [modeFilter, modes]
  );

  if (!analytics) {
    return <DataState loading={analyticsLoading} error={analyticsError} />;
  }

  const kpis = [
    {
      label: 'Orders Analyzed',
      value: analytics.total_orders.toLocaleString('en-US'),
      meta: analytics.dataset_name,
      icon: Package,
    },
    {
      label: 'Observed Late Rate',
      value: `${(analytics.overall_late_rate * 100).toFixed(1)}%`,
      meta: `${analytics.late_orders.toLocaleString('en-US')} late orders`,
      icon: TrendingUp,
    },
    {
      label: 'Observed On-Time Rate',
      value: `${((analytics.on_time_orders / analytics.total_orders) * 100).toFixed(1)}%`,
      meta: `${analytics.on_time_orders.toLocaleString('en-US')} on-time orders`,
      icon: TrendingDown,
    },
    {
      label: 'Scheduled Shipping',
      value: `${analytics.avg_scheduled_days.toFixed(2)} d`,
      meta: `Median ${analytics.median_scheduled_days.toFixed(1)} days`,
      icon: Clock,
    },
  ];

  return (
    <div className="space-y-6 pg-fade-in">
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
            <strong style={{ color: 'var(--text-primary)' }}>Live dataset analysis:</strong>{' '}
            These values are calculated from the source orders and observed delay labels.
            {apiConnected ? '' : ' FastAPI is offline; reconnect to refresh results.'}
          </span>
        </div>
        <span className="pg-tag-demo">{analytics.dataset_name}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="pg-card p-5 relative overflow-hidden">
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
              <div className="font-mono-data text-[28px] font-semibold tracking-[-0.02em] leading-none">
                {kpi.value}
              </div>
              <div className="font-mono-data text-[11px] mt-2.5" style={{ color: 'var(--text-muted)' }}>
                {kpi.meta}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 pg-card p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-[15.5px] font-bold">Observed Late vs. On-Time by Shipping Mode</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Empirical proportions calculated from dataset outcome labels
            </p>
          </div>
          <ChartCanvas
            height={265}
            deps={[analytics]}
            ariaLabel="Grouped bar chart of observed late and on-time delivery rates by shipping mode"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: modes.map((mode) => mode.mode),
                datasets: [
                  {
                    label: 'Late %',
                    data: modes.map((mode) => Number((mode.late_rate * 100).toFixed(1))),
                    backgroundColor: t.blueFill,
                    borderRadius: 4,
                  },
                  {
                    label: 'On-time %',
                    data: modes.map((mode) => Number((mode.on_time_rate * 100).toFixed(1))),
                    backgroundColor: t.inkSoft,
                    borderColor: t.border,
                    borderWidth: 1,
                    borderRadius: 4,
                  },
                ],
              },
              options: {
                plugins: { legend: { position: 'top', align: 'end' } },
                scales: {
                  x: { grid: { display: false }, ticks: { color: t.textMuted } },
                  y: {
                    min: 0,
                    max: 100,
                    grid: { color: t.grid },
                    ticks: { color: t.textMuted, callback: (v) => `${v}%` },
                  },
                },
              },
            })}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="pg-card p-5 flex-1">
            <h2 className="text-[15px] font-bold mb-1">Mode Volume &amp; Delay</h2>
            <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>
              Orders and observed late share
            </p>
            <div className="space-y-3.5">
              {modes.map((mode) => (
                <div key={mode.mode}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="font-medium">{mode.mode}</span>
                    <span className="font-mono-data text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {(mode.late_rate * 100).toFixed(1)}% · {mode.orders.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${mode.late_rate * 100}%`,
                        backgroundColor: 'var(--brand-blue)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pg-card p-5 space-y-2.5">
            <h3 className="text-[13.5px] font-bold mb-2">Quick Actions</h3>
            <button
              type="button"
              onClick={() => onSelectTab('predict')}
              className="pg-btn pg-btn-lime w-full h-10 justify-between px-4 font-bold text-[13px]"
            >
              <span className="inline-flex items-center gap-2"><SlidersHorizontal size={15} />Run Individual Prediction</span>
              <ArrowUpRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('batch')}
              className="pg-btn pg-btn-secondary w-full h-9.5 justify-between px-4 text-[13px]"
            >
              <span className="inline-flex items-center gap-2"><FileSpreadsheet size={15} />Upload Batch File</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="pg-card overflow-hidden">
        <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-[15px] font-bold">Shipping Mode Outcome Counts</h2>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Counts and probabilities computed from the actual dataset
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter shipping modes">
            {['ALL', ...modes.map((mode) => mode.mode)].map((mode) => {
              const active = modeFilter === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className="px-2.5 py-1 rounded-[5px] text-[11.5px] font-medium border cursor-pointer"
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
              <tr className="border-b font-mono-data text-[11px] uppercase" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 px-5 font-medium">Shipping Mode</th>
                <th className="py-2.5 px-4 font-medium text-right">Scheduled Days</th>
                <th className="py-2.5 px-4 font-medium text-right">Orders</th>
                <th className="py-2.5 px-4 font-medium text-right">Late Orders</th>
                <th className="py-2.5 px-5 font-medium text-right">P(Mode | Late)</th>
              </tr>
            </thead>
            <tbody>
              {filteredModes.map((mode) => (
                <tr key={mode.mode} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="py-3 px-5 font-medium">{mode.mode}</td>
                  <td className="py-3 px-4 text-right font-mono-data">{mode.scheduled_days ?? '—'}</td>
                  <td className="py-3 px-4 text-right font-mono-data">{mode.orders.toLocaleString('en-US')}</td>
                  <td className="py-3 px-4 text-right font-mono-data">{mode.late_orders.toLocaleString('en-US')}</td>
                  <td className="py-3 px-5 text-right font-mono-data">{(mode.posterior_share * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
