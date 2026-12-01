/**
 * ParcelGoo Backend Integration Layer (FastAPI) & Verified Demonstration Reference Data
 *
 * Local requests use FastAPI on 127.0.0.1:8000; deployed requests use the same-origin Vercel rewrite.
 * Never fabricates live predictions, upload results, or model performance scores.
 * All offline reference data in this file is clearly labeled in the UI as
 * demonstration data representing typical historical e-commerce supply-chain patterns.
 */

export const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';
const API_URL_STORAGE_KEY = 'ParcelGoo-api-base-url';

export function getDefaultApiBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_API_BASE_URL;

  const { hostname, origin, port, protocol } = window.location;
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') return origin;
  if (port === '5173' || port === '4173') return DEFAULT_API_BASE_URL;

  return `${protocol}//127.0.0.1${port ? `:${port}` : ''}`;
}

export function getApiBaseUrl(): string {
  const defaultUrl = getDefaultApiBaseUrl();
  try {
    const stored = localStorage.getItem(API_URL_STORAGE_KEY);
    if (stored && /^https?:\/\/.+/.test(stored.trim())) {
      const clean = stored.trim().replace(/\/+$/, '');
      const isLoopback = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean);
      if (
        clean === 'http://localhost:8000' ||
        (window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1' &&
          isLoopback)
      ) {
        localStorage.setItem(API_URL_STORAGE_KEY, defaultUrl);
        return defaultUrl;
      }
      return clean;
    }
  } catch {
    // ignore storage restrictions
  }
  return defaultUrl;
}

