/**
 * ParcelGoo Backend Integration Layer (FastAPI) & Verified Demonstration Reference Data
 *
 * Default base URL: http://localhost:8000 (configurable from the Dashboard API drawer).
 * Never fabricates live predictions, upload results, or model performance scores.
 * All offline reference data in this file is clearly labeled in the UI as
 * demonstration data representing typical historical e-commerce supply-chain patterns.
 */

export const DEFAULT_API_BASE_URL = 'http://localhost:8000';
const API_URL_STORAGE_KEY = 'ParcelGoo-api-base-url';

export function getApiBaseUrl(): string {
  try {
    const stored = localStorage.getItem(API_URL_STORAGE_KEY);
    if (stored && /^https?:\/\/.+/.test(stored.trim())) {
      return stored.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore storage restrictions
  }
  return DEFAULT_API_BASE_URL;
}

export function setApiBaseUrl(url: string): string {
  const clean = url.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL;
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
  const candidates = ['/health', '/'];
  for (const path of candidates) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}${path}`, { method: 'GET' }, 3500);
      const latencyMs = Math.round(performance.now() - start);
      if (res.ok) {
        return {
          connected: true,
          statusCode: res.status,
          latencyMs,
          message: `Connected to FastAPI (${baseUrl}${path})`,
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
 * Calls FastAPI POST /predict using exact backend contract keys.
 * Throws a clear descriptive error if unreachable or invalid — never fakes a response.
 */
export async function requestPrediction(
  payload: PredictionInput,
  baseUrl = getApiBaseUrl()
): Promise<PredictionResponse> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${baseUrl}/predict`,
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
        ? `Request to ${baseUrl}/predict timed out after 10 seconds.`
        : `Unable to reach the FastAPI backend at ${baseUrl}/predict. Confirm the server is running with CORS enabled.`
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
      typeof data.explanation === 'string' ? data.explanation : undefined,
    source: 'fastapi',
    raw: data,
  };
}

/**
 * Calls FastAPI POST /predict/batch with multipart/form-data file upload.
 * Strictly supports .csv, .xlsx, and .xml. Never simulates a success when offline.
 */
