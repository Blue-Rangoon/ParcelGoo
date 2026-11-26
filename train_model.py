"""
Train a leak-free probabilistic late-delivery model on DataCoSupplyChainDataset.csv.

Leakage columns excluded:
  - Days for shipping (real)
  - Delivery Status
  - shipping date (DateOrders)
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    classification_report,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OrdinalEncoder

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "DataCoSupplyChainDataset.csv"
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "delay_model.joblib"
META_PATH = MODEL_DIR / "model_meta.json"

CANONICAL_MAP = {
    "shipping_mode": "Shipping Mode",
    "shippingmode": "Shipping Mode",
    "order_region": "Order Region",
    "orderregion": "Order Region",
    "market": "Market",
    "category_name": "Category Name",
    "categoryname": "Category Name",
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
    "late_risk": "Late_delivery_risk",
    "target": "Late_delivery_risk",
}

CATEGORICAL = [
    "Shipping Mode",
    "Order Region",
    "Market",
    "Category Name",
    "Customer Segment",
    "Type",
    "Order Country",
]
NUMERIC = [
    "Days for shipment (scheduled)",
    "Order Item Quantity",
    "Product Price",
    "Order Item Discount Rate",
    "order_month",
    "order_dow",
    "order_hour",
]
FEATURE_COLS = CATEGORICAL + NUMERIC
TARGET = "Late_delivery_risk"


def load_and_prepare(path: Path | str = DATA_PATH) -> pd.DataFrame:
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(f"Dataset file not found: {path}")

    suffix = path.suffix.lower()
    print(f"Reading dataset ({suffix or 'csv'}) from {path}...")
    if suffix in (".xlsx", ".xls"):
        df = pd.read_excel(path)
    elif suffix == ".xml":
        df = pd.read_xml(path)
    else:
        df = pd.read_csv(path, encoding="latin-1", low_memory=False)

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

    # Drop canceled / fraud — never delivered, label forced to 0
    if "Order Status" in df.columns:
        bad = df["Order Status"].isin(["CANCELED", "SUSPECTED_FRAUD"])
        df = df.loc[~bad].copy()

    # One row per order (all items share shipping + late label)
    if "Order Id" in df.columns:
        df = df.drop_duplicates(subset=["Order Id"], keep="first")

    if "order date (DateOrders)" in df.columns:
        order_date = pd.to_datetime(df["order date (DateOrders)"], errors="coerce")
        df["order_month"] = order_date.dt.month.fillna(1).astype(int)
        df["order_dow"] = order_date.dt.dayofweek.fillna(0).astype(int)
        df["order_hour"] = order_date.dt.hour.fillna(12).astype(int)
        df["order_ts"] = order_date
        df = df.sort_values("order_ts", na_position="last")
    else:
        for c, default_val in [("order_month", 6), ("order_dow", 2), ("order_hour", 12)]:
            if c not in df.columns:
                df[c] = default_val

    for col in CATEGORICAL:
        if col not in df.columns:
            df[col] = "Unknown"
        else:
            df[col] = df[col].astype(str).fillna("Unknown")

    for col in NUMERIC:
        if col not in df.columns:
            df[col] = 0
        else:
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)

    if TARGET not in df.columns:
        raise ValueError(f"Target column '{TARGET}' missing from dataset.")

    df[TARGET] = pd.to_numeric(df[TARGET], errors="coerce").fillna(0).astype(int)
    return df.reset_index(drop=True)


def build_pipeline() -> Pipeline:
    pre = ColumnTransformer(
        transformers=[
            (
                "cat",
                OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1),
                CATEGORICAL,
            ),
            ("num", "passthrough", NUMERIC),
        ]
    )
    # Fast histogram GBM — good probabilities without slow CV calibration
    clf = HistGradientBoostingClassifier(
        max_iter=120,
        max_depth=6,
        learning_rate=0.08,
        random_state=42,
    )
    return Pipeline([("pre", pre), ("clf", clf)])


def main() -> None:
    parser = argparse.ArgumentParser(description="Train ParcelGoo delay model on CSV, Excel, or XML dataset")
    parser.add_argument(
        "--data",
        "-d",
        type=str,
        default=str(DATA_PATH),
        help="Path to training dataset (.csv, .xlsx, or .xml)",
    )
    args = parser.parse_args()

    data_file = Path(args.data)
    print(f"Loading dataset from: {data_file}")
    df = load_and_prepare(data_file)
    print(f"Orders after cleanup: {len(df):,}")

    X = df[FEATURE_COLS]
    y = df[TARGET]

    # Time-aware or sequential split
    split_idx = max(int(len(df) * 0.8), 1)
    if split_idx >= len(df):
        split_idx = max(len(df) - 1, 1)

    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]

    print(f"Train: {len(X_train):,} | Test: {len(X_test):,}")
    print("Training HistGradientBoosting model...")
    pipe = build_pipeline()
    pipe.fit(X_train, y_train)

    if len(X_test) > 0 and len(y_test.unique()) > 1:
        proba = pipe.predict_proba(X_test)[:, 1]
        pred = (proba >= 0.5).astype(int)

        acc = accuracy_score(y_test, pred)
        auc = roc_auc_score(y_test, proba)
        brier = brier_score_loss(y_test, proba)

        print("\n=== Leak-free evaluation (time split) ===")
        print(f"Accuracy : {acc:.3f}")
        print(f"ROC-AUC  : {auc:.3f}")
        print(f"Brier    : {brier:.3f}  (lower = better calibrated probs)")
        print(classification_report(y_test, pred, digits=3))
    else:
        proba_tr = pipe.predict_proba(X_train)[:, 1]
        acc = accuracy_score(y_train, (proba_tr >= 0.5).astype(int))
        auc = 0.5 if len(y_train.unique()) <= 1 else roc_auc_score(y_train, proba_tr)
        brier = brier_score_loss(y_train, proba_tr)
        print("\n[Notice] Test split too small or single-class; using training metrics.")

    # Insight tables for the dashboard
    late_by_mode = (
        df.groupby("Shipping Mode")[TARGET]
        .agg(late_rate="mean", orders="count")
        .reset_index()
        .sort_values("late_rate", ascending=False)
    )
    late_by_region = (
        df.groupby("Order Region")[TARGET]
        .agg(late_rate="mean", orders="count")
        .reset_index()
        .sort_values("late_rate", ascending=False)
        .head(12)
    )

    # Form option lists from training data
    options = {col: sorted(df[col].astype(str).unique().tolist()) for col in CATEGORICAL}

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": pipe,
            "feature_cols": FEATURE_COLS,
            "categorical": CATEGORICAL,
            "numeric": NUMERIC,
            "options": options,
            "insights": {
                "late_by_mode": late_by_mode.to_dict(orient="records"),
                "late_by_region": late_by_region.to_dict(orient="records"),
                "overall_late_rate": float(y.mean()),
                "n_orders": int(len(df)),
            },
        },
        MODEL_PATH,
    )

    meta = {
        "accuracy": round(float(acc), 4),
        "roc_auc": round(float(auc), 4),
        "brier_score": round(float(brier), 4),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "overall_late_rate": round(float(y.mean()), 4),
        "n_orders": int(len(df)),
        "features": FEATURE_COLS,
        "note": "Leak-free: excluded real shipping days, delivery status, shipping date",
    }
    META_PATH.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"\nSaved model -> {MODEL_PATH}")
    print(f"Saved meta  -> {META_PATH}")


if __name__ == "__main__":
    main()