export function setApiBaseUrl(url: string): string {
  const clean = url.trim().replace(/\/+$/, '') || getDefaultApiBaseUrl();
  try {
    localStorage.setItem(API_URL_STORAGE_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
}

/* ---------- Supported Pre-Shipment Feature Schema (12 features) ---------- */

export interface PredictionInput {
  shipping_mode: string;
  order_region: string;
  market: string;
  product_category: string;
  customer_segment: string;
  payment_type: string;
  order_country: string;
  scheduled_shipping_days: number;
  quantity: number;
  product_price: number;
  discount_rate: number;
  order_hour: number;
}

export interface PredictionResponse {
  late_probability: number;
  on_time_probability: number;
  risk_level?: 'Low' | 'Moderate' | 'High' | string;
  predicted_class?: number | string;
  explanation?: string;
  source: 'fastapi' | 'reference-preview';
  raw?: Record<string, unknown>;
}

export interface BatchResultResponse {
  total_rows: number;
  high_risk_count?: number;
  moderate_risk_count?: number;
  low_risk_count?: number;
  average_late_probability?: number;
  predicted_late_count?: number;
  download_url?: string;
  download_filename?: string;
  download_blob?: Blob;
  preview_rows?: Array<Record<string, unknown>>;
  raw?: Record<string, unknown>;
}

export interface ModelMetricsResponse {
  model_name?: string;
  calibration_method?: string;
  brier_score?: number | null;
  roc_auc?: number | null;
  log_loss?: number | null;
  ece?: number | null;
  accuracy?: number | null;
  train_samples?: number | null;
  test_samples?: number | null;
  split_strategy?: string;
  split_cutoff?: string;
  feature_count?: number | null;
  trained_at?: string;
  calibration_bins?: Array<{ predicted: number; observed: number; count?: number }>;
}

export interface DatasetAnalytics {
  dataset_name: string;
  total_orders: number;
  late_orders: number;
  on_time_orders: number;
  overall_late_rate: number;
  avg_scheduled_days: number;
  median_scheduled_days: number;
  shipping_modes: Array<{
    mode: string;
    orders: number;
    late_orders: number;
    late_rate: number;
    on_time_rate: number;
    posterior_share: number;
    scheduled_days: number | null;
  }>;
  regions: Array<{ region: string; market: string; orders: number; late_rate: number }>;
  categories: Array<{ category: string; orders: number; late_rate: number }>;
  monthly_trend: Array<{ month: string; orders: number; late_rate: number }>;
  descriptive_statistics: Array<{
    feature: string;
    count: number;
    mean: number;
    median: number;
    variance: number;
    std_dev: number;
    q1: number;
    q3: number;
    iqr: number;
    skewness: number | null;
  }>;
  binomial: {
    trials: number;
    p_delay: number;
    mean: number;
    variance: number;
    std_dev: number;
    prob_at_least_3: number;
    prob_exact_5: number;
    pmf: Array<{ x: number; probability: number }>;
  };
  poisson: {
    lambda: number;
    prob_zero: number;
    pmf: Array<{ x: number; probability: number }>;
  };
  methodology: string;
}

export interface ApiHealthResult {
  connected: boolean;
  statusCode?: number;
  latencyMs?: number;
  message: string;
}

/* Valid categorical option sets (DataCo Supply Chain reference domain) */
export const SHIPPING_MODES = [
  'Standard Class',
  'Second Class',
  'First Class',
  'Same Day',
] as const;

export const DEFAULT_SCHEDULED_DAYS: Record<string, number> = {
  'Same Day': 0,
  'First Class': 1,
  'Second Class': 2,
  'Standard Class': 4,
};

export const MARKETS = ['Europe', 'LATAM', 'Pacific Asia', 'USCA', 'Africa'] as const;

export const ORDER_REGIONS = [
  'Western Europe',
  'Central America',
  'South America',
  'Northern Europe',
  'Southern Europe',
  'Southeast Asia',
  'South Asia',
  'East of USA',
  'West of USA',
  'US Center',
  'South of USA',
  'Caribbean',
  'Oceania',
  'Eastern Europe',
  'West Asia',
  'Eastern Asia',
  'East Africa',
  'West Africa',
  'North Africa',
  'Southern Africa',
  'Central Africa',
  'Canada',
] as const;

export const PRODUCT_CATEGORIES = [
  'Cleats',
  "Men's Footwear",
  "Women's Apparel",
  'Indoor/Outdoor Games',
  'Fishing',
  'Water Sports',
  'Camping & Hiking',
  'Cardio Equipment',
  'Shop By Sport',
  'Electronics',
  'Accessories',
  'Golf Balls',
  'Sporting Goods',
  'Garden',
  'Trade-In',
] as const;

export const CUSTOMER_SEGMENTS = ['Consumer', 'Corporate', 'Home Office'] as const;

export const PAYMENT_TYPES = ['DEBIT', 'TRANSFER', 'PAYMENT', 'CASH'] as const;

export const ORDER_COUNTRIES = [
  'United States',
  'France',
  'Mexico',
  'Germany',
  'Brazil',
  'United Kingdom',
  'Australia',
  'India',
  'Indonesia',
  'China',
  'Spain',
  'Italy',
  'Colombia',
  'Honduras',
  'Philippines',
  'Nigeria',
  'South Africa',
  'Canada',
  'Netherlands',
  'Japan',
] as const;

export const DEFAULT_PREDICTION_INPUT: PredictionInput = {
  shipping_mode: 'Standard Class',
  order_region: 'Western Europe',
  market: 'Europe',
  product_category: 'Cleats',
  customer_segment: 'Consumer',
  payment_type: 'DEBIT',
  order_country: 'France',
  scheduled_shipping_days: 4,
  quantity: 2,
  product_price: 59.99,
  discount_rate: 0.05,
  order_hour: 14,
};

export function classifyRisk(prob: number): 'Low' | 'Moderate' | 'High' {
  if (prob < 0.35) return 'Low';
  if (prob < 0.65) return 'Moderate';
  return 'High';
}

/* ---------- FastAPI Fetch Helper ---------- */

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 7000
): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(id);
  }
}