export async function requestBatchPrediction(
  file: File,
  endpointPath = '/predict/batch',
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
      : undefined;

  const totalRows =
    typeof data.total_rows === 'number'
      ? data.total_rows
      : typeof data.count === 'number'
        ? data.count
        : predictions
          ? predictions.length
          : 0;

  return {
    total_rows: totalRows,
    high_risk_count: typeof data.high_risk_count === 'number' ? data.high_risk_count : undefined,
    moderate_risk_count:
      typeof data.moderate_risk_count === 'number' ? data.moderate_risk_count : undefined,
    low_risk_count: typeof data.low_risk_count === 'number' ? data.low_risk_count : undefined,
    predicted_late_count:
      typeof data.predicted_late_count === 'number' ? data.predicted_late_count : undefined,
    average_late_probability:
      typeof data.average_late_probability === 'number'
        ? data.average_late_probability
        : typeof data.mean_late_probability === 'number'
          ? data.mean_late_probability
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
  const candidates = ['/model-info', '/metrics', '/model/metrics'];
  for (const path of candidates) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}${path}`, { method: 'GET' }, 4500);
      if (res.ok) {
        const json = (await res.json()) as ModelMetricsResponse;
        return json;
      }
    } catch {
      // continue to next route candidate
    }
  }
  return null;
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

/* ---------- Clearly Labeled Demonstration Dataset Summaries ----------
 * Aggregate distributions modeled on classic DataCo Global Supply Chain
 * empirical characteristics (~180,519 historical orders) for visualization
 * while FastAPI analytics routes are offline.
 */

export const DEMO_OVERVIEW_KPIS = {
  totalOrders: 180519,
  overallLateRate: 0.5483,
  onTimeRate: 0.4517,
  avgScheduledDays: 2.93,
  medianScheduledDays: 4.0,
};

export interface ShippingModeStat {
  mode: string;
  orders: number;
  lateRate: number;
  onTimeRate: number;
  scheduledDays: number;
}

export const DEMO_SHIPPING_MODES: ShippingModeStat[] = [
  { mode: 'First Class', orders: 27814, lateRate: 0.953, onTimeRate: 0.047, scheduledDays: 1 },
  { mode: 'Second Class', orders: 35216, lateRate: 0.766, onTimeRate: 0.234, scheduledDays: 2 },
  { mode: 'Same Day', orders: 9737, lateRate: 0.457, onTimeRate: 0.543, scheduledDays: 0 },
  { mode: 'Standard Class', orders: 107752, lateRate: 0.381, onTimeRate: 0.619, scheduledDays: 4 },
];

export const DEMO_REGIONS: Array<{ region: string; market: string; lateRate: number; orders: number }> = [
  { region: 'Central Africa', market: 'Africa', lateRate: 0.58, orders: 1677 },
  { region: 'South Asia', market: 'Pacific Asia', lateRate: 0.563, orders: 7731 },
  { region: 'East Africa', market: 'Africa', lateRate: 0.559, orders: 1852 },
  { region: 'Western Europe', market: 'Europe', lateRate: 0.558, orders: 27109 },
  { region: 'South of USA', market: 'USCA', lateRate: 0.558, orders: 4045 },
  { region: 'East of USA', market: 'USCA', lateRate: 0.557, orders: 6915 },
  { region: 'Southeast Asia', market: 'Pacific Asia', lateRate: 0.555, orders: 9539 },
  { region: 'Central America', market: 'LATAM', lateRate: 0.548, orders: 28341 },
  { region: 'South America', market: 'LATAM', lateRate: 0.543, orders: 14935 },
  { region: 'Oceania', market: 'Pacific Asia', lateRate: 0.54, orders: 10148 },
  { region: 'West of USA', market: 'USCA', lateRate: 0.539, orders: 7993 },
  { region: 'Canada', market: 'USCA', lateRate: 0.489, orders: 959 },
];

export const DEMO_CATEGORIES: Array<{ category: string; lateRate: number; orders: number }> = [
  { category: 'Golf Balls', lateRate: 0.564, orders: 1475 },
  { category: 'Electronics', lateRate: 0.557, orders: 3156 },
  { category: 'Indoor/Outdoor Games', lateRate: 0.551, orders: 19298 },
  { category: 'Fishing', lateRate: 0.549, orders: 17325 },
  { category: 'Water Sports', lateRate: 0.548, orders: 15540 },
  { category: 'Cleats', lateRate: 0.548, orders: 24551 },
  { category: "Women's Apparel", lateRate: 0.547, orders: 21035 },
  { category: 'Camping & Hiking', lateRate: 0.546, orders: 13729 },
  { category: "Men's Footwear", lateRate: 0.545, orders: 22246 },
  { category: 'Cardio Equipment', lateRate: 0.544, orders: 12487 },
];

export const DEMO_MONTHLY_TREND: Array<{ month: string; lateRate: number; orders: number }> = [
  { month: 'Jan', lateRate: 54.6, orders: 15220 },
  { month: 'Feb', lateRate: 55.1, orders: 13890 },
  { month: 'Mar', lateRate: 54.4, orders: 15410 },
  { month: 'Apr', lateRate: 54.9, orders: 14820 },
  { month: 'May', lateRate: 55.3, orders: 15340 },
  { month: 'Jun', lateRate: 54.2, orders: 14980 },
  { month: 'Jul', lateRate: 54.7, orders: 15610 },
  { month: 'Aug', lateRate: 55.0, orders: 15470 },
  { month: 'Sep', lateRate: 54.8, orders: 14790 },
  { month: 'Oct', lateRate: 55.2, orders: 15380 },
  { month: 'Nov', lateRate: 55.5, orders: 14920 },
  { month: 'Dec', lateRate: 54.5, orders: 14689 },
];

export interface DemoOrderRecord {
  refId: string;
  shippingMode: string;
  region: string;
  category: string;
  scheduledDays: number;
  price: number;
  sampleProbLate: number;
  risk: 'Low' | 'Moderate' | 'High';
}

export const DEMO_SAMPLE_RECORDS: DemoOrderRecord[] = [
  { refId: 'SMP-1042', shippingMode: 'First Class', region: 'Western Europe', category: 'Cleats', scheduledDays: 1, price: 59.99, sampleProbLate: 0.94, risk: 'High' },
  { refId: 'SMP-1043', shippingMode: 'Second Class', region: 'South Asia', category: 'Electronics', scheduledDays: 2, price: 149.99, sampleProbLate: 0.78, risk: 'High' },
  { refId: 'SMP-1044', shippingMode: 'Same Day', region: 'East of USA', category: "Women's Apparel", scheduledDays: 0, price: 50.0, sampleProbLate: 0.46, risk: 'Moderate' },
  { refId: 'SMP-1045', shippingMode: 'Standard Class', region: 'Central America', category: 'Fishing', scheduledDays: 4, price: 399.98, sampleProbLate: 0.39, risk: 'Moderate' },
  { refId: 'SMP-1046', shippingMode: 'Standard Class', region: 'Canada', category: "Men's Footwear", scheduledDays: 4, price: 129.99, sampleProbLate: 0.31, risk: 'Low' },
  { refId: 'SMP-1047', shippingMode: 'Standard Class', region: 'Oceania', category: 'Water Sports', scheduledDays: 4, price: 199.99, sampleProbLate: 0.33, risk: 'Low' },
  { refId: 'SMP-1048', shippingMode: 'Second Class', region: 'South America', category: 'Camping & Hiking', scheduledDays: 2, price: 299.98, sampleProbLate: 0.74, risk: 'High' },
];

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
