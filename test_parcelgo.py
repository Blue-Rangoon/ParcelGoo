"""
ParcelGoo Verification & Quality Assurance Suite
Senior Engineering Test Suite for AI & Probabilistic Statistics Engine

Tests:
1. Model Artifact & Pipeline Integrity
2. Mathematical & Statistical Bounds (0 <= P(Late) <= 1, calibration validity)
3. Leak-free Feature Contract (prevents target leakage)
4. Multi-format batch ingestion (CSV, Excel .xlsx, XML .xml)
5. API Contract & Win-Win Decision Recommendation Verification
"""

import asyncio
import io
import json
import unittest
from pathlib import Path

import joblib
import pandas as pd
from fastapi import UploadFile
from fastapi.testclient import TestClient

from app import (
    advice,
    app,
    get_buffer_days,
    health,
    load_bundle,
    meta,
    predict,
    predict_batch,
    risk_band,
    row_from_payload,
    simulate_modes,
    dataset_analytics,
    normalize_dict_keys,
)
from train_model import FEATURE_COLS, TARGET, load_and_prepare


class TestParcelGooModelAndPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bundle = load_bundle()
        cls.pipe = cls.bundle["pipeline"]
        cls.features = cls.bundle["feature_cols"]

    def test_01_leak_free_features(self):
        """CRITICAL: Ensure no post-dispatch or delivery-outcome leakage."""
        forbidden_leakage = [
            "Days for shipping (real)",
            "Delivery Status",
            "shipping date (DateOrders)",
            "Late_delivery_risk",
        ]
        for col in forbidden_leakage:
            self.assertNotIn(
                col,
                self.features,
                f"Data leakage detected! Feature '{col}' must NEVER be used at order-time.",
            )

    def test_02_probability_bounds_and_calibration(self):
        """Verify model output is a valid mathematical probability in [0, 1]."""
        test_payloads = [
            {"Shipping Mode": "Standard Class", "Days for shipment (scheduled)": 4},
            {"Shipping Mode": "First Class", "Days for shipment (scheduled)": 1},
            {"Shipping Mode": "Second Class", "Days for shipment (scheduled)": 2},
            {"Shipping Mode": "Same Day", "Days for shipment (scheduled)": 0},
        ]
        for payload in test_payloads:
            X = row_from_payload(payload, self.features)
            proba = self.pipe.predict_proba(X)[0]
            p_on_time, p_late = proba[0], proba[1]

            # Probabilities sum to 1
            self.assertAlmostEqual(p_on_time + p_late, 1.0, places=4)
            # Within valid probability bounds [0, 1]
            self.assertGreaterEqual(p_late, 0.0)
            self.assertLessEqual(p_late, 1.0)

    def test_03_win_win_risk_banding_and_buffers(self):
        """Verify dynamic SLA buffer calculations protecting seller and buyer."""
        self.assertEqual(risk_band(0.10), "Low")
        self.assertEqual(get_buffer_days(0.10), 0)

        self.assertEqual(risk_band(0.35), "Medium")
        self.assertEqual(get_buffer_days(0.35), 1)

        self.assertEqual(risk_band(0.60), "High")
        self.assertEqual(get_buffer_days(0.60), 2)

        self.assertEqual(risk_band(0.85), "Critical")
        self.assertEqual(get_buffer_days(0.85), 3)


