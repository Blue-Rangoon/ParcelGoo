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

## 👥 Team

<div align="center">
  
  <!-- Row 1: 3 Members -->
  <table align="center">
    <tr>
      <!-- Sadia Shoaib -->
      <td align="center" width="220" style="border: 1px solid #30363d; border-radius: 10px; background-color: #0d1117; padding: 15px; vertical-align: top;">
        <a href="https://github.com/Sadia-Shoaib">
          <img src="https://github.com/Sadia-Shoaib.png" width="90" style="border-radius: 50%; border: 3px solid #58a6ff;" alt="Sadia Shoaib Avatar"/>
          <br /><br />
          <font size="3" color="#58a6ff"><b>Sadia Shoaib</b></font>
        </a>
        <br />
        <font size="2" color="#8b949e">Lead Developer</font>
        <br /><br />
        <a href="https://github.com/Sadia-Shoaib">
          <img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub Profile" />
        </a>
        <a href="https://www.linkedin.com/in/sadia-shoaib-/">
          <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn Profile" />
        </a>
      </td>
      <!-- Saad Ali Rizvi -->
      <td align="center" width="220" style="border: 1px solid #30363d; border-radius: 10px; background-color: #0d1117; padding: 15px; vertical-align: top;">
        <a href="https://github.com/Blue-Rangoon">
          <img src="https://github.com/Blue-Rangoon.png" width="90" style="border-radius: 50%; border: 3px solid #58a6ff;" alt="Saad Ali Rizvi Avatar"/>
          <br /><br />
          <font size="3" color="#58a6ff"><b>Saad Ali Rizvi</b></font>
        </a>
        <br />
        <font size="2" color="#8b949e">Frontend Developer</font>
        <br /><br />
        <a href="https://github.com/Blue-Rangoon">
          <img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub Profile" />
        </a>
        <a href="https://linkedin.com/saad-ali-rizvi">
          <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn Profile" />
        </a>
      </td>

 
  </table>
  
  <br />

  <!-- Row 2: 2 Members -->
  <table align="center">
            <!-- Laiba Idrees -->
      <td align="center" width="220" style="border: 1px solid #30363d; border-radius: 10px; background-color: #0d1117; padding: 15px; vertical-align: top;">
        <a href="https://github.com/laiba7826">
          <img src="https://github.com/laiba7826.png" width="90" style="border-radius: 50%; border: 3px solid #58a6ff;" alt="Laiba Idrees Avatar"/>
          <br /><br />
          <font size="3" color="#58a6ff"><b>Laiba Idrees</b></font>
        </a>
        <br />
        <font size="2" color="#8b949e">Backend Engineer</font>
        <br /><br />
        <a href="https://github.com/laiba7826">
          <img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub Profile" />
        </a>
        <a href="https://www.linkedin.com/in/laiba-idrees-a14758319">
          <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn Profile" />
        </a>
      </td>
       <t>
      <!-- Syed Anas Hasan -->
      <td align="center" width="220" style="border: 1px solid #30363d; border-radius: 10px; background-color: #0d1117; padding: 15px; vertical-align: top;">
        <a href="https://github.com/24fa-035-se-cell">
          <img src="https://github.com/24fa-035-se-cell.png" width="90" style="border-radius: 50%; border: 3px solid #58a6ff;" alt="Syed Anas Hasan Avatar"/>
          <br /><br />
          <font size="3" color="#58a6ff"><b>Syed Anas Hasan</b></font>
        </a>
        <br />
        <font size="2" color="#8b949e">Integration & Technical Specialist</font>
        <br /><br />
        <a href="https://github.com/24fa-035-se-cell">
          <img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub Profile" />
        </a>
        <a href="https://www.linkedin.com/in/anas19/">
          <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn Profile" />
        </a>
      </td>
    </t>