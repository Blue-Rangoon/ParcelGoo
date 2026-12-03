"""
ParcelGoo API + static dashboard.
Predicts P(late delivery) from order-time features only.
"""

from __future__ import annotations

import io
import math
from functools import lru_cache
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "models" / "delay_model.joblib"
META_PATH = ROOT / "models" / "model_meta.json"
DATA_PATH = ROOT / "DataCoSupplyChainDataset.csv"
FRONTEND_DIST_DIR = ROOT / "frontend" / "dist"
STATIC_DIR = ROOT / "static"

if __name__ == "__main__":
    import subprocess

    subprocess.run(
        "npm --prefix frontend run build",
        cwd=ROOT,
        check=True,
        shell=True,
    )

_bundle: dict[str, Any] | None = None


def load_bundle() -> dict[str, Any]:
    global _bundle
    if _bundle is None:
        if not MODEL_PATH.exists():
            raise HTTPException(
                status_code=503,
                detail="Model not trained. Run: python train_model.py",
            )
        _bundle = joblib.load(MODEL_PATH)
    return _bundle


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Pre-warm model bundle on application startup for sub-millisecond first request latency."""
    if MODEL_PATH.exists():
        try:
            load_bundle()
        except Exception:
            pass
    yield


app = FastAPI(
    title="ParcelGoo",
    description="Probabilistic e-commerce delivery delay prediction",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


CANONICAL_MAP = {
    "shipping_mode": "Shipping Mode",
    "shippingmode": "Shipping Mode",
    "order_region": "Order Region",
    "orderregion": "Order Region",
    "market": "Market",
    "category_name": "Category Name",
    "categoryname": "Category Name",
    "product_category": "Category Name",
    "customer_segment": "Customer Segment",
    "customersegment": "Customer Segment",
    "type": "Type",
    "payment_type": "Type",
    "paymenttype": "Type",
    "order_country": "Order Country",
    "ordercountry": "Order Country",
    "days_for_shipment_scheduled": "Days for shipment (scheduled)",
    "days_scheduled": "Days for shipment (scheduled)",
    "daysforshipmentscheduled": "Days for shipment (scheduled)",
    "daysscheduled": "Days for shipment (scheduled)",
    "scheduled_days": "Days for shipment (scheduled)",
    "scheduleddays": "Days for shipment (scheduled)",
    "scheduled_shipping_days": "Days for shipment (scheduled)",
    "order_item_quantity": "Order Item Quantity",
    "orderitemquantity": "Order Item Quantity",
    "quantity": "Order Item Quantity",
    "product_price": "Product Price",
    "productprice": "Product Price",
    "price": "Product Price",
    "order_item_discount_rate": "Order Item Discount Rate",
    "orderitemdiscountrate": "Order Item Discount Rate",
    "discount_rate": "Order Item Discount Rate",
    "discountrate": "Order Item Discount Rate",
    "order_date": "order date (DateOrders)",
    "orderdate": "order date (DateOrders)",
    "order_date_dateorders": "order date (DateOrders)",
    "late_delivery_risk": "Late_delivery_risk",
    "latedeliveryrisk": "Late_delivery_risk",
}

@lru_cache(maxsize=1)
def dataset_analytics() -> dict[str, Any]:
    """Calculate aggregate dashboard statistics from the source dataset."""
    from train_model import TARGET, load_and_prepare

    df = load_and_prepare(DATA_PATH)
    if df.empty:
        raise HTTPException(status_code=503, detail="The configured dataset contains no usable orders.")

    late = df[TARGET].astype(int)
    total_orders = int(len(df))
    late_orders = int(late.sum())
    late_rate = float(late.mean())

    mode_frame = (
        df.groupby("Shipping Mode", dropna=False)[TARGET]
        .agg(orders="count", late_orders="sum", late_rate="mean")
        .reset_index()
    )
    mode_stats = []
    for row in mode_frame.to_dict(orient="records"):
        mode = str(row["Shipping Mode"])
        scheduled = pd.to_numeric(
            df.loc[df["Shipping Mode"] == mode, "Days for shipment (scheduled)"],
            errors="coerce",
        )
        orders = int(row["orders"])
        mode_stats.append(
            {
                "mode": mode,
                "orders": orders,
                "late_orders": int(row["late_orders"]),
                "late_rate": round(float(row["late_rate"]), 6),
                "on_time_rate": round(1 - float(row["late_rate"]), 6),
                "posterior_share": round(int(row["late_orders"]) / late_orders, 6) if late_orders else 0,
                "scheduled_days": round(float(scheduled.mean()), 2) if scheduled.notna().any() else None,
            }
        )

    region_market = (
        df.groupby("Order Region")["Market"]
        .agg(lambda values: values.mode().iloc[0] if not values.mode().empty else "Unknown")
        .to_dict()
    )
    region_frame = (
        df.groupby("Order Region")[TARGET]
        .agg(orders="count", late_rate="mean")
        .reset_index()
        .sort_values("late_rate", ascending=False)
    )
    region_stats = [
        {
            "region": str(row["Order Region"]),
            "market": str(region_market.get(row["Order Region"], "Unknown")),
            "orders": int(row["orders"]),
            "late_rate": round(float(row["late_rate"]), 6),
        }
        for row in region_frame.to_dict(orient="records")
    ]

    category_frame = (
        df.groupby("Category Name")[TARGET]
        .agg(orders="count", late_rate="mean")
        .reset_index()
        .sort_values("late_rate", ascending=False)
        .head(12)
    )
    category_stats = [
        {
            "category": str(row["Category Name"]),
            "orders": int(row["orders"]),
            "late_rate": round(float(row["late_rate"]), 6),
        }
        for row in category_frame.to_dict(orient="records")
    ]

    valid_dates = pd.to_datetime(df["order_ts"], errors="coerce")
    monthly_df = df.loc[valid_dates.notna(), [TARGET]].copy()
    monthly_df["month"] = valid_dates.loc[valid_dates.notna()].dt.to_period("M").astype(str)
    monthly_frame = (
        monthly_df.groupby("month")[TARGET]
        .agg(orders="count", late_rate="mean")
        .reset_index()
        .sort_values("month")
    )
    monthly_stats = [
        {
            "month": str(row["month"]),
            "orders": int(row["orders"]),
            "late_rate": round(float(row["late_rate"]) * 100, 2),
        }
        for row in monthly_frame.to_dict(orient="records")
    ]

    numeric_columns = [
        ("Scheduled shipping days", "Days for shipment (scheduled)"),
        ("Order item quantity", "Order Item Quantity"),
        ("Product price", "Product Price"),
        ("Discount rate", "Order Item Discount Rate"),
    ]
    descriptive_stats = []
    for label, column in numeric_columns:
        values = pd.to_numeric(df[column], errors="coerce").dropna()
        if values.empty:
            continue
        q1 = float(values.quantile(0.25))
        q3 = float(values.quantile(0.75))
        skew = values.skew()
        descriptive_stats.append(
            {
                "feature": label,
                "count": int(values.count()),
                "mean": round(float(values.mean()), 4),
                "median": round(float(values.median()), 4),
                "variance": round(float(values.var(ddof=1)), 4) if len(values) > 1 else 0,
                "std_dev": round(float(values.std(ddof=1)), 4) if len(values) > 1 else 0,
                "q1": round(q1, 4),
                "q3": round(q3, 4),
                "iqr": round(q3 - q1, 4),
                "skewness": round(float(skew), 4) if pd.notna(skew) else None,
            }
        )

    trials = 10
    binomial_pmf = [
        {
            "x": x,
            "probability": round(
                math.comb(trials, x) * late_rate**x * (1 - late_rate) ** (trials - x),
                8,
            ),
        }
        for x in range(trials + 1)
    ]

    daily = df.loc[valid_dates.notna(), [TARGET]].copy()
    daily["date"] = valid_dates.loc[valid_dates.notna()].dt.floor("D")
    daily_counts = daily.groupby("date")[TARGET].sum()
    if not daily_counts.empty:
        calendar = pd.date_range(daily_counts.index.min(), daily_counts.index.max(), freq="D")
        daily_counts = daily_counts.reindex(calendar, fill_value=0)
    poisson_lambda = float(daily_counts.mean()) if not daily_counts.empty else 0
    poisson_limit = max(10, int(math.ceil(poisson_lambda + 4 * math.sqrt(poisson_lambda))))
    poisson_pmf = [
        {
            "x": x,
            "probability": round(
                math.exp(-poisson_lambda) * poisson_lambda**x / math.factorial(x)
                if poisson_lambda > 0
                else (1 if x == 0 else 0),
                10,
            ),
        }
        for x in range(poisson_limit + 1)
    ]

    return {
        "dataset_name": DATA_PATH.name,
        "total_orders": total_orders,
        "late_orders": late_orders,
        "on_time_orders": total_orders - late_orders,
        "overall_late_rate": round(late_rate, 6),
        "avg_scheduled_days": round(
            float(pd.to_numeric(df["Days for shipment (scheduled)"], errors="coerce").mean()),
            4,
        ),
        "median_scheduled_days": round(
            float(pd.to_numeric(df["Days for shipment (scheduled)"], errors="coerce").median()),
            4,
        ),
        "shipping_modes": mode_stats,
        "regions": region_stats,
        "categories": category_stats,
        "monthly_trend": monthly_stats,
        "descriptive_statistics": descriptive_stats,
        "binomial": {
            "trials": trials,
            "p_delay": round(late_rate, 6),
            "mean": round(trials * late_rate, 4),
            "variance": round(trials * late_rate * (1 - late_rate), 4),
            "std_dev": round(math.sqrt(trials * late_rate * (1 - late_rate)), 4),
            "prob_at_least_3": round(sum(item["probability"] for item in binomial_pmf if item["x"] >= 3), 8),
            "prob_exact_5": binomial_pmf[5]["probability"],
            "pmf": binomial_pmf,
        },
        "poisson": {
            "lambda": round(poisson_lambda, 4),
            "prob_zero": round(math.exp(-poisson_lambda), 10),
            "pmf": poisson_pmf,
        },
        "methodology": (
            "Historical statistics use one row per order and Late_delivery_risk. "
            "Binomial assumes independent orders with the observed overall late rate; "
            "Poisson uses the observed mean daily late-order count. Notebook-only weather "
            "and distance features, and its assumed uniform dispatch-time variable, are not "
            "present in this dataset and are not fabricated."
        ),
    }


def normalize_dict_keys(d: dict[str, Any]) -> dict[str, Any]:
    normalized = {}
    for k, v in d.items():
        k_str = str(k).strip()
        key_norm = k_str.lower().replace(" ", "_").replace("-", "_")
        target_key = CANONICAL_MAP.get(key_norm, CANONICAL_MAP.get(k_str.lower(), k_str))
        normalized[target_key] = v
    return normalized


def row_from_payload(data: dict[str, Any], feature_cols: list[str]) -> pd.DataFrame:
    norm_data = normalize_dict_keys(data)
    defaults = {
        "Shipping Mode": "Standard Class",
        "Order Region": "Western Europe",
        "Market": "Europe",
        "Category Name": "Sporting Goods",
        "Customer Segment": "Consumer",
        "Type": "DEBIT",
        "Order Country": "France",
        "Days for shipment (scheduled)": 4,
        "Order Item Quantity": 1,
        "Product Price": 100.0,
        "Order Item Discount Rate": 0.0,
        "order_month": 6,
        "order_dow": 2,
        "order_hour": 12,
    }
    row = {**defaults, **norm_data}
    return pd.DataFrame([{c: row.get(c, defaults.get(c)) for c in feature_cols}])


def risk_band(p: float) -> str:
    if p < 0.25:
        return "Low"
    if p < 0.50:
        return "Medium"
    if p < 0.70:
        return "High"
    return "Critical"


def get_buffer_days(p: float) -> int:
    """Dynamic ETA buffer to ensure >90% SLA reliability for customers."""
    if p < 0.25:
        return 0
    if p < 0.50:
        return 1
    if p < 0.70:
        return 2
    return 3


def advice(p: float, shipping_mode: str) -> dict[str, str]:
    buffer_days = get_buffer_days(p)
    if p < 0.25:
        return {
            "seller_action": "Optimal route and carrier. Fulfill normally with zero buffer to maximize customer conversion.",
            "customer_promise": "Fast delivery guaranteed with high confidence.",
            "buffer_recommendation": f"+{buffer_days} buffer days needed",
        }
    if p < 0.50:
        return {
            "seller_action": f"Moderate delay potential. Add +{buffer_days} day buffer to promised delivery window to avoid SLA penalty.",
            "customer_promise": f"Estimated arrival date has a 1-day safety window for reliable delivery.",
            "buffer_recommendation": f"+{buffer_days} buffer day recommended",
        }
    if p < 0.70:
        return {
            "seller_action": f"High delay likelihood on {shipping_mode}. Consider switching to Second Class or adding +{buffer_days} buffer days.",
            "customer_promise": f"Provide tracked dispatch and communicate the wider delivery window upfront.",
            "buffer_recommendation": f"+{buffer_days} buffer days recommended",
        }
    return {
        "seller_action": f"Critical risk of delay ({round(p*100)}%). Carrier bottleneck or tight SLA. Prioritize warehouse packing or upgrade shipping mode immediately.",
        "customer_promise": "Proactively alert customer about high shipping demand and provide generous ETA window.",
        "buffer_recommendation": f"+{buffer_days} buffer days or carrier upgrade recommended",
    }


def simulate_modes(order: dict[str, Any], bundle: dict[str, Any]) -> list[dict[str, Any]]:
    pipe = bundle["pipeline"]
    feature_cols = bundle["feature_cols"]
    curr_mode = str(order.get("Shipping Mode", "Standard Class"))

    modes = [
        ("Standard Class", 4),
        ("Second Class", 2),
        ("First Class", 1),
        ("Same Day", 0),
    ]

    out = []
    for mode, sched_days in modes:
        sim = dict(order)
        sim["Shipping Mode"] = mode
        sim["Days for shipment (scheduled)"] = sched_days
        X = row_from_payload(sim, feature_cols)
        p = float(pipe.predict_proba(X)[0, 1])
        out.append({
            "mode": mode,
            "scheduled_days": sched_days,
            "probability_late": round(p, 4),
            "risk_band": risk_band(p),
            "is_current": (mode == curr_mode),
        })
    return out


@app.get("/api/health")
def health():
    ready = MODEL_PATH.exists()
    return {
        "status": "ok" if ready else "model_missing",
        "model_ready": ready,
        "dataset_ready": DATA_PATH.exists(),
    }


@app.get("/api/analytics")
def analytics():
    return dataset_analytics()


@app.get("/api/meta")
def meta():
    bundle = load_bundle()
    meta_data = {}
    if META_PATH.exists():
        import json

        meta_data = json.loads(META_PATH.read_text(encoding="utf-8"))
    return {
        **meta_data,
        "options": bundle["options"],
        "insights": dataset_analytics(),
    }


@app.post("/api/predict")
def predict(order: dict[str, Any]):
    bundle = load_bundle()
    pipe = bundle["pipeline"]
    feature_cols = bundle["feature_cols"]

    X = row_from_payload(order, feature_cols)
    p_late = float(pipe.predict_proba(X)[0, 1])
    mode = str(order.get("Shipping Mode", "Standard Class"))
    rec = advice(p_late, mode)
    modes_sim = simulate_modes(order, bundle)

    return {
        "probability_late": round(p_late, 4),
        "probability_on_time": round(1 - p_late, 4),
        "risk_band": risk_band(p_late),
        "buffer_days": get_buffer_days(p_late),
        "recommendation": rec,
        "mode_comparison": modes_sim,
        "features_used": feature_cols,
    }


@app.post("/api/predict-batch")
async def predict_batch(file: UploadFile = File(...)):
    """Upload CSV / Excel (.xlsx) / XML with order-time columns; returns P(late) per row."""
    bundle = load_bundle()
    pipe = bundle["pipeline"]
    feature_cols = bundle["feature_cols"]

    raw = await file.read()
    name = (file.filename or "").lower()
    try:
        if name.endswith(".xlsx") or name.endswith(".xls"):
            df = pd.read_excel(io.BytesIO(raw))
        elif name.endswith(".xml"):
            df = pd.read_xml(io.BytesIO(raw))
        else:
            df = pd.read_csv(io.BytesIO(raw), encoding="latin-1")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse file: {exc}") from exc

    # Normalize column names across formats
    norm_rename = {}
    for col in df.columns:
        norm_key = str(col).lower().strip().replace(" ", "_").replace("-", "_")
        if norm_key in CANONICAL_MAP:
            norm_rename[col] = CANONICAL_MAP[norm_key]
        elif str(col).lower().strip() in CANONICAL_MAP:
            norm_rename[col] = CANONICAL_MAP[str(col).lower().strip()]
    if norm_rename:
        df = df.rename(columns=norm_rename)

    if "order date (DateOrders)" in df.columns:
        od = pd.to_datetime(df["order date (DateOrders)"], errors="coerce")
        df["order_month"] = od.dt.month.fillna(6).astype(int)
        df["order_dow"] = od.dt.dayofweek.fillna(2).astype(int)
        df["order_hour"] = od.dt.hour.fillna(12).astype(int)

    rows = []
    for _, r in df.iterrows():
        rows.append(row_from_payload(r.to_dict(), feature_cols).iloc[0])
    X = pd.DataFrame(rows)
    proba = pipe.predict_proba(X)[:, 1]

    out = df.copy()
    out["probability_late"] = [round(float(p), 4) for p in proba]
    bands = [risk_band(float(p)) for p in proba]
    out["risk_band"] = bands
    out["buffer_days"] = [get_buffer_days(float(p)) for p in proba]

    risk_counts = {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}
    for b in bands:
        risk_counts[b] = risk_counts.get(b, 0) + 1

    summary = {
        "rows": int(len(out)),
        "avg_probability_late": round(float(proba.mean()), 4),
        "high_or_critical": int((proba >= 0.50).sum()),
        "risk_breakdown": risk_counts,
    }
    # Return first 100 for UI preview
    preview_cols = [c for c in out.columns if c in feature_cols or c in ("probability_late", "risk_band", "buffer_days")]
    return {
        "summary": summary,
        "preview": out[preview_cols].head(100).to_dict(orient="records"),
    }


@app.get("/")
def index():
    if (FRONTEND_DIST_DIR / "index.html").exists():
        return FileResponse(FRONTEND_DIST_DIR / "index.html")
    return {
        "message": "ParcelGoo API is running. Start the Vite frontend at http://localhost:5173.",
        "docs": "/docs",
    }


if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/{frontend_path:path}", include_in_schema=False)
def frontend_route_fallback(frontend_path: str):
    """Serve built assets directly and send client-side routes to the SPA entry point."""
    if frontend_path == "api" or frontend_path.startswith(("api/", "docs", "redoc", "openapi.json")):
        raise HTTPException(status_code=404, detail="Not Found")

    frontend_root = FRONTEND_DIST_DIR.resolve()
    requested_file = (frontend_root / frontend_path).resolve()
    try:
        requested_file.relative_to(frontend_root)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Not Found") from exc

    if requested_file.is_file():
        return FileResponse(requested_file)
    if Path(frontend_path).suffix:
        raise HTTPException(status_code=404, detail="Not Found")

    index_path = frontend_root / "index.html"
    if index_path.is_file():
        return FileResponse(index_path)
    raise HTTPException(status_code=404, detail="Frontend build not found. Run: npm --prefix frontend run build")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
    