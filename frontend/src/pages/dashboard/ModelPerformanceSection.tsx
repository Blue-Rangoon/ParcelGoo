import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ChartCanvas } from '../../components/ChartCanvas';
import {
  fetchModelMetrics,
  ILLUSTRATIVE_CALIBRATION,
  type ModelMetricsResponse,
} from '../../services/api';

interface ModelPerformanceSectionProps {
  apiBaseUrl: string;
  apiConnected: boolean;
  onOpenApiModal: () => void;
}

const INCLUDED_FEATURES = [
  'Shipping Mode',
  'Order Region',
  'Market',
  'Product Category',
  'Customer Segment',
  'Payment Type',
  'Order Country',
  'Scheduled Shipping Days',
  'Quantity',
  'Product Price',
  'Discount Rate',
  'Order Hour (0–23)',
];

const EXCLUDED_LEAKAGE = [
  { name: 'Days for shipping (real)', reason: 'Only observable after parcel completes delivery' },
  { name: 'Delivery Status', reason: 'Direct label proxy recording actual delivery outcome' },
  { name: 'Shipping Date (actual)', reason: 'Reflects post-order carrier dispatch latency' },
  { name: 'Order Status (completed/canceled)', reason: 'Changes after initial shipment assessment' },
  { name: 'Late_delivery_risk', reason: 'Binary target variable Y — strictly held as label' },
];

