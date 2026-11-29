import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Loader2,
  RotateCcw,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import {
  classifyRisk,
  computeIllustrativePreview,
  CUSTOMER_SEGMENTS,
  DEFAULT_PREDICTION_INPUT,
  DEFAULT_SCHEDULED_DAYS,
  MARKETS,
  ORDER_COUNTRIES,
  ORDER_REGIONS,
  PAYMENT_TYPES,
  PRODUCT_CATEGORIES,
  requestPrediction,
  SHIPPING_MODES,
  type PredictionInput,
  type PredictionResponse,
} from '../../services/api';

interface PredictionSectionProps {
  apiBaseUrl: string;
  apiConnected: boolean;
  onOpenApiModal: () => void;
}

const PRESETS: Array<{ label: string; values: PredictionInput }> = [
  {
    label: 'Standard · Europe',
    values: { ...DEFAULT_PREDICTION_INPUT },
  },
  {
    label: 'First Class · South Asia',
    values: {
      shipping_mode: 'First Class',
      order_region: 'South Asia',
      market: 'Pacific Asia',
      product_category: 'Electronics',
      customer_segment: 'Corporate',
      payment_type: 'TRANSFER',
      order_country: 'India',
      scheduled_shipping_days: 1,
      quantity: 2,
      product_price: 249.99,
      discount_rate: 0.1,
      order_hour: 20,
    },
  },
  {
    label: 'Same Day · USCA',
    values: {
      shipping_mode: 'Same Day',
      order_region: 'East of USA',
      market: 'USCA',
      product_category: "Women's Apparel",
      customer_segment: 'Home Office',
      payment_type: 'DEBIT',
      order_country: 'United States',
      scheduled_shipping_days: 0,
      quantity: 1,
      product_price: 75.0,
      discount_rate: 0.02,
      order_hour: 10,
    },
  },
];