export async function checkBackendHealth(baseUrl = getApiBaseUrl()): Promise<ApiHealthResult> {
  const start = performance.now();
  const candidates = ['/api/health'];
  for (const path of candidates) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}${path}`, { method: 'GET' }, 3500);
      const latencyMs = Math.round(performance.now() - start);
      if (res.ok) {
        const data = (await res.json()) as { model_ready?: boolean; dataset_ready?: boolean };
        const details = [
          data.model_ready === false ? 'model artifact missing' : null,
          data.dataset_ready === false ? 'dataset missing' : null,
        ].filter(Boolean);
        return {
          connected: true,
          statusCode: res.status,
          latencyMs,
          message: details.length
            ? `FastAPI reachable at ${baseUrl}; ${details.join('; ')}.`
            : `Connected to FastAPI (${baseUrl}${path})`,
        };
      }
    } catch {
      // try next path
    }
  }
  return {
    connected: false,
    message: `No running FastAPI server detected at ${baseUrl}. Running in offline demo preview mode.`,
  };
}

/**
 * Calls FastAPI POST /api/predict using the dashboard's order-time feature names.
 * Throws a clear descriptive error if unreachable or invalid — never fakes a response.
 */
export async function requestPrediction(
  payload: PredictionInput,
  baseUrl = getApiBaseUrl()
): Promise<PredictionResponse> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${baseUrl}/api/predict`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      },
      10000
    );
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    throw new Error(
      isAbort
        ? `Request to ${baseUrl}/api/predict timed out after 10 seconds.`
        : `Unable to reach the FastAPI backend at ${baseUrl}/api/predict. Confirm the server is running with CORS enabled.`
    );
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === 'string') {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        detail = errBody.detail
          .map((d: { loc?: string[]; msg?: string }) =>
            `${d.loc ? d.loc.slice(-1)[0] + ': ' : ''}${d.msg}`
          )
          .join('; ');
      }
    } catch {
      // keep status text
    }
    throw new Error(`Prediction request rejected (${detail}).`);
  }

  const data = (await response.json()) as Record<string, unknown>;

  // Flexibly map standard FastAPI response field names while preserving truth
  const rawLate =
    data.late_probability ??
    data.probability_late ??
    data.late_delivery_probability ??
    data.delay_probability ??
    data.probability;

  if (typeof rawLate !== 'number' || Number.isNaN(rawLate) || rawLate < 0 || rawLate > 1) {
    throw new Error(
      'Backend response did not include a valid late-delivery probability in [0, 1]. Verify field mapping against app.py.'
    );
  }

  const rawOnTime =
    typeof data.on_time_probability === 'number'
      ? data.on_time_probability
      : typeof data.probability_on_time === 'number'
        ? data.probability_on_time
        : Number((1 - rawLate).toFixed(4));

  const riskLevel =
    typeof data.risk_level === 'string'
      ? data.risk_level
      : typeof data.risk_category === 'string'
        ? data.risk_category
        : typeof data.risk_band === 'string'
          ? data.risk_band
          : undefined;
  const recommendation =
    data.recommendation && typeof data.recommendation === 'object'
      ? (data.recommendation as Record<string, unknown>)
      : undefined;

  return {
    late_probability: rawLate,
    on_time_probability: rawOnTime,
    risk_level: riskLevel,
    predicted_class:
      typeof data.predicted_class === 'number' || typeof data.predicted_class === 'string'
        ? data.predicted_class
        : undefined,
    explanation:
      typeof data.explanation === 'string'
        ? data.explanation
        : typeof recommendation?.seller_action === 'string'
          ? recommendation.seller_action
          : undefined,
    source: 'fastapi',
    raw: data,
  };
}

/**
 * Calls FastAPI POST /api/predict-batch with multipart/form-data file upload.
 * Strictly supports .csv, .xlsx, and .xml. Never simulates a success when offline.
 */