class TestParcelGooAPIEndpoints(unittest.TestCase):
    def test_04_health_endpoint(self):
        res = health()
        self.assertEqual(res["status"], "ok")
        self.assertTrue(res["model_ready"])

    def test_05_meta_endpoint(self):
        res = meta()
        self.assertIn("accuracy", res)
        self.assertIn("roc_auc", res)
        self.assertIn("brier_score", res)
        self.assertIn("options", res)
        self.assertIn("insights", res)

    def test_06_single_order_predict(self):
        order_payload = {
            "Shipping Mode": "Standard Class",
            "Order Region": "Western Europe",
            "Market": "Europe",
            "Category Name": "Sporting Goods",
            "Customer Segment": "Consumer",
            "Type": "DEBIT",
            "Order Country": "France",
            "Days for shipment (scheduled)": 4,
            "Order Item Quantity": 2,
            "Product Price": 99.99,
            "Order Item Discount Rate": 0.05,
            "order_hour": 14,
        }
        data = predict(order_payload)

        self.assertIn("probability_late", data)
        self.assertIn("probability_on_time", data)
        self.assertIn("risk_band", data)
        self.assertIn("buffer_days", data)
        self.assertIn("recommendation", data)
        self.assertIn("mode_comparison", data)

        self.assertIn("seller_action", data["recommendation"])
        self.assertIn("customer_promise", data["recommendation"])
        self.assertGreater(len(data["mode_comparison"]), 0)

    def test_07_batch_predict_csv(self):
        csv_file = Path("test_data/test_orders.csv")
        self.assertTrue(csv_file.exists(), "test_orders.csv missing")
        with open(csv_file, "rb") as f:
            uf = UploadFile(filename="test_orders.csv", file=io.BytesIO(f.read()))
            data = asyncio.run(predict_batch(uf))

        self.assertIn("summary", data)
        self.assertIn("preview", data)
        self.assertEqual(data["summary"]["rows"], 15)

    def test_08_batch_predict_excel(self):
        excel_file = Path("test_data/test_orders.xlsx")
        self.assertTrue(excel_file.exists(), "test_orders.xlsx missing")
        with open(excel_file, "rb") as f:
            uf = UploadFile(filename="test_orders.xlsx", file=io.BytesIO(f.read()))
            data = asyncio.run(predict_batch(uf))

        self.assertIn("summary", data)
        self.assertIn("preview", data)
        self.assertEqual(data["summary"]["rows"], 15)

    def test_09_batch_predict_xml(self):
        xml_file = Path("test_data/test_orders.xml")
        self.assertTrue(xml_file.exists(), "test_orders.xml missing")
        with open(xml_file, "rb") as f:
            uf = UploadFile(filename="test_orders.xml", file=io.BytesIO(f.read()))
            data = asyncio.run(predict_batch(uf))

        self.assertIn("summary", data)
        self.assertIn("preview", data)
        self.assertEqual(data["summary"]["rows"], 15)

    def test_10_dataset_training_loaders(self):
        """Verify load_and_prepare handles CSV, Excel, and XML for model training."""
        # 1. Excel loading
        df_xl = load_and_prepare("test_data/sample_train.xlsx")
        self.assertEqual(len(df_xl), 100)
        for col in FEATURE_COLS:
            self.assertIn(col, df_xl.columns)
        self.assertIn(TARGET, df_xl.columns)

        # 2. XML loading
        df_xml = load_and_prepare("test_data/sample_train.xml")
        self.assertEqual(len(df_xml), 100)
        for col in FEATURE_COLS:
            self.assertIn(col, df_xml.columns)
        self.assertIn(TARGET, df_xml.columns)

    def test_11_frontend_prediction_fields_map_to_model_features(self):
        mapped = normalize_dict_keys(
            {
                "product_category": "Electronics",
                "scheduled_shipping_days": 2,
                "quantity": 3,
                "discount_rate": 0.1,
            }
        )
        self.assertEqual(mapped["Category Name"], "Electronics")
        self.assertEqual(mapped["Days for shipment (scheduled)"], 2)
        self.assertEqual(mapped["Order Item Quantity"], 3)
        self.assertEqual(mapped["Order Item Discount Rate"], 0.1)

    def test_12_dataset_analytics_use_observed_orders_and_probability_formulas(self):
        result = dataset_analytics()
        self.assertEqual(result["dataset_name"], "DataCoSupplyChainDataset.csv")
        self.assertGreater(result["total_orders"], 0)
        self.assertEqual(
            result["late_orders"] + result["on_time_orders"],
            result["total_orders"],
        )
        self.assertEqual(sum(mode["orders"] for mode in result["shipping_modes"]), result["total_orders"])
        self.assertAlmostEqual(
            sum(mode["posterior_share"] for mode in result["shipping_modes"]),
            1.0,
            places=5,
        )
        self.assertAlmostEqual(
            sum(item["probability"] for item in result["binomial"]["pmf"]),
            1.0,
            places=6,
        )
        self.assertIn("weather", result["methodology"])

    def test_13_refreshing_spa_routes_serves_frontend_entrypoint(self):
        with TestClient(app) as client:
            for path in ("/login", "/create-account", "/dashboard", "/team"):
                with self.subTest(path=path):
                    response = client.get(path)
                    self.assertEqual(response.status_code, 200)
                    self.assertIn("<div", response.text)

    def test_14_missing_api_route_remains_a_json_404(self):
        with TestClient(app) as client:
            response = client.get("/api/unknown-route")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"detail": "Not Found"})


if __name__ == "__main__":
    unittest.main(verbosity=2)

