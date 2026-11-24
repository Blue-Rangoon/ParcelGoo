import React, { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { ChartCanvas } from '../../components/ChartCanvas';
import {
  DEMO_CATEGORIES,
  DEMO_MONTHLY_TREND,
  DEMO_OVERVIEW_KPIS,
  DEMO_REGIONS,
  DEMO_SHIPPING_MODES,
  MARKETS,
} from '../../services/api';

export const InsightsSection: React.FC = () => {
  const [marketFilter, setMarketFilter] = useState<string>('ALL');
  const [trendView, setTrendView] = useState<'rate' | 'volume'>('rate');

  const regions = useMemo(() => {
    const list =
      marketFilter === 'ALL'
        ? DEMO_REGIONS
        : DEMO_REGIONS.filter((r) => r.market === marketFilter);
    return [...list].sort((a, b) => b.lateRate - a.lateRate);
  }, [marketFilter]);

  const latePct = Number((DEMO_OVERVIEW_KPIS.overallLateRate * 100).toFixed(1));
  const onTimePct = Number((DEMO_OVERVIEW_KPIS.onTimeRate * 100).toFixed(1));

  return (
    <div className="space-y-6 pg-fade-in">
      {/* Transparent data attribution strip */}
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
            Showing <strong style={{ color: 'var(--text-primary)' }}>historical demonstration data</strong>{' '}
            representing aggregate supply-chain proportions. All charts update dynamically with the active theme.
          </span>
        </div>
        <span className="pg-tag-demo">Demo Dataset · n=180,519</span>
      </div>

      {/* Row 1: Order Trends Over Time (8 cols) + On-Time vs Late Split (4 cols) */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 pg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[15.5px] font-bold">
                {trendView === 'rate' ? 'Historical Late-Delivery Rate Over Time' : 'Monthly Order Volume Trend'}
              </h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {trendView === 'rate'
                  ? 'Monthly observed percentage of delayed deliveries (demo benchmark)'
                  : 'Total shipments processed per calendar month across history'}
              </p>
            </div>
            <div
              className="inline-flex rounded-[6px] p-0.5 border text-[12px]"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
              role="group"
              aria-label="Toggle monthly metric"
            >
              {(['rate', 'volume'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTrendView(mode)}
                  className="px-2.5 py-1 rounded-[4px] font-medium border-0 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: trendView === mode ? 'var(--bg-surface)' : 'transparent',
                    color: trendView === mode ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {mode === 'rate' ? 'Delay Rate %' : 'Order Volume'}
                </button>
              ))}
            </div>
          </div>

          <ChartCanvas
            height={255}
            deps={[trendView]}
            ariaLabel={
              trendView === 'rate'
                ? 'Line chart of historical monthly late-delivery rate percentage'
                : 'Bar chart of monthly order volumes'
            }
            buildConfig={(t) =>
              trendView === 'rate'
                ? {
                    type: 'line',
                    data: {
                      labels: DEMO_MONTHLY_TREND.map((m) => m.month),
                      datasets: [
                        {
                          label: 'Late-Delivery Rate (%)',
                          data: DEMO_MONTHLY_TREND.map((m) => m.lateRate),
                          borderColor: t.blue,
                          backgroundColor: t.blueSoft,
                          borderWidth: 2.25,
                          pointRadius: 3.5,
                          pointHoverRadius: 5,
                          pointBackgroundColor: t.blue,
                          fill: true,
                          tension: 0.25,
                        },
                      ],
                    },
                    options: {
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          callbacks: {
                            label: (ctx) => ` Late Rate: ${ctx.parsed.y}%`,
                          },
                        },
                      },
                      scales: {
                        x: {
                          grid: { display: false },
                          ticks: {
                            color: t.textMuted,
                            font: { family: "'JetBrains Mono', monospace", size: 11 },
                          },
                        },
                        y: {
                          min: 50,
                          max: 60,
                          grid: { color: t.grid },
                          ticks: {
                            color: t.textMuted,
                            callback: (v) => `${v}%`,
                            font: { family: "'JetBrains Mono', monospace", size: 11 },
                          },
                        },
                      },
                    },
                  }
                : {
                    type: 'bar',
                    data: {
                      labels: DEMO_MONTHLY_TREND.map((m) => m.month),
                      datasets: [
                        {
                          label: 'Orders',
                          data: DEMO_MONTHLY_TREND.map((m) => m.orders),
                          backgroundColor: t.blueFill,
                          borderRadius: 4,
                        },
                      ],
                    },
                    options: {
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          callbacks: {
                            label: (ctx) =>
                              ` Orders: ${Number(ctx.parsed.y).toLocaleString('en-US')}`,
                          },
                        },
                      },
                      scales: {
                        x: {
                          grid: { display: false },
                          ticks: {
                            color: t.textMuted,
                            font: { family: "'JetBrains Mono', monospace", size: 11 },
                          },
                        },
                        y: {
                          beginAtZero: false,
                          suggestedMin: 12000,
                          grid: { color: t.grid },
                          ticks: {
                            color: t.textMuted,
                            callback: (v) => `${(Number(v) / 1000).toFixed(0)}k`,
                            font: { family: "'JetBrains Mono', monospace", size: 11 },
                          },
                        },
                      },
                    },
                  }
            }
          />
        </div>

        {/* On-Time vs Late Doughnut */}
        <div className="lg:col-span-4 pg-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold">On-Time vs. Late Share</h2>
            <p className="text-[12.5px] mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>
              Aggregate proportion across all records
            </p>
          </div>

          <div className="relative">
            <ChartCanvas
              height={200}
              ariaLabel={`Doughnut chart showing ${latePct}% late delivery and ${onTimePct}% on-time delivery`}
              buildConfig={(t) => ({
                type: 'doughnut',
                data: {
                  labels: ['Late Delivery', 'On-Time Delivery'],
                  datasets: [
                    {
                      data: [latePct, onTimePct],
                      backgroundColor: [t.blue, t.lime],
                      borderColor: t.surface,
                      borderWidth: 3,
                      hoverOffset: 3,
                    },
                  ],
                },
                options: {
                  cutout: '70%',
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => ` ${ctx.label}: ${ctx.parsed}%`,
                      },
                    },
                  },
                },
              })}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-data text-[24px] font-semibold leading-none">
                {latePct}%
              </span>
              <span className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                Late Share
              </span>
            </div>
          </div>

          <div
            className="grid grid-cols-2 gap-3 pt-4 mt-4 border-t text-[12.5px]"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--brand-blue)' }} />
              <div>
                <div className="font-mono-data font-semibold">{latePct}%</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Late (98,977)</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: '#C4F013', border: '1px solid rgba(15,23,42,0.18)' }} />
              <div>
                <div className="font-mono-data font-semibold">{onTimePct}%</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>On-Time (81,542)</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Shipping Mode Performance + Product Category Performance */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 pg-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-bold">Shipping Mode Performance</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Late-delivery probability by fulfillment tier &amp; window
            </p>
          </div>
          <ChartCanvas
            height={260}
            ariaLabel="Horizontal bar chart showing late delivery rates for each shipping mode"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: DEMO_SHIPPING_MODES.map((m) => `${m.mode} (${m.scheduledDays}d)`),
                datasets: [
                  {
                    label: 'Late Rate (%)',
                    data: DEMO_SHIPPING_MODES.map((m) => Number((m.lateRate * 100).toFixed(1))),
                    backgroundColor: DEMO_SHIPPING_MODES.map((m) =>
                      m.lateRate >= 0.7 ? t.blueFill : t.teal
                    ),
                    borderRadius: 4,
                    barThickness: 24,
                  },
                ],
              },
              options: {
                indexAxis: 'y',
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    callbacks: {
                      label: (ctx) => {
                        const row = DEMO_SHIPPING_MODES[ctx.dataIndex];
                        return ` ${ctx.parsed.x}% late (${row.orders.toLocaleString('en-US')} orders)`;
                      },
                    },
                  },
                },
                scales: {
                  x: {
                    min: 0,
                    max: 100,
                    grid: { color: t.grid },
                    ticks: {
                      color: t.textMuted,
                      callback: (v) => `${v}%`,
                      font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                    },
                  },
                  y: {
                    grid: { display: false },
                    ticks: {
                      color: t.text,
                      font: { family: "'Plus Jakarta Sans', sans-serif", size: 11.5 },
                    },
                  },
                },
              },
            })}
          />
          <p className="text-[12px] mt-3 leading-[1.5]" style={{ color: 'var(--text-muted)' }}>
            Tighter SLA promises (First Class, Second Class) record substantially elevated delay
            frequency relative to 4-day Standard Class dispatch.
          </p>
        </div>

        <div className="lg:col-span-7 pg-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-bold">Product Category Delay Rate</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Top historical categories sorted by delayed-shipment proportion
            </p>
          </div>
          <ChartCanvas
            height={285}
            ariaLabel="Horizontal bar chart comparing late-delivery rate across 10 product categories"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: DEMO_CATEGORIES.map((c) => c.category),
                datasets: [
                  {
                    label: 'Late Rate (%)',
                    data: DEMO_CATEGORIES.map((c) => Number((c.lateRate * 100).toFixed(1))),
                    backgroundColor: t.blueFill,
                    borderRadius: 3,
                    barThickness: 15,
                  },
                ],
              },
              options: {
                indexAxis: 'y',
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    callbacks: {
                      label: (ctx) => {
                        const row = DEMO_CATEGORIES[ctx.dataIndex];
                        return ` ${ctx.parsed.x}% late (${row.orders.toLocaleString('en-US')} orders)`;
                      },
                    },
                  },
                },
                scales: {
                  x: {
                    min: 50,
                    max: 58,
                    grid: { color: t.grid },
                    ticks: {
                      color: t.textMuted,
                      callback: (v) => `${v}%`,
                      font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                    },
                  },
                  y: {
                    grid: { display: false },
                    ticks: {
                      color: t.text,
                      font: { family: "'Plus Jakarta Sans', sans-serif", size: 11.5 },
                    },
                  },
                },
              },
            })}
          />
        </div>
      </div>

      {/* Row 3: Region-wise performance with interactive market filter */}
      <div className="pg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[15.5px] font-bold">Region-Wise Delivery Performance</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Compare late-delivery proportion by order region and filter by market
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter regions by market">
            {['ALL', ...MARKETS].map((mkt) => {
              const active = marketFilter === mkt;
              return (
                <button
                  key={mkt}
                  type="button"
                  onClick={() => setMarketFilter(mkt)}
                  className="px-2.5 py-1 rounded-[5px] text-[12px] font-medium border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--brand-blue-soft)' : 'transparent',
                    borderColor: active ? 'var(--brand-blue-border)' : 'var(--border-subtle)',
                    color: active ? 'var(--brand-blue-accent)' : 'var(--text-secondary)',
                  }}
                >
                  {mkt === 'ALL' ? 'All Markets' : mkt}
                </button>
              );
            })}
          </div>
        </div>

        <ChartCanvas
          height={Math.max(210, regions.length * 26)}
          deps={[marketFilter]}
          ariaLabel="Region-wise delivery delay probability bar chart"
          buildConfig={(t) => ({
            type: 'bar',
            data: {
              labels: regions.map((r) => r.region),
              datasets: [
                {
                  label: 'Late Rate (%)',
                  data: regions.map((r) => Number((r.lateRate * 100).toFixed(1))),
                  backgroundColor: regions.map((r) =>
                    r.lateRate >= 0.56 ? t.blue : t.slate
                  ),
                  borderRadius: 3,
                  barThickness: 16,
                },
              ],
            },
            options: {
              indexAxis: 'y',
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    label: (ctx) => {
                      const row = regions[ctx.dataIndex];
                      return ` ${ctx.parsed.x}% late · ${row.market} (${row.orders.toLocaleString('en-US')} orders)`;
                    },
                  },
                },
              },
              scales: {
                x: {
                  min: 44,
                  max: 62,
                  grid: { color: t.grid },
                  ticks: {
                    color: t.textMuted,
                    callback: (v) => `${v}%`,
                    font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                  },
                },
                y: {
                  grid: { display: false },
                  ticks: {
                    color: t.text,
                    font: { family: "'Plus Jakarta Sans', sans-serif", size: 11.5 },
                  },
                },
              },
            },
          })}
        />
      </div>
    </div>
  );
};