export async function requestBatchPrediction(
  file: File,
  endpointPath = '/api/predict-batch',
  baseUrl = getApiBaseUrl()
): Promise<BatchResultResponse> {
  const formData = new FormData();
  formData.append('file', file);

  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${baseUrl}${endpointPath}`,
      {
        method: 'POST',
        body: formData,
      },
      30000
    );
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    throw new Error(
      isAbort
        ? `Batch upload to ${baseUrl}${endpointPath} timed out after 30 seconds.`
        : `Cannot upload batch file: FastAPI backend at ${baseUrl}${endpointPath} is unreachable. Start FastAPI and check CORS settings before uploading.`
    );
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const json = await response.json();
      if (typeof json?.detail === 'string') detail = json.detail;
    } catch {
      // keep status code
    }
    throw new Error(`Batch scoring failed (${detail}).`);
  }

  const contentType = response.headers.get('content-type') || '';

  // Support backends returning a scored CSV/XLSX attachment directly
  if (
    contentType.includes('text/csv') ||
    contentType.includes('spreadsheetml') ||
    contentType.includes('application/octet-stream')
  ) {
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match ? match[1] : `ParcelGoo_scored_${file.name}`;
    return {
      total_rows: 0,
      download_blob: blob,
      download_filename: filename,
    };
  }

  const data = (await response.json()) as Record<string, unknown>;
  const predictions = Array.isArray(data.predictions)
    ? (data.predictions as Array<Record<string, unknown>>)
    : Array.isArray(data.results)
      ? (data.results as Array<Record<string, unknown>>)
      : Array.isArray(data.preview)
        ? (data.preview as Array<Record<string, unknown>>)
        : undefined;
  const summary =
    data.summary && typeof data.summary === 'object'
      ? (data.summary as Record<string, unknown>)
      : data;
  const riskBreakdown =
    summary.risk_breakdown && typeof summary.risk_breakdown === 'object'
      ? (summary.risk_breakdown as Record<string, unknown>)
      : {};

  const totalRows =
    typeof summary.total_rows === 'number'
      ? summary.total_rows
      : typeof summary.rows === 'number'
        ? summary.rows
        : typeof summary.count === 'number'
          ? summary.count
        : predictions
          ? predictions.length
          : 0;

  return {
    total_rows: totalRows,
    high_risk_count:
      typeof summary.high_risk_count === 'number'
        ? summary.high_risk_count
        : typeof riskBreakdown.High === 'number' || typeof riskBreakdown.Critical === 'number'
          ? Number(riskBreakdown.High ?? 0) + Number(riskBreakdown.Critical ?? 0)
          : undefined,
    moderate_risk_count:
      typeof summary.moderate_risk_count === 'number'
        ? summary.moderate_risk_count
        : typeof riskBreakdown.Medium === 'number'
          ? riskBreakdown.Medium
          : typeof riskBreakdown.Moderate === 'number'
            ? riskBreakdown.Moderate
            : undefined,
    low_risk_count:
      typeof summary.low_risk_count === 'number'
        ? summary.low_risk_count
        : typeof riskBreakdown.Low === 'number'
          ? riskBreakdown.Low
          : undefined,
    predicted_late_count:
      typeof summary.predicted_late_count === 'number'
        ? summary.predicted_late_count
        : typeof summary.high_or_critical === 'number'
          ? summary.high_or_critical
          : undefined,
    average_late_probability:
      typeof summary.average_late_probability === 'number'
        ? summary.average_late_probability
        : typeof summary.avg_probability_late === 'number'
          ? summary.avg_probability_late
          : typeof summary.mean_late_probability === 'number'
            ? summary.mean_late_probability
          : undefined,
    download_url:
      typeof data.download_url === 'string' ? data.download_url : undefined,
    download_filename:
      typeof data.download_filename === 'string' ? data.download_filename : undefined,
    preview_rows: predictions ? predictions.slice(0, 25) : undefined,
    raw: data,
  };
}

/**
 * Queries FastAPI model metadata metrics without fabricating scores on failure.
 */
export async function fetchModelMetrics(
  baseUrl = getApiBaseUrl()
): Promise<ModelMetricsResponse | null> {
  const candidates = ['/api/meta'];
  for (const path of candidates) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}${path}`, { method: 'GET' }, 4500);
      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        return {
          model_name: typeof json.model_name === 'string' ? json.model_name : 'HistGradientBoosting',
          calibration_method:
            typeof json.calibration_method === 'string' ? json.calibration_method : undefined,
          brier_score: typeof json.brier_score === 'number' ? json.brier_score : null,
          roc_auc: typeof json.roc_auc === 'number' ? json.roc_auc : null,
          accuracy: typeof json.accuracy === 'number' ? json.accuracy : null,
          train_samples:
            typeof json.train_samples === 'number'
              ? json.train_samples
              : typeof json.train_size === 'number'
                ? json.train_size
                : null,
          test_samples:
            typeof json.test_samples === 'number'
              ? json.test_samples
              : typeof json.test_size === 'number'
                ? json.test_size
                : null,
          split_strategy:
            typeof json.split_strategy === 'string'
              ? json.split_strategy
              : 'Chronological 80/20 split',
          split_cutoff: typeof json.split_cutoff === 'string' ? json.split_cutoff : undefined,
          feature_count: Array.isArray(json.features) ? json.features.length : undefined,
        };
      }
    } catch {
      // continue to next route candidate
    }
  }
  return null;
}

export async function fetchDatasetAnalytics(
  baseUrl = getApiBaseUrl()
): Promise<DatasetAnalytics> {
  let response: Response;
  try {
    response = await fetchWithTimeout(`${baseUrl}/api/analytics`, { method: 'GET' }, 15000);
  } catch {
    throw new Error(`Unable to reach dataset analytics at ${baseUrl}/api/analytics.`);
  }
  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      if (typeof body?.detail === 'string') detail = body.detail;
    } catch {
      // Keep the HTTP status when the server does not return JSON.
    }
    throw new Error(`Dataset analytics request failed (${detail}).`);
  }
  return (await response.json()) as DatasetAnalytics;
}