export const PredictionSection: React.FC<PredictionSectionProps> = ({
  apiBaseUrl,
  apiConnected,
  onOpenApiModal,
}) => {
  const [form, setForm] = useState<PredictionInput>({ ...DEFAULT_PREDICTION_INPUT });
  const [errors, setErrors] = useState<Partial<Record<keyof PredictionInput, string>>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [showPayload, setShowPayload] = useState(false);

  const updateField = <K extends keyof PredictionInput>(key: K, value: PredictionInput[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // Synchronize conventional scheduled shipping days when shipping mode changes
      if (key === 'shipping_mode' && typeof value === 'string') {
        const suggested = DEFAULT_SCHEDULED_DAYS[value];
        if (suggested !== undefined) {
          next.scheduled_shipping_days = suggested;
        }
      }
      return next;
    });
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof PredictionInput, string>> = {};
    if (
      Number.isNaN(form.scheduled_shipping_days) ||
      form.scheduled_shipping_days < 0 ||
      form.scheduled_shipping_days > 14 ||
      !Number.isInteger(form.scheduled_shipping_days)
    ) {
      next.scheduled_shipping_days = 'Enter a whole number from 0 to 14 days.';
    }
    if (
      Number.isNaN(form.quantity) ||
      form.quantity < 1 ||
      form.quantity > 100 ||
      !Number.isInteger(form.quantity)
    ) {
      next.quantity = 'Enter an integer quantity (1–100).';
    }
    if (Number.isNaN(form.product_price) || form.product_price <= 0 || form.product_price > 100000) {
      next.product_price = 'Enter a valid price above $0.';
    }
    if (Number.isNaN(form.discount_rate) || form.discount_rate < 0 || form.discount_rate > 1) {
      next.discount_rate = 'Discount rate must be between 0.00 and 1.00.';
    }
    if (
      Number.isNaN(form.order_hour) ||
      form.order_hour < 0 ||
      form.order_hour > 23 ||
      !Number.isInteger(form.order_hour)
    ) {
      next.order_hour = 'Order hour must be an integer between 0 and 23.';
    }
    if (!form.order_country.trim()) {
      next.order_country = 'Select or enter a valid order country.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const response = await requestPrediction(form, apiBaseUrl);
      setResult(response);
    } catch (err) {
      setResult(null);
      setApiError(err instanceof Error ? err.message : 'Unable to complete prediction request.');
    } finally {
      setLoading(false);
    }
  };

  const handleIllustrativePreview = () => {
    setApiError(null);
    if (!validate()) return;
    setResult(computeIllustrativePreview(form));
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_PREDICTION_INPUT });
    setErrors({});
    setApiError(null);
    setResult(null);
  };

  const latePct = result ? result.late_probability * 100 : 0;
  const onTimePct = result ? result.on_time_probability * 100 : 0;
  const resolvedRisk = result
    ? (result.risk_level ?? classifyRisk(result.late_probability))
    : null;

  const isLow = resolvedRisk?.toLowerCase().includes('low');
  const isHigh = resolvedRisk?.toLowerCase().includes('high');

  const gaugeColor = isLow
    ? 'var(--risk-low-bar)'
    : isHigh
      ? 'var(--risk-high-bar)'
      : 'var(--risk-mod-bar)';

  const badgeStyle: React.CSSProperties = isLow
    ? {
        color: 'var(--risk-low-text)',
        backgroundColor: 'var(--risk-low-bg)',
        borderColor: 'var(--risk-low-border)',
      }
    : isHigh
      ? {
          color: 'var(--risk-high-text)',
          backgroundColor: 'var(--risk-high-bg)',
          borderColor: 'var(--risk-high-border)',
        }
      : {
          color: 'var(--risk-mod-text)',
          backgroundColor: 'var(--risk-mod-bg)',
          borderColor: 'var(--risk-mod-border)',
        };

  // Semi-arc gauge geometry
  const radius = 78;
  const semiCircumference = Math.PI * radius;
  const strokeDashoffset = result
    ? semiCircumference * (1 - Math.min(1, Math.max(0, result.late_probability)))
    : semiCircumference;

  return (
    <div className="space-y-5 pg-fade-in">
      {/* Header strip + preset buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-data text-[11px] uppercase tracking-[0.06em]" style={{ color: 'var(--text-muted)' }}>
            Presets:
          </span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setForm({ ...preset.values });
                setErrors({});
                setApiError(null);
              }}
              className="px-2.5 py-1.5 rounded-[6px] text-[12px] font-medium border cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPayload((v) => !v)}
            className="pg-btn pg-btn-secondary h-8.5 px-3 text-[12px]"
          >
            <Code2 size={14} />
            {showPayload ? 'Hide Payload' : 'JSON Schema'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="pg-btn pg-btn-ghost h-8.5 px-2.5 text-[12px]"
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>
      </div>

      {/* Collapsible FastAPI request JSON view */}
      {showPayload && (
        <div
          className="pg-card p-4 border"
          style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-data text-[11.5px] font-semibold" style={{ color: 'var(--brand-blue-accent)' }}>
              POST {apiBaseUrl}/api/predict
            </span>
            <span className="font-mono-data text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
              12 supported pre-shipment features
            </span>
          </div>
          <pre
            className="font-mono-data text-[11.5px] leading-[1.6] overflow-x-auto m-0"
            style={{ color: 'var(--text-primary)' }}
          >
            {JSON.stringify(form, null, 2)}
          </pre>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Form Card (7 cols) */}
        <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 pg-card p-5 sm:p-6 space-y-6">
          {/* Group 1: Shipping & Location */}
          <div>
            <h2
              className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.07em] pb-2.5 mb-4 border-b"
              style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
            >
              01 / Fulfillment &amp; Destination
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="f-mode" className="block text-[12.5px] font-semibold mb-1.5">
                  Shipping Mode
                </label>
                <select
                  id="f-mode"
                  className="pg-input"
                  value={form.shipping_mode}
                  onChange={(e) => updateField('shipping_mode', e.target.value)}
                >
                  {SHIPPING_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-market" className="block text-[12.5px] font-semibold mb-1.5">
                  Market
                </label>
                <select
                  id="f-market"
                  className="pg-input"
                  value={form.market}
                  onChange={(e) => updateField('market', e.target.value)}
                >
                  {MARKETS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-region" className="block text-[12.5px] font-semibold mb-1.5">
                  Order Region
                </label>
                <select
                  id="f-region"
                  className="pg-input"
                  value={form.order_region}
                  onChange={(e) => updateField('order_region', e.target.value)}
                >
                  {ORDER_REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-country" className="block text-[12.5px] font-semibold mb-1.5">
                  Order Country
                </label>
                <select
                  id="f-country"
                  className={`pg-input ${errors.order_country ? 'pg-input-error' : ''}`}
                  value={form.order_country}
                  onChange={(e) => updateField('order_country', e.target.value)}
                >
                  {ORDER_COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Group 2: Product & Customer */}
          <div>
            <h2
              className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.07em] pb-2.5 mb-4 border-b"
              style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
            >
              02 / Order &amp; Buyer Attributes
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="f-category" className="block text-[12.5px] font-semibold mb-1.5">
                  Product Category
                </label>
                <select
                  id="f-category"
                  className="pg-input"
                  value={form.product_category}
                  onChange={(e) => updateField('product_category', e.target.value)}
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-segment" className="block text-[12.5px] font-semibold mb-1.5">
                  Customer Segment
                </label>
                <select
                  id="f-segment"
                  className="pg-input"
                  value={form.customer_segment}
                  onChange={(e) => updateField('customer_segment', e.target.value)}
                >
                  {CUSTOMER_SEGMENTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-payment" className="block text-[12.5px] font-semibold mb-1.5">
                  Payment Type
                </label>
                <select
                  id="f-payment"
                  className="pg-input"
                  value={form.payment_type}
                  onChange={(e) => updateField('payment_type', e.target.value)}
                >
                  {PAYMENT_TYPES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Group 3: Numeric Specifications */}
          <div>
            <h2
              className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.07em] pb-2.5 mb-4 border-b"
              style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
            >
              03 / Schedule &amp; Pricing Values
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="f-days" className="block text-[12.5px] font-semibold mb-1.5">
                  Scheduled Shipping Days
                </label>
                <input
                  id="f-days"
                  type="number"
                  min={0}
                  max={14}
                  step={1}
                  className={`pg-input font-mono-data ${errors.scheduled_shipping_days ? 'pg-input-error' : ''}`}
                  value={form.scheduled_shipping_days}
                  onChange={(e) => updateField('scheduled_shipping_days', Number(e.target.value))}
                />
                {errors.scheduled_shipping_days && (
                  <p className="text-[11.5px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
                    {errors.scheduled_shipping_days}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="f-qty" className="block text-[12.5px] font-semibold mb-1.5">
                  Quantity
                </label>
                <input
                  id="f-qty"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  className={`pg-input font-mono-data ${errors.quantity ? 'pg-input-error' : ''}`}
                  value={form.quantity}
                  onChange={(e) => updateField('quantity', Number(e.target.value))}
                />
                {errors.quantity && (
                  <p className="text-[11.5px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
                    {errors.quantity}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="f-price" className="block text-[12.5px] font-semibold mb-1.5">
                  Product Price (USD)
                </label>
                <input
                  id="f-price"
                  type="number"
                  min={0.01}
                  step={0.01}
                  className={`pg-input font-mono-data ${errors.product_price ? 'pg-input-error' : ''}`}
                  value={form.product_price}
                  onChange={(e) => updateField('product_price', Number(e.target.value))}
                />
                {errors.product_price && (
                  <p className="text-[11.5px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
                    {errors.product_price}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="f-discount" className="block text-[12.5px] font-semibold mb-1.5">
                  Discount Rate (0–1)
                </label>
                <input
                  id="f-discount"
                  type="number"
                  min={0}
                  max={1}
                  step={0.01}
                  className={`pg-input font-mono-data ${errors.discount_rate ? 'pg-input-error' : ''}`}
                  value={form.discount_rate}
                  onChange={(e) => updateField('discount_rate', Number(e.target.value))}
                />
                {errors.discount_rate && (
                  <p className="text-[11.5px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
                    {errors.discount_rate}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="f-hour" className="block text-[12.5px] font-semibold mb-1.5">
                  Order Hour (0–23)
                </label>
                <input
                  id="f-hour"
                  type="number"
                  min={0}
                  max={23}
                  step={1}
                  className={`pg-input font-mono-data ${errors.order_hour ? 'pg-input-error' : ''}`}
                  value={form.order_hour}
                  onChange={(e) => updateField('order_hour', Number(e.target.value))}
                />
                {errors.order_hour && (
                  <p className="text-[11.5px] mt-1" style={{ color: 'var(--risk-high-text)' }}>
                    {errors.order_hour}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Submit bar */}
          <div
            className="pt-4 border-t flex flex-wrap items-center gap-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="submit"
              disabled={loading}
              className="pg-btn pg-btn-primary h-10.5 px-5"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Requesting Prediction…
                </>
              ) : (
                <>
                  <Send size={14} />
                  Predict via FastAPI
                </>
              )}
            </button>

            {!apiConnected && (
              <button
                type="button"
                onClick={handleIllustrativePreview}
                disabled={loading}
                className="pg-btn pg-btn-secondary h-10.5 px-4 text-[13px]"
                title="Displays a non-live heuristic demo calculation for UI preview while FastAPI is offline"
              >
                Preview Demo Output
              </button>
            )}
          </div>
        </form>

        {/* Results Panel (5 cols) */}
        <div className="lg:col-span-5 pg-card p-5 sm:p-6 lg:sticky lg:top-[84px]">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="text-[15.5px] font-bold">Prediction Result</h2>
            {result && (
              <span
                className="font-mono-data text-[10.5px] font-medium px-2 py-0.5 rounded-[5px] border"
                style={
                  result.source === 'fastapi'
                    ? {
                        color: 'var(--risk-low-text)',
                        backgroundColor: 'var(--risk-low-bg)',
                        borderColor: 'var(--risk-low-border)',
                      }
                    : {
                        color: 'var(--risk-mod-text)',
                        backgroundColor: 'var(--risk-mod-bg)',
                        borderColor: 'var(--risk-mod-border)',
                      }
                }
              >
                {result.source === 'fastapi' ? 'Live FastAPI' : 'Non-Live Demo'}
              </span>
            )}
          </div>

          {/* Loading state */}
          {loading && (
            <div className="py-14 text-center space-y-3" role="status">
              <Loader2 size={28} className="animate-spin mx-auto" style={{ color: 'var(--brand-blue-accent)' }} />
              <p className="text-[13.5px] font-medium">Sending order features to FastAPI…</p>
              <p className="font-mono-data text-[11px]" style={{ color: 'var(--text-muted)' }}>
                POST {apiBaseUrl}/api/predict
              </p>
            </div>
          )}

          {/* Error state (no fabricated prediction!) */}
          {!loading && apiError && (
            <div className="space-y-4">
              <div
                role="alert"
                className="p-4 rounded-[8px] border space-y-2"
                style={{
                  backgroundColor: 'var(--risk-high-bg)',
                  borderColor: 'var(--risk-high-border)',
                  color: 'var(--risk-high-text)',
                }}
              >
                <div className="flex items-center gap-2 font-semibold text-[13.5px]">
                  <AlertTriangle size={16} />
                  <span>No Backend Prediction Received</span>
                </div>
                <p className="text-[12.5px] leading-[1.55]">{apiError}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenApiModal}
                  className="pg-btn pg-btn-secondary h-9 px-3.5 text-[12.5px]"
                >
                  Check API Settings
                </button>
                <button
                  type="button"
                  onClick={handleIllustrativePreview}
                  className="pg-btn pg-btn-ghost h-9 px-3.5 text-[12.5px] border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Inspect UI Demo Mode
                </button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!loading && !apiError && !result && (
            <div className="py-10 text-center space-y-3">
              <span
                className="w-11 h-11 rounded-[9px] mx-auto inline-flex items-center justify-center border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <SlidersHorizontal size={19} />
              </span>
              <div className="max-w-[290px] mx-auto">
                <p className="text-[14px] font-semibold">Ready for probability scoring</p>
                <p className="text-[12.5px] mt-1 leading-[1.55]" style={{ color: 'var(--text-muted)' }}>
                  Enter the 12 pre-shipment order inputs and select{' '}
                  <strong>Predict via FastAPI</strong> to request calibrated probabilities from{' '}
                  <span className="font-mono-data">{apiBaseUrl}</span>.
                </p>
              </div>
            </div>
          )}

          {/* Active Result */}
          {!loading && !apiError && result && (
            <div className="space-y-5">
              {/* Clean semicircular precision probability gauge */}
              <div className="flex flex-col items-center pt-1">
                <svg
                  viewBox="0 0 200 116"
                  className="w-full max-w-[235px]"
                  role="img"
                  aria-label={`Probability of late delivery ${latePct.toFixed(1)} percent`}
                >
                  {/* Track */}
                  <path
                    d="M 22 100 A 78 78 0 0 1 178 100"
                    fill="none"
                    stroke="var(--bg-subtle)"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  {/* Active Fill */}
                  <path
                    d="M 22 100 A 78 78 0 0 1 178 100"
                    fill="none"
                    stroke={gaugeColor}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={semiCircumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                  <text
                    x="100"
                    y="78"
                    textAnchor="middle"
                    className="font-mono-data"
                    style={{ fill: 'var(--text-primary)', fontSize: '28px', fontWeight: 600 }}
                  >
                    {latePct.toFixed(1)}%
                  </text>
                  <text
                    x="100"
                    y="98"
                    textAnchor="middle"
                    style={{ fill: 'var(--text-muted)', fontSize: '10.5px', fontWeight: 500 }}
                  >
                    P(Late Delivery)
                  </text>
                </svg>

                {resolvedRisk && (
                  <span
                    className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] border font-mono-data text-[11.5px] font-semibold"
                    style={badgeStyle}
                  >
                    {isLow && <CheckCircle2 size={13} />}
                    {resolvedRisk} Delay Risk
                  </span>
                )}
              </div>

              {/* Dual outcome breakdown cards */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-3.5 rounded-[8px] border"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                    Late Delivery
                  </div>
                  <div className="font-mono-data text-[20px] font-semibold mt-1">
                    {latePct.toFixed(1)}%
                  </div>
                  <div className="font-mono-data text-[10.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    p = {result.late_probability.toFixed(4)}
                  </div>
                </div>
                <div
                  className="p-3.5 rounded-[8px] border"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                    On-Time Delivery
                  </div>
                  <div className="font-mono-data text-[20px] font-semibold mt-1">
                    {onTimePct.toFixed(1)}%
                  </div>
                  <div className="font-mono-data text-[10.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    1−p = {result.on_time_probability.toFixed(4)}
                  </div>
                </div>
              </div>

              {/* Comparative scale bar */}
              <div>
                <div
                  className="h-2.5 rounded-full overflow-hidden flex"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${latePct}%`, backgroundColor: gaugeColor }}
                  />
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${onTimePct}%`, backgroundColor: 'var(--brand-blue)' }}
                  />
                </div>
                <div className="flex justify-between font-mono-data text-[10.5px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
                  <span>Late ({latePct.toFixed(1)}%)</span>
                  <span>On-Time ({onTimePct.toFixed(1)}%)</span>
                </div>
              </div>

              {/* Explanation */}
              <div
                className="p-3.5 rounded-[8px] border text-[12.5px] leading-[1.6]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {result.explanation ??
                  `Given ${form.shipping_mode} shipping (${form.scheduled_shipping_days} scheduled day${form.scheduled_shipping_days === 1 ? '' : 's'}) to ${form.order_region}, the returned estimate indicates a ${latePct.toFixed(1)}% probability of late delivery and ${onTimePct.toFixed(1)}% probability of on-time arrival.`}
              </div>

              {result.source === 'reference-preview' && (
                <p className="font-mono-data text-[10.5px] leading-[1.5]" style={{ color: 'var(--risk-mod-text)' }}>
                  Note: Displayed values are from a local offline UI preview formula, not from the
                  trained FastAPI HistGradientBoosting model.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
