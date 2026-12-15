# Project No: 1 — Sales Performance Dashboard (HCLTech Career Shaper)

**Student:** Rishank &nbsp;|&nbsp; **Section:** AIML B &nbsp;|&nbsp; **Roll No:** `250032530156`  
**Live Dashboard:** https://sales-performance-dashboard-mu.vercel.app &nbsp;|&nbsp; **Dataset Proof PDF:** `Dataset_Proof_and_Metadata_Report.pdf` &nbsp;|&nbsp; **Tech Stack PDF:** `Project_1_Tech_Stack_and_Frontend.pdf`

An industry-grade **Sales Performance Dashboard** built on the `retail_customer_sales_dataset.csv` dataset (`7,084` raw rows → `7,000` reconciled transactions across 2023–2024), combining **Python (pandas) data cleaning**, an **Oracle SQL Star Schema warehouse**, **Power BI DAX/M blueprints**, and a **Vercel-ready interactive React + TypeScript analytics dashboard**.

---

## Key Metrics & Reconciliation Proof

| Metric | Verified Value | Acceptance Target |
|---|---:|---|
| **Total Sales (Net)** | **₹76,731,189.27** (`₹7.67 Cr`) | Matches source within **0.1%** (**0.0000% variance**) |
| **Total Profit** | **₹25,127,882.66** (`₹2.51 Cr`) | `Sales - Cost = Profit` verified across 100% of rows |
| **Profit Margin %** | **32.75%** | Computed dynamically across all slicers |
| **Total Orders** | **7,000** (`84` duplicate rows removed) | Unique `Transaction_ID`s (`TXN200000`–`TXN206999`) |
| **Units Sold** | **21,068** | Reconciled across CSV, SQL, and Dashboard |
| **Average Order Value** | **₹10,961.60** | 8 Executive KPI cards total |
| **Return Rate / Avg Rating** | **12.57%** / **3.09 / 5.0** | Interactive 6-dimension slicers + Geo drill-down |

---

## Project Structure

```text
sales-performance-dashboard/
├── data/
│   ├── raw/retail_customer_sales_dataset.csv   # Original 7,084-row dataset
│   ├── cleaned/
│   │   ├── retail_sales_cleaned.csv            # 7,000 clean transactions
│   │   ├── dim_customers.csv                   # 1,576 unique customers
│   │   ├── dim_products.csv                    # 25 products across 5 categories
│   │   ├── dim_geography.csv                   # 48 locations (4 regions, 16 states)
│   │   ├── dim_date.csv                        # 731 calendar days (2023–2024)
│   │   └── fact_sales.csv                      # 7,000 star-schema fact rows
│   └── data_quality_summary.json               # Machine-readable audit & reconciliation
├── scripts/
│   └── clean_sales_data.py                     # Reproducible pandas ETL & reconciliation script
├── notebooks/
│   └── sales_cleaning_and_eda.ipynb            # Jupyter notebook with test assertions & EDA
├── sql/
│   ├── 01_ddl_star_schema.sql                  # Oracle SQL DDL (Staging + Star Schema)
│   ├── 02_load_data.sql                        # Oracle SQL*Loader + idempotent MERGE ETL
│   ├── 03_analytical_queries.sql               # JOINs, GROUP BY, ROLLUP, RANK/LAG/Running Sum
│   └── 04_views.sql                            # BI reporting & reconciliation views
├── powerbi/
│   ├── DAX_MEASURES.md                         # Power BI DAX formulas for KPIs & Top 10
│   └── power_query_cleaning.m                  # Power Query M script matching Python ETL
├── docs/
│   ├── PROBLEM_STATEMENT_AND_KPIS.md
│   ├── STAR_SCHEMA.md
│   ├── DATA_QUALITY_REPORT.md
│   └── INSIGHTS_SUMMARY.md
├── public/data/sales_data.json                 # Compact dataset served by Vercel dashboard
├── src/                                        # Vite + React + TypeScript + Tailwind dashboard
├── streamlit_app.py                            # Python Streamlit + Plotly interactive dashboard
├── requirements.txt                            # Python dependencies (pandas, streamlit, plotly)
├── package.json
└── vercel.json
```

---

## Features Built Into the Dashboard

1. **8 Executive KPI Cards**: Total Sales, Total Profit, Profit Margin %, Total Orders, Units Sold, Average Order Value, Return Rate %, and Avg Rating & Delivery SLA.
2. **6 Interactive Slicers**: Order Year, Region, Product Category, Customer Segment, Payment Method, Delivery Mode & Return Status (plus active filter pills & Reset).
3. **Interactive Visualizations**:
   - **Monthly Sales & Profit Trend** (24 months with MoM Growth % tooltip & click-to-filter)
   - **Geographic Drill-Down** (`Region → State → City` with clickable breadcrumb)
   - **Top 10 Products** (switchable between Revenue, Profit, and Units Sold)
   - **Category Donut, Customer Segment Mix & Payment Channel Breakdown**
4. **Product & Transaction Ledger Tab**: Searchable, sortable SKU performance matrix + paginated transaction ledger + **Export Filtered CSV**.
5. **Data Quality & Star Schema Tab**: Live cross-layer reconciliation table, visual Star Schema diagram, and full test-case remediation log.
6. **Dynamic Multi-Year CSV Upload & Pipeline**:
   - **In the Live Dashboard (Vercel)**: Click **Add / Update CSV** in the top bar to upload next year's CSV (e.g., `2025` or `2026`). The built-in ETL engine automatically cleans, deduplicates on `Transaction_ID`, normalizes dates/regions/genders, updates all KPIs/charts/Year slicers, and persists in browser storage.
   - **In the Repo Pipeline (Permanent Update)**: Drop any new `.csv` files into `data/raw/` (e.g., `data/raw/retail_sales_2025.csv`), run `python3 scripts/clean_sales_data.py`, and push to GitHub — Vercel auto-redeploys with the merged multi-year dataset.

---

## Quick Start & Deployment (GitHub + Vercel)

### 1. Run Locally (React/Vercel OR Streamlit)
```bash
# Re-run Python cleaning & reconciliation pipeline (optional)
python3 scripts/clean_sales_data.py

# Option A: Run Python Streamlit Dashboard
pip install -r requirements.txt
streamlit run streamlit_app.py

# Option B: Run React + Vite Dashboard
npm install
npm run dev
```

### 2. Push to GitHub
```bash
git init
git add .
git commit -m "feat: industry-grade sales performance dashboard with ETL, Oracle SQL & Vercel UI"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/sales-performance-dashboard.git
git push -u origin main
```

### 3. Deploy to Vercel
- **Via Vercel Dashboard**: Import your GitHub repository on [vercel.com/new](https://vercel.com/new). Vercel automatically detects `vercel.json` (Vite framework, `npm run build`, output directory `dist`) — click **Deploy**.
- **Via Vercel CLI**:
```bash
npx vercel --prod
```