export const ModelPerformanceSection: React.FC<ModelPerformanceSectionProps> = ({
  apiBaseUrl,
  apiConnected,
  onOpenApiModal,
}) => {
  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const data = await fetchModelMetrics(apiBaseUrl);
      setMetrics(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (apiConnected) {
      loadMetrics();
    } else {
      setMetrics(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBaseUrl, apiConnected]);

  const formatMetric = (val?: number | null, digits = 4): string => {
    if (typeof val === 'number' && !Number.isNaN(val)) return val.toFixed(digits);
    return 'Unavailable';
  };

  const hasLiveCalibration = Boolean(metrics?.calibration_bins && metrics.calibration_bins.length >= 2);

  const metricTiles = [
    {
      label: 'Model Algorithm',
      value: metrics?.model_name ?? 'HistGradientBoosting',
      sub: metrics?.calibration_method
        ? `Calibration: ${metrics.calibration_method}`
        : 'Calibrated gradient boosting',
      isUnavailable: false,
    },
    {
      label: 'Brier Score (Lower = Better)',
      value: formatMetric(metrics?.brier_score, 4),
      sub: typeof metrics?.brier_score === 'number'
        ? 'Live from model metadata'
        : 'Awaiting FastAPI /metrics',
      isUnavailable: typeof metrics?.brier_score !== 'number',
    },
    {
      label: 'ROC-AUC (Higher = Better)',
      value: formatMetric(metrics?.roc_auc, 4),
      sub: typeof metrics?.roc_auc === 'number'
        ? 'Time-based holdout score'
        : 'Awaiting FastAPI /metrics',
      isUnavailable: typeof metrics?.roc_auc !== 'number',
    },
    {
      label: 'Evaluation Strategy',
      value: metrics?.split_strategy ?? 'Time-Based Split',
      sub: metrics?.test_samples
        ? `${metrics.test_samples.toLocaleString('en-US')} holdout orders`
        : 'Chronological train / test',
      isUnavailable: false,
    },
  ];

  return (
    <div className="space-y-6 pg-fade-in">
      {/* Live model metrics section — never displays fabricated evaluation scores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-bold">Evaluated Model Metadata</h2>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Scores load strictly from FastAPI model metadata ({apiBaseUrl}/model-info or /metrics).
            Unavailable metrics are never estimated or made up.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadMetrics}
            disabled={loading}
            className="pg-btn pg-btn-secondary h-8.5 px-3 text-[12px]"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh Metadata
          </button>
          {!metrics && (
            <button
              type="button"
              onClick={onOpenApiModal}
              className="pg-btn pg-btn-ghost h-8.5 px-3 text-[12px] border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Database size={13} />
              Connect API
            </button>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricTiles.map((tile) => (
          <div key={tile.label} className="pg-card p-5">
            <div className="text-[12px] font-medium mb-2.5" style={{ color: 'var(--text-secondary)' }}>
              {tile.label}
            </div>
            <div
              className={`font-mono-data font-semibold leading-tight ${
                tile.isUnavailable ? 'text-[17px]' : 'text-[20px]'
              }`}
              style={{
                color: tile.isUnavailable ? 'var(--text-muted)' : 'var(--text-primary)',
              }}
            >
              {tile.value}
            </div>
            <div className="font-mono-data text-[11px] mt-2" style={{ color: 'var(--text-muted)' }}>
              {tile.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Calibration Curve + Probability Metrics Explanations */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 pg-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-[15px] font-bold">Reliability Curve (Probability Calibration)</h3>
                <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {hasLiveCalibration
                    ? 'Measured from active FastAPI backend validation split'
                    : 'Conceptual diagram comparing calibrated estimates to the ideal y = x line'}
                </p>
              </div>
              <span className="pg-tag-demo">
                {hasLiveCalibration ? 'Live Metrics' : 'Conceptual Reference'}
              </span>
            </div>

            <ChartCanvas
              height={260}
              deps={[hasLiveCalibration, metrics?.calibration_bins?.length ?? 0]}
              ariaLabel="Probability calibration reliability curve"
              buildConfig={(t) => {
                if (hasLiveCalibration && metrics?.calibration_bins) {
                  const bins = metrics.calibration_bins;
                  return {
                    type: 'line',
                    data: {
                      labels: bins.map((b) => b.predicted.toFixed(2)),
                      datasets: [
                        {
                          label: 'Ideal Calibration (y = x)',
                          data: bins.map((b) => b.predicted),
                          borderColor: t.textMuted,
                          borderDash: [5, 5],
                          borderWidth: 1.5,
                          pointRadius: 0,
                        },
                        {
                          label: 'HistGradientBoosting (Calibrated)',
                          data: bins.map((b) => b.observed),
                          borderColor: t.blue,
                          borderWidth: 2.5,
                          pointRadius: 4,
                          pointBackgroundColor: t.blue,
                        },
                      ],
                    },
                    options: {
                      plugins: { legend: { position: 'bottom' } },
                      scales: {
                        x: {
                          grid: { color: t.grid },
                          ticks: { color: t.textMuted, font: { family: "'JetBrains Mono', monospace", size: 10.5 } },
                        },
                        y: {
                          min: 0,
                          max: 1,
                          grid: { color: t.grid },
                          ticks: { color: t.textMuted, font: { family: "'JetBrains Mono', monospace", size: 10.5 } },
                        },
                      },
                    },
                  };
                }

                return {
                  type: 'line',
                  data: {
                    labels: ILLUSTRATIVE_CALIBRATION.bins.map((b) => b.toFixed(2)),
                    datasets: [
                      {
                        label: 'Ideal (y = x)',
                        data: ILLUSTRATIVE_CALIBRATION.perfect,
                        borderColor: t.textMuted,
                        borderDash: [5, 5],
                        borderWidth: 1.5,
                        pointRadius: 0,
                      },
                      {
                        label: 'Uncalibrated (example)',
                        data: ILLUSTRATIVE_CALIBRATION.uncalibrated,
                        borderColor: t.rose,
                        borderWidth: 1.75,
                        pointRadius: 3,
                        pointBackgroundColor: t.rose,
                        tension: 0.2,
                      },
                      {
                        label: 'Calibrated (example)',
                        data: ILLUSTRATIVE_CALIBRATION.calibrated,
                        borderColor: t.blue,
                        borderWidth: 2.4,
                        pointRadius: 3.5,
                        pointBackgroundColor: t.blue,
                        tension: 0.15,
                      },
                    ],
                  },
                  options: {
                    plugins: { legend: { position: 'bottom' } },
                    scales: {
                      x: {
                        title: {
                          display: true,
                          text: 'Mean Predicted P(Late)',
                          color: t.textMuted,
                          font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                        },
                        grid: { color: t.grid },
                        ticks: { color: t.textMuted, font: { family: "'JetBrains Mono', monospace", size: 10.5 } },
                      },
                      y: {
                        min: 0,
                        max: 1,
                        title: {
                          display: true,
                          text: 'Observed Frequency',
                          color: t.textMuted,
                          font: { family: "'JetBrains Mono', monospace", size: 10.5 },
                        },
                        grid: { color: t.grid },
                        ticks: { color: t.textMuted, stepSize: 0.2, font: { family: "'JetBrains Mono', monospace", size: 10.5 } },
                      },
                    },
                  },
                };
              }}
            />
          </div>

          <p className="text-[11.5px] mt-3 pt-3 border-t leading-[1.5]" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}>
            {hasLiveCalibration
              ? 'Values retrieved directly from the backend model evaluation report.'
              : 'Illustrative diagram only — connect the backend with validation bin data to render actual experiment curves.'}
          </p>
        </div>

        {/* Plain-language Statistical Concepts */}
        <div className="lg:col-span-6 space-y-3.5">
          {[
            {
              title: 'HistGradientBoosting Classifier',
              badge: 'Model',
              body: 'A histogram-based gradient boosted decision tree ensemble built for structured tabular records. It captures non-linear interactions across shipping modes, order regions, timing, and pricing efficiently.',
            },
            {
              title: 'Probability Calibration',
              badge: 'Reliability',
              body: 'Aligns raw model scores with observed delay frequencies using calibration (such as Platt sigmoid or isotonic fitting). When calibrated, out of 100 orders predicted at 0.70, roughly 70 actually arrive late.',
            },
            {
              title: 'Brier Score',
              badge: 'BS = 1/N Σ(pᵢ − yᵢ)²',
              body: 'A strictly proper scoring rule comparing predicted probability pᵢ against actual binary outcome yᵢ ∈ {0, 1}. Values span 0 (perfect) to 1; 0.25 represents an uninformative 50/50 baseline. Lower values confirm better accuracy and calibration.',
            },
            {
              title: 'ROC-AUC Score',
              badge: 'Discrimination',
              body: 'Area under the Receiver Operating Characteristic curve. Measures ranking separation across all cutoffs: 0.50 equals random ordering, and values toward 1.00 reflect strong discrimination between late and on-time orders.',
            },
          ].map((c) => (
            <div key={c.title} className="pg-card p-4 sm:p-4.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <h4 className="text-[14px] font-bold">{c.title}</h4>
                <span
                  className="font-mono-data text-[10.5px] px-2 py-0.5 rounded-[4px]"
                  style={{ backgroundColor: 'var(--brand-blue-soft)', color: 'var(--brand-blue-accent)' }}
                >
                  {c.badge}
                </span>
              </div>
              <p className="text-[12.5px] leading-[1.6]" style={{ color: 'var(--text-secondary)' }}>
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Time-Based Train/Test Split Diagram */}
      <div className="pg-card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-[15px] font-bold">Time-Based Train / Validation / Test Evaluation</h3>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Orders are sorted chronologically rather than shuffled randomly, ensuring the test set
            strictly represents future deliveries unseen during fitting and calibration.
          </p>
        </div>

        <div className="grid sm:grid-cols-12 gap-2 text-[12.5px]">
          <div
            className="sm:col-span-7 p-4 rounded-[7px] border"
            style={{ backgroundColor: 'var(--brand-blue-soft)', borderColor: 'var(--brand-blue-border)' }}
          >
            <div className="font-mono-data text-[11px] font-semibold uppercase" style={{ color: 'var(--brand-blue-accent)' }}>
              1. Training Window (Earliest Orders)
            </div>
            <p className="text-[12px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              Fit HistGradientBoosting trees strictly on historical outcomes before the cutoff date.
            </p>
          </div>
          <div
            className="sm:col-span-2 p-4 rounded-[7px] border"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="font-mono-data text-[11px] font-semibold uppercase" style={{ color: 'var(--text-primary)' }}>
              2. Calibration
            </div>
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
              Probability mapping fit
            </p>
          </div>
          <div
            className="sm:col-span-3 p-4 rounded-[7px] border"
            style={{ backgroundColor: 'var(--brand-lime-soft)', borderColor: 'var(--brand-lime-border)' }}
          >
            <div className="font-mono-data text-[11px] font-semibold uppercase" style={{ color: 'var(--brand-lime-text)' }}>
              3. Future Test Split
            </div>
            <p className="text-[11.5px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              Evaluate Brier Score &amp; ROC-AUC out of time
            </p>
          </div>
        </div>
      </div>

      {/* Leakage Prevention Audit */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="pg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="w-6 h-6 rounded-[5px] inline-flex items-center justify-center"
              style={{ backgroundColor: 'var(--risk-low-bg)', color: 'var(--risk-low-text)' }}
            >
              <Check size={14} strokeWidth={2.5} />
            </span>
            <h3 className="text-[14.5px] font-bold">Included Pre-Shipment Features (12)</h3>
          </div>
          <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>
            Strictly known at the exact timestamp an order is placed—valid for prediction prior to carrier handoff.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {INCLUDED_FEATURES.map((f) => (
              <div
                key={f}
                className="px-3 py-2 rounded-[6px] border text-[12px] font-medium"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                {f}
              </div>
            ))}
          </div>
        </div>

        <div className="pg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="w-6 h-6 rounded-[5px] inline-flex items-center justify-center"
              style={{ backgroundColor: 'var(--risk-high-bg)', color: 'var(--risk-high-text)' }}
            >
              <ShieldAlert size={14} />
            </span>
            <h3 className="text-[14.5px] font-bold">Excluded Post-Shipment Leakage</h3>
          </div>
          <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>
            Removed before training so the model cannot cheat using attributes created after the order ships.
          </p>
          <div className="space-y-2">
            {EXCLUDED_LEAKAGE.map((item) => (
              <div
                key={item.name}
                className="flex items-start gap-2.5 px-3 py-2 rounded-[6px] border text-[12px]"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <X size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--risk-high-text)' }} />
                <div>
                  <span className="font-mono-data font-medium">{item.name}</span>
                  <span className="block text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                    {item.reason}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
