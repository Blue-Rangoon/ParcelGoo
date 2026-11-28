# ParcelGoo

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
cd "C:\Users\Tesla Laptops\Desktop\ParcelGoo"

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
python -m unittest test_ParcelGoo.py -v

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

```bash
├── frontend
│   ├── public
│   │   └── favicon.png
│   ├── src
│   │   ├── components
│   │   │   ├── BrandLogo.tsx
│   │   │   ├── ChartCanvas.tsx
│   │   │   └── SocialIcons.tsx
│   │   ├── context
│   │   │   └── ThemeContext.tsx
│   │   ├── pages
│   │   │   ├── dashboard
│   │   │   │   ├── BatchSection.tsx
│   │   │   │   ├── InsightsSection.tsx
│   │   │   │   ├── ModelPerformanceSection.tsx
│   │   │   │   ├── OverviewSection.tsx
│   │   │   │   └── PredictionSection.tsx
│   │   │   ├── AuthPages.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   └── LandingPage.tsx
│   │   ├── services
│   │   │   ├── api.ts
│   │   │   └── auth.ts
│   │   ├── utils
│   │   │   └── cn.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── models
│   ├── delay_model.joblib
│   └── model_meta.json
├── test_data
│   ├── sample_train.xml
│   ├── test_orders.csv
│   └── test_orders.xml
├── .gitignore
├── DataCoSupplyChainDataset.csv
├── DescriptionDataCoSupplyChain.csv
├── LICENSE
├── README.md
├── app.py
├── requirements.txt
├── test_ParcelGoo.py
├── tokenized_access_logs.csv
└── train_model.py
```

> View Frontend: https://ParcelGooo.vercel.app/

```bash
  {
    name: 'Sadia Shoaib',
    role: 'Lead ML Engineer',
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTqY45ki02_20qZxFa4fLFz7gxY0nUUiEuNTKgFyX6k7ib_2Gek',
    social: {
      linkedin: 'https://linkedin.com/in/sadia-shoaib-/',
      gmail: 'mailto:sadiashoaib985@gmail.com',
      instagram: 'https://instagram.com/edits_by_sadia__/',
      github: 'https://github.com/sadia-shoaib/',
    },
  },
  {
    name: 'Saad Ali Rizvi',
    role: 'Frontend Designer',
    image:
      'https://images.assetsdelivery.com/compings_v2/gmast3r/gmast3r1411/gmast3r141100350.jpg',
    social: {
      linkedin: 'https://linkedin.com/in/saad-ali-rizvi/',
      gmail: 'mailto:saadalirizvi2@gmail.com',
      instagram: 'https://instagram.com/whoamisaad/',
      github: 'https://github.com/Blue-Rangoon/',
    },
  },
  {
    name: 'Laiba Idrees',
    role: 'Backend Engineer',
    image:
      'https://png.pngtree.com/png-vector/20220807/ourmid/pngtree-women-avatar-waring-hijab-png-image_6102780.png',
    social: {
      linkedin: 'https://linkedin.com/in/laiba-idrees-a14758319/',
      gmail: 'mailto:laibaidrees2006@gmail.com',
      instagram: 'https://instagram.com',
      github: 'https://github.com/laiba7826/',
    },
  },
  {
    name: 'Syed Anas Hasan',
    role: 'Research and Documentation',
    image:
      'https://thumbs.dreamstime.com/b/businessman-profile-icon-male-portrait-flat-design-vector-illustration-47075627.jpg',
    social: {
      linkedin: 'https://linkedin.com/in/anas19/',
      gmail: 'mailto:sanashasan1990@gmail.com',
      instagram: 'https://instagram.com',
      github: 'https://github.com/24fa-035-se-cell/',
    },
  },

```