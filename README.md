<div align="center">

# ParcelGoo - Analysis & Prediction Portal

<p align="center">
  <img src="https://readme-typing-svg.herokuapp.com/?lines=ParcelGoo+Analysis+%26+Prediction+Portal;Predictive+Analytics+Platform;Data-Driven+Insights;ML-Powered+Forecasting&center=true&width=520&height=45" alt="ParcelGoo typing banner">
</p>

*Machine Learning-Powered Predictive Analysis Platform*

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/docs/handbook/jsx.html)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-Framework-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

[![Last Commit](https://img.shields.io/github/last-commit/Blue-Rangoon/ParcelGoo?style=for-the-badge&color=f39c12)](https://github.com/Blue-Rangoon/ParcelGoo/commits/main)
[![Stars](https://img.shields.io/github/stars/Blue-Rangoon/ParcelGoo?style=for-the-badge&color=9b59b6)](https://github.com/Blue-Rangoon/ParcelGoo/stargazers)
[![Contributors](https://img.shields.io/github/contributors/Blue-Rangoon/ParcelGoo?style=for-the-badge&color=1abc9c)](https://github.com/Blue-Rangoon/ParcelGoo/graphs/contributors)
[![Issues](https://img.shields.io/github/issues/Blue-Rangoon/ParcelGoo?style=for-the-badge&logo=github&color=red)](https://github.com/Blue-Rangoon/ParcelGoo/issues)
[![License](https://img.shields.io/badge/License-AGPLv3.0-green?style=for-the-badge)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Active-success?style=for-the-badge)](https://github.com/Blue-Rangoon/ParcelGoo)

</div>

---

# Intro
ParcelGoo helps e-commerce sellers understand delivery-delay risk using historical shipping data and pre-shipment order details. 

> 💡 **Live Demo:** [ParcelGoo - Analysis & Prediction Portal](https://parcelgoo.vercel.app/) *(Live Website)*


## The Problem

Delivery estimates based on a single average can hide meaningful differences between shipping modes, destinations, and order attributes. Late shipments can hurt customer trust and create extra work for sellers, while overly cautious estimates can make a store less competitive.

## What ParcelGoo Does

ParcelGoo analyzes order details before dispatch and estimates the probability of late delivery. The dashboard turns those estimates and historical outcomes into practical views for sellers:

- Review historical order volume, late-delivery rates, and shipping-mode patterns.
- Enter an individual order to see its estimated late-delivery risk and the factors used in the prediction.
- Explore seller insights across shipping modes, regions, categories, and time.
- Upload CSV, Excel (`.xlsx`), or XML files for batch scoring.
- Review model-performance metrics, including Brier score and ROC-AUC.

The model excludes post-dispatch outcomes such as `Days for shipping (real)` and `Delivery Status` from prediction inputs to avoid data leakage. Its probabilities are model estimates, not delivery guarantees, and are not post-hoc calibrated.

# A look into it

The landing page introduces the delivery-risk workflow and links into the seller workspace.

![ParcelGoo landing page](./screenshots/landing.png)

### Seller login

The sign-in screen for returning sellers.

![ParcelGoo seller login](./screenshots/login.png)

### Dashboard

#### Overview

Historical order totals, late and on-time rates, and shipping-mode comparisons.

![Dashboard overview](./screenshots/dash1.png)

#### Individual prediction

Enter pre-shipment details and review the estimated late-delivery probability.

![Individual delivery-risk prediction](./screenshots/dash2.png)

#### Seller insights

Explore historical patterns by order month, shipping mode, and outcome.

![Seller insights dashboard](./screenshots/dash3.png)

#### Batch analysis

Upload a CSV, Excel, or XML order file and review the expected input schema.

![Batch analysis dashboard](./screenshots/dash4.png)

### Crew on the deck

Meet the team behind ParcelGoo.

![ParcelGoo team](./screenshots/team.png)

---

<!-- Add dashboard2.png through dashboard5.png, bot.png, and team.png here when available, in that order. -->

## Key Features & AI / Statistical Foundations

- **Probabilistic Engine**: Estimates $P(\text{Late} \mid \mathbf{x})$ with HistGradientBoosting and evaluates the scores using Brier score and ROC-AUC. The current model is not post-hoc calibrated.
- **Strict Leak-Free Guarantees**: Eliminates data leakage traps common in logistics datasets (strictly excludes `Days for shipping (real)`, `Delivery Status`, and post-dispatch timestamps).
- **Win-Win Seller & Buyer Architecture**:
  - **Sellers**: Prevents late-delivery penalties and negative ratings on platforms (Amazon, TikTok Shop, Shopify) by dynamically adjusting buffer days or flagging carrier bottlenecks.
  - **Buyers**: Accurate, transparent delivery windows prevent broken promises and boost repeat customer retention.
- **Multi-Format Ingestion**: Supports training and batch scoring across **CSV**, **Excel (.xlsx, .xls)**, and **XML (.xml)** files with automated column alias mapping.

## Setup & Execution (Windows PowerShell)

The project has no database requirement. To run the frontend and backend together on one port, FastAPI serves the production frontend build as well as the API.

**First-time setup** — run from the project root:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
npm --prefix frontend install
```

**Start the integrated app** — from the project root, activate the virtual environment if needed, then run this single command:

```powershell
.\.venv\Scripts\Activate.ps1
python app.py
```

`python app.py` builds the React frontend into `frontend/dist`, then starts FastAPI with the built frontend and API on the same origin. Run it from the ParcelGo project root (the folder containing `app.py`), not from `frontend`. Open:

- **App**: [http://127.0.0.1:8000](http://127.0.0.1:8000) — use this integrated URL; do not open the Vite port for the one-command workflow
- **Interactive Swagger API docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Health check**: [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)

Stop the integrated app with **Ctrl+C**. Re-run `python app.py` after frontend changes so the production build is refreshed. The dashboard reads aggregate statistics from the included `DataCoSupplyChainDataset.csv`; individual and batch predictions use the saved model in `models/`. The dashboard API default is `127.0.0.1:8000` to avoid Windows `localhost` resolving to IPv6 while the server is listening on IPv4. A previously saved default of `localhost:8000` is automatically updated.

Directly refreshing a client-side route such as `/login`, `/create-account`, or `/dashboard` serves the SPA entrypoint; unknown `/api/*` endpoints still return API 404 responses.

For frontend hot reload during development only, run the API with `python -m uvicorn app:app --reload --host 127.0.0.1 --port 8000` and the frontend separately with `npm --prefix frontend run dev`. The Vite development server normally runs at `http://localhost:5173`; FastAPI CORS allows this development origin.

The notebook’s descriptive statistics, conditional probability/Bayes, binomial, and Poisson calculations are adapted to the dataset’s observed order labels. Its embedded sample includes synthetic weather and distance factors that are not columns in the DataCo CSV, so those factors are not presented as real dataset results.

## Vercel Deployment

The root [vercel.json](./vercel.json) declares separate `frontend` (Vite) and `app` (FastAPI) services. It sends `/api/*` and FastAPI documentation routes to the backend service; all other paths route through the frontend service root. [frontend/vercel.json](./frontend/vercel.json) provides Vite's SPA deep-link fallback when Vercel is configured with `frontend` as the project's Root Directory. The frontend uses the same deployment origin for its API requests on Vercel, and uses `127.0.0.1:8000` for local integrated/development runs.

For the multi-service setup, connect the repository using Vercel's multi-service project flow and keep the repository root as the configuration location. If deploying only the Vite frontend as a regular Vercel project, set its Root Directory to `frontend` and configure the FastAPI backend as a separately hosted service; local `127.0.0.1:8000` is not reachable by the deployed website. The included DataCo CSV is about 96 MB; confirm the Python function bundle remains within Vercel's current Python function size limit during the first deployment. Batch uploads may also be constrained by the platform's request-body limit.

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
│   │   ├── mascots
│   │   │   ├── crt-directions.webp
│   │   │   └── crt-reactions.webp
│   │   ├── 404-ghost.png
│   │   ├── favicon.png
│   │   └── favicon.svg
│   ├── src
│   │   ├── components
│   │   │   ├── BrandLogo.tsx
│   │   │   ├── ChartCanvas.tsx
│   │   │   ├── SeasonalBackdrop.tsx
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
│   │   │   ├── LandingPage.tsx
│   │   │   ├── NotFoundPage.css
│   │   │   ├── NotFoundPage.tsx
│   │   │   ├── PlaygroundPage.css
│   │   │   ├── PlaygroundPage.tsx
│   │   │   ├── TeamPage.css
│   │   │   └── TeamPage.tsx
│   │   ├── services
│   │   │   ├── api.ts
│   │   │   └── auth.ts
│   │   ├── utils
│   │   │   └── cn.ts
│   │   ├── App.tsx
│   │   ├── SaberCursor.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── tsconfig.json
│   ├── vercel.json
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
├── ParcelGoo collab file.ipynb
├── README.md
├── app.py
├── requirements.txt
├── test_parcelgo.py
├── tokenized_access_logs.csv
├── train_model.py
└── vercel.json
```
---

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
  
  <t/>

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
    </tr>
</table>



## Built with ♥ and lots of Chai.

<div align="center">

*Built with passion by Student Development Team*

![Typescript](https://img.shields.io/badge/Made%20with-Typescript-3776AB?style=for-the-badge&logo=typescript&logoColor=white)
![Flask](https://img.shields.io/badge/Made%20with-Python-000000?style=for-the-badge&logo=python&logoColor=white)
![Love](https://img.shields.io/badge/Made%20with-♥-FF6B6B?style=for-the-badge)

*© 2026 ParcelGoo - E-Comm Analysis Dashboard. All rights reserved.*

  