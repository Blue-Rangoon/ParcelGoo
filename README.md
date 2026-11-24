# ParcelGo

Probabilistic prediction of e-commerce delivery delays — leak-free AI/ML on supply-chain datasets, with a seller dashboard for win–win customer ETAs.

## Key Features & AI / Statistical Foundations

- **Calibrated Probabilistic Engine**: Produces a true posterior delay probability $P(\text{Late} \mid \mathbf{x})$, not a naive binary label. Evaluated via Brier score calibration loss, ROC-AUC, and precision/recall.
- **Strict Leak-Free Guarantees**: Eliminates data leakage traps common in logistics datasets (strictly excludes `Days for shipping (real)`, `Delivery Status`, and post-dispatch timestamps).
- **Win-Win Seller & Buyer Architecture**:
  - **Sellers**: Prevents late-delivery penalties and negative ratings on platforms (Amazon, TikTok Shop, Shopify) by dynamically adjusting buffer days or flagging carrier bottlenecks.
  - **Buyers**: Accurate, transparent delivery windows prevent broken promises and boost repeat customer retention.
- **Multi-Format Ingestion**: Supports training and batch scoring across **CSV**, **Excel (.xlsx, .xls)**, and **XML (.xml)** files with automated column alias mapping.

## Setup & Execution (Windows PowerShell)

```powershell
cd "C:\Users\Tesla Laptops\Desktop\ParcelGo"

# 1) Virtual environment & dependencies
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2) Model Training (Auto-detects format: CSV, Excel, or XML)
# Option A: Full Kaggle DataCo dataset (CSV)
python train_model.py

# Option B: Custom Excel or XML dataset
python train_model.py --data test_data/sample_train.xlsx
python train_model.py --data test_data/sample_train.xml

# 3) Run Automated Senior QA Test Suite
python -m unittest test_parcelgo.py -v

# 4) Launch FastAPI Backend + Web Dashboard
uvicorn app:app --host 127.0.0.1 --port 8001
```

> **Note on Ports**: If port 8000 is occupied by a background system process, use port `8001` (e.g. `http://127.0.0.1:8001`).

- **Dashboard UI**: [http://127.0.0.1:8001](http://127.0.0.1:8001)
- **Interactive Swagger API Docs**: [http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs)

## Sample Test Files for Batch Upload

Ready-to-use sample batch files are located in `test_data/`:
- `test_data/test_orders.csv`
- `test_data/test_orders.xlsx`
- `test_data/test_orders.xml`

You can attach and test any of these files directly via the **Batch upload** section on the dashboard UI.

## Project Structure

```
ParcelGo/
├── DataCoSupplyChainDataset.csv   # Full training data (~63k orders)
├── train_model.py                 # Multi-format training pipeline (CSV/Excel/XML)
├── app.py                         # FastAPI backend with lifespan warmup & win-win logic
├── static/                        # Frontend UI (HTML5, CSS3, Modern JavaScript)
│   ├── index.html
│   ├── style.css
│   └── app.js
├── models/                        # Serialized model & evaluation metadata
│   ├── delay_model.joblib
│   └── model_meta.json
├── test_data/                     # Sample CSV, Excel, XML training & test files
│   ├── sample_train.xlsx
│   ├── sample_train.xml
│   ├── test_orders.csv
│   ├── test_orders.xlsx
│   └── test_orders.xml
├── test_parcelgo.py               # Comprehensive 10-point test suite
└── requirements.txt               # Dependencies
```

---

## Project Structure

ParcelGo/
│
├── frontend/                       # NEW React + Vite frontend
│   ├── public/
│   │   └── favicon.png             # Your own favicon
│   │
│   ├── src/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   ├── main.tsx
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── models/
│   ├── delay_model.joblib
│   └── model_meta.json
│
├── test_data/
├── app.py
├── train_model.py
├── test_parcelgo.py
├── requirements.txt
├── DataCoSupplyChainDataset.csv
├── DescriptionDataCo.csv
├── tokenized_access_logs.csv
├── .gitignore
└── README.md


> https://01a20e5f-510b-741b-bba2-d2e8bebd08cb.arena.site/ (NEW FRONTEND)