/* ---------- Opt-In Non-Live Reference Preview Estimator ----------
 * Only invoked when a user explicitly clicks "Preview Reference UI Mode"
 * while FastAPI is offline. Clearly stamped non-live in the interface.
 */
const MODE_BASE_LOGIT: Record<string, number> = {
  'First Class': 2.65,     // historically tighter 1-day promise -> higher late ratio
  'Second Class': 1.18,    // historically tight 2-day window -> elevated risk
  'Same Day': -0.18,       // localized expedited
  'Standard Class': -0.49, // wider 4-day promise -> lower late rate
};

const REGION_OFFSET: Record<string, number> = {
  'Central Africa': 0.16,
  'South Asia': 0.14,
  'Southeast Asia': 0.1,
  'West Asia': 0.08,
  'Eastern Europe': 0.09,
  'Western Europe': 0.05,
  'Southern Europe': 0.04,
  'Central America': 0.02,
  'South America': 0.01,
  'East of USA': -0.02,
  'West of USA': -0.06,
  'Oceania': -0.05,
  'Canada': -0.09,
};

export function computeIllustrativePreview(input: PredictionInput): PredictionResponse {
  const base = MODE_BASE_LOGIT[input.shipping_mode] ?? 0.0;
  const reg = REGION_OFFSET[input.order_region] ?? 0.0;
  const expectedDays = DEFAULT_SCHEDULED_DAYS[input.shipping_mode] ?? 4;
  // Tighter scheduled days than mode average increases late likelihood
  const windowAdj = (expectedDays - input.scheduled_shipping_days) * 0.32;
  // Late evening cutoff hours gently elevate risk
  const hourAdj = input.order_hour >= 18 || input.order_hour <= 4 ? 0.12 : -0.04;
  // Payment processing friction (TRANSFER historically slower than immediate debit/cash)
  const payAdj = input.payment_type === 'TRANSFER' ? 0.11 : input.payment_type === 'CASH' ? -0.04 : 0;
  // Small discount / quantity adjustment
  const qtyAdj = (input.quantity - 2) * 0.02;
  const z = base + reg + windowAdj + hourAdj + payAdj + qtyAdj;
  const rawP = 1 / (1 + Math.exp(-z));
  const late = Math.min(0.96, Math.max(0.06, Number(rawP.toFixed(4))));
  const onTime = Number((1 - late).toFixed(4));
  const risk = classifyRisk(late);

  return {
    late_probability: late,
    on_time_probability: onTime,
    risk_level: risk,
    predicted_class: late >= 0.5 ? 1 : 0,
    explanation: `UI Preview Estimate based on ${input.shipping_mode} (${input.scheduled_shipping_days}d scheduled window) to ${input.order_region} with ${input.payment_type} payment at ${String(input.order_hour).padStart(2, '0')}:00. Connect FastAPI to replace this with calibrated HistGradientBoosting probabilities.`,
    source: 'reference-preview',
  };
}

/* Conceptual illustration only — demonstrates reliability-diagram shapes */
export const ILLUSTRATIVE_CALIBRATION = {
  bins: [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95],
  perfect: [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95],
  uncalibrated: [0.11, 0.22, 0.31, 0.39, 0.44, 0.51, 0.59, 0.68, 0.77, 0.86],
  calibrated: [0.06, 0.15, 0.24, 0.36, 0.46, 0.54, 0.64, 0.76, 0.84, 0.94],
};

export const BATCH_TEMPLATE_CSV = [
  'shipping_mode,order_region,market,product_category,customer_segment,payment_type,order_country,scheduled_shipping_days,quantity,product_price,discount_rate,order_hour',
  'Standard Class,Western Europe,Europe,Cleats,Consumer,DEBIT,France,4,2,59.99,0.05,14',
  'First Class,South Asia,Pacific Asia,Electronics,Corporate,TRANSFER,India,1,1,149.99,0.10,19',
  'Second Class,East of USA,USCA,Water Sports,Home Office,PAYMENT,United States,2,3,199.99,0.00,10',
  'Same Day,Central America,LATAM,Fishing,Consumer,CASH,Mexico,0,1,399.98,0.02,9',
].join('\n');
