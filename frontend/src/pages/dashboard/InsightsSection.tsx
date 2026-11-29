import React, { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { ChartCanvas } from '../../components/ChartCanvas';
import type { DatasetAnalytics } from '../../services/api';

interface InsightsSectionProps {
  analytics: DatasetAnalytics | null;
  analyticsLoading: boolean;
  analyticsError: string | null;
}

export const InsightsSection: React.FC<InsightsSectionProps> = ({
  analytics,
  analyticsLoading,
  analyticsError,
}) => {
  const [marketFilter, setMarketFilter] = useState<string>('ALL');
  const [trendView, setTrendView] = useState<'rate' | 'volume'>('rate');

  const markets = useMemo(
    () => [...new Set((analytics?.regions ?? []).map((region) => region.market))].sort(),
    [analytics]
  );
  const regions = useMemo(() => {
    const list = (analytics?.regions ?? []).filter(
      (region) => marketFilter === 'ALL' || region.market === marketFilter
    );
    return [...list].sort((a, b) => b.late_rate - a.late_rate);
  }, [analytics, marketFilter]);

  if (!analytics) {
    return (
      <div className="pg-card p-8 text-center pg-fade-in">
        <Info size={20} className="mx-auto mb-2" style={{ color: 'var(--brand-blue-accent)' }} />
        <h2 className="font-semibold">{analyticsLoading ? 'Loading live insights…' : 'Insights unavailable'}</h2>
        <p className="text-[13px] mt-1" style={{ color: 'var(--text-muted)' }}>
          {analyticsLoading
            ? 'Calculating statistics from the configured dataset.'
            : analyticsError ?? 'Connect to FastAPI to view dataset-backed charts.'}
        </p>
      </div>
    );
  }

  const latePct = Number((analytics.overall_late_rate * 100).toFixed(1));
  const onTimePct = Number(((analytics.on_time_orders / analytics.total_orders) * 100).toFixed(1));
  const minRegionRate = Math.floor(Math.min(...regions.map((region) => region.late_rate * 100)) / 5) * 5;
  const maxRegionRate = Math.ceil(Math.max(...regions.map((region) => region.late_rate * 100)) / 5) * 5;

  return (
    <div className="space-y-6 pg-fade-in">
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-[8px] border text-[13px]"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
      >
        <div className="flex items-center gap-2.5">
          <Info size={15} className="shrink-0" style={{ color: 'var(--brand-blue-accent)' }} />
          <span>
            <strong style={{ color: 'var(--text-primary)' }}>Observed dataset results</strong> · conditional and distribution
            statistics are calculated from the source orders, not the notebook’s embedded synthetic sample.
          </span>
        </div>
        <span className="pg-tag-demo">{analytics.dataset_name} · n={analytics.total_orders.toLocaleString('en-US')}</span>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 pg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[15.5px] font-bold">
                {trendView === 'rate' ? 'Observed Monthly Late-Delivery Rate' : 'Monthly Order Volume'}
              </h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Aggregated by order month using the historical late-delivery label
              </p>
            </div>
            <div className="inline-flex rounded-[6px] p-0.5 border text-[12px]" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }} role="group" aria-label="Toggle monthly metric">
              {(['rate', 'volume'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setTrendView(view)}
                  className="px-2.5 py-1 rounded-[4px] font-medium border-0 cursor-pointer"
                  style={{
                    backgroundColor: trendView === view ? 'var(--bg-surface)' : 'transparent',
                    color: trendView === view ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {view === 'rate' ? 'Delay Rate %' : 'Order Volume'}
                </button>
              ))}
            </div>
          </div>
          <ChartCanvas
            height={255}
            deps={[analytics, trendView]}
            ariaLabel={trendView === 'rate' ? 'Historical monthly observed late-delivery rate' : 'Historical monthly order volume'}
            buildConfig={(t) => ({
              type: trendView === 'rate' ? 'line' : 'bar',
              data: {
                labels: analytics.monthly_trend.map((month) => month.month),
                datasets: [{
                  label: trendView === 'rate' ? 'Late rate (%)' : 'Orders',
                  data: analytics.monthly_trend.map((month) => trendView === 'rate' ? month.late_rate : month.orders),
                  borderColor: t.blue,
                  backgroundColor: trendView === 'rate' ? t.blueSoft : t.blueFill,
                  borderWidth: 2,
                  pointRadius: trendView === 'rate' ? 2.5 : 0,
                  fill: trendView === 'rate',
                  tension: 0.2,
                  borderRadius: trendView === 'volume' ? 3 : undefined,
                }],
              },
              options: {
                plugins: { legend: { display: false } },
                scales: {
                  x: { grid: { display: false }, ticks: { color: t.textMuted, maxTicksLimit: 12 } },
                  y: {
                    beginAtZero: trendView === 'volume',
                    grid: { color: t.grid },
                    ticks: {
                      color: t.textMuted,
                      callback: (v) => trendView === 'rate' ? `${v}%` : Number(v).toLocaleString('en-US'),
                    },
                  },
                },
              },
            })}
          />
        </div>

        <div className="lg:col-span-4 pg-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold">Observed Outcome Share</h2>
            <p className="text-[12.5px] mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>Empirical P(Late) and its complement</p>
          </div>
          <div className="relative">
            <ChartCanvas
              height={200}
              deps={[analytics]}
              ariaLabel={`Observed outcomes: ${latePct}% late and ${onTimePct}% on-time`}
              buildConfig={(t) => ({
                type: 'doughnut',
                data: {
                  labels: ['Late', 'On-time'],
                  datasets: [{ data: [latePct, onTimePct], backgroundColor: [t.blue, t.lime], borderColor: t.surface, borderWidth: 3 }],
                },
                options: { cutout: '70%', plugins: { legend: { display: false } } },
              })}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-data text-[24px] font-semibold leading-none">{latePct}%</span>
              <span className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>P(Late)</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-4 mt-4 border-t text-[12.5px]" style={{ borderColor: 'var(--border-subtle)' }}>
            <div><div className="font-mono-data font-semibold">{analytics.late_orders.toLocaleString('en-US')}</div><div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Late · {latePct}%</div></div>
            <div><div className="font-mono-data font-semibold">{analytics.on_time_orders.toLocaleString('en-US')}</div><div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>On-time · {onTimePct}%</div></div>
          </div>
        </div>
      </div>

      <div className="pg-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-[15.5px] font-bold">Conditional Probability &amp; Bayes’ Theorem by Shipping Mode</h2>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            P(Late | Mode) = late orders in mode / all orders in mode · P(Mode | Late) = late orders in mode / all late orders
          </p>
        </div>
        <ChartCanvas
          height={270}
          deps={[analytics]}
          ariaLabel="Conditional late probability and Bayesian posterior share by shipping mode"
          buildConfig={(t) => ({
            type: 'bar',
            data: {
              labels: analytics.shipping_modes.map((mode) => mode.mode),
              datasets: [
                { label: 'P(Late | Mode) %', data: analytics.shipping_modes.map((mode) => mode.late_rate * 100), backgroundColor: t.blueFill, borderRadius: 4 },
                { label: 'P(Mode | Late) %', data: analytics.shipping_modes.map((mode) => mode.posterior_share * 100), backgroundColor: t.teal, borderRadius: 4 },
              ],
            },
            options: {
              plugins: { legend: { position: 'top', align: 'end' } },
              scales: {
                x: { grid: { display: false }, ticks: { color: t.textMuted } },
                y: { min: 0, max: 100, grid: { color: t.grid }, ticks: { color: t.textMuted, callback: (v) => `${v}%` } },
              },
            },
          })}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="pg-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-bold">Product Category Delay Rate</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Highest observed late shares (up to 12 categories)</p>
          </div>
          <ChartCanvas
            height={Math.max(240, analytics.categories.length * 25)}
            deps={[analytics]}
            ariaLabel="Observed delivery delay rate by product category"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: analytics.categories.map((row) => row.category),
                datasets: [{ label: 'Late rate (%)', data: analytics.categories.map((row) => row.late_rate * 100), backgroundColor: t.blueFill, borderRadius: 3, barThickness: 15 }],
              },
              options: {
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                  x: { beginAtZero: true, max: 100, grid: { color: t.grid }, ticks: { color: t.textMuted, callback: (v) => `${v}%` } },
                  y: { grid: { display: false }, ticks: { color: t.text } },
                },
              },
            })}
          />
        </div>

        <div className="pg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15.5px] font-bold">Region-Wise Delivery Performance</h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Filter the empirical late rate by market</p>
            </div>
            <select className="pg-input w-auto text-[12px]" value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)} aria-label="Filter regions by market">
              <option value="ALL">All markets</option>
              {markets.map((market) => <option key={market} value={market}>{market}</option>)}
            </select>
          </div>
          <ChartCanvas
            height={Math.max(230, regions.length * 25)}
            deps={[analytics, marketFilter]}
            ariaLabel={`Observed late rate for ${regions.length} regions`}
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: regions.map((row) => row.region),
                datasets: [{
                  label: 'Late rate (%)',
                  data: regions.map((row) => Number((row.late_rate * 100).toFixed(1))),
                  backgroundColor: regions.map((row) => row.late_rate >= analytics.overall_late_rate ? t.blue : t.teal),
                  borderRadius: 3,
                  barThickness: 14,
                }],
              },
              options: {
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                  x: { min: Math.max(0, minRegionRate - 5), max: Math.min(100, maxRegionRate + 5), grid: { color: t.grid }, ticks: { color: t.textMuted, callback: (v) => `${v}%` } },
                  y: { grid: { display: false }, ticks: { color: t.text } },
                },
              },
            })}
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="pg-card p-5 sm:p-6">
          <h2 className="text-[15.5px] font-bold">Binomial Batch Delay Forecast</h2>
          <p className="text-[12.5px] mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>
            n={analytics.binomial.trials}, p=P(Late)={analytics.binomial.p_delay.toFixed(3)} · assumes independent orders
          </p>
          <div className="grid grid-cols-3 gap-2 mb-3 text-center text-[11px]">
            <div className="rounded border p-2" style={{ borderColor: 'var(--border-subtle)' }}>Mean {analytics.binomial.mean.toFixed(2)}</div>
            <div className="rounded border p-2" style={{ borderColor: 'var(--border-subtle)' }}>SD {analytics.binomial.std_dev.toFixed(2)}</div>
            <div className="rounded border p-2" style={{ borderColor: 'var(--border-subtle)' }}>P(X≥3) {(analytics.binomial.prob_at_least_3 * 100).toFixed(1)}%</div>
          </div>
          <ChartCanvas
            height={230}
            deps={[analytics]}
            ariaLabel="Binomial probability mass function for delayed orders in a batch of ten"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: analytics.binomial.pmf.map((item) => item.x),
                datasets: [{ label: 'P(X = x)', data: analytics.binomial.pmf.map((item) => item.probability * 100), backgroundColor: t.blueFill, borderRadius: 3 }],
              },
              options: {
                plugins: { legend: { display: false } },
                scales: {
                  x: { title: { display: true, text: 'Delayed orders in batch (x)', color: t.textMuted }, grid: { display: false }, ticks: { color: t.textMuted } },
                  y: { beginAtZero: true, title: { display: true, text: 'Probability (%)', color: t.textMuted }, grid: { color: t.grid }, ticks: { color: t.textMuted, callback: (v) => `${v}%` } },
                },
              },
            })}
          />
        </div>

        <div className="pg-card p-5 sm:p-6">
          <h2 className="text-[15.5px] font-bold">Poisson Daily Delay Counts</h2>
          <p className="text-[12.5px] mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>
            λ={analytics.poisson.lambda.toFixed(2)} observed late orders per calendar day · Poisson approximation
          </p>
          <ChartCanvas
            height={230}
            deps={[analytics]}
            ariaLabel="Poisson probability mass function for daily delayed order counts"
            buildConfig={(t) => ({
              type: 'bar',
              data: {
                labels: analytics.poisson.pmf.map((item) => item.x),
                datasets: [{ label: 'P(X = x)', data: analytics.poisson.pmf.map((item) => item.probability * 100), backgroundColor: t.teal, borderRadius: 2 }],
              },
              options: {
                plugins: { legend: { display: false } },
                scales: {
                  x: { title: { display: true, text: 'Late orders per day (x)', color: t.textMuted }, grid: { display: false }, ticks: { color: t.textMuted, maxTicksLimit: 15 } },
                  y: { beginAtZero: true, title: { display: true, text: 'Probability (%)', color: t.textMuted }, grid: { color: t.grid }, ticks: { color: t.textMuted, callback: (v) => `${v}%` } },
                },
              },
            })}
          />
        </div>
      </div>

      <div className="pg-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-[15.5px] font-bold">Descriptive Statistics &amp; Dispersion</h2>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Sample variance and standard deviation; quartiles use the empirical distribution
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b font-mono-data text-[10px] uppercase" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                {['Feature', 'n', 'Mean', 'Median', 'Variance', 'Std. dev.', 'Q1', 'Q3', 'IQR', 'Skew'].map((label) => <th key={label} className="py-2 px-2 font-medium whitespace-nowrap">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {analytics.descriptive_statistics.map((row) => (
                <tr key={row.feature} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="py-2.5 px-2 font-medium whitespace-nowrap">{row.feature}</td>
                  <td className="py-2.5 px-2 font-mono-data">{row.count.toLocaleString('en-US')}</td>
                  {[row.mean, row.median, row.variance, row.std_dev, row.q1, row.q3, row.iqr].map((value, index) => <td key={index} className="py-2.5 px-2 font-mono-data">{value.toFixed(3)}</td>)}
                  <td className="py-2.5 px-2 font-mono-data">{row.skewness === null ? '—' : row.skewness.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11.5px] mt-4 leading-[1.5]" style={{ color: 'var(--text-muted)' }}>{analytics.methodology}</p>
      </div>
    </div>
  );
};
