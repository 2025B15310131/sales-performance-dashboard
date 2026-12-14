# 10-Minute Power BI Desktop (`.pbix`) Build Guide

Because Microsoft Power BI Desktop only runs on Windows, follow these exact steps on **any Windows PC** (college lab PC, friend's Windows laptop, or Parallels/UTM Windows VM on Mac) to produce a genuine `.pbix` file in ~10 minutes using our pre-cleaned Star Schema CSVs.

---

## Step 1: Load the 5 Pre-Cleaned Star Schema CSVs
1. Open **Power BI Desktop** → **Home → Get Data → Text/CSV**.
2. Load these 5 files from `data/cleaned/` (click **Load** directly — they are already cleaned with 0 nulls and 0 duplicates!):
   - `fact_sales.csv`
   - `dim_customers.csv`
   - `dim_products.csv`
   - `dim_geography.csv`
   - `dim_date.csv`
3. Open **Model View** (left sidebar) and verify these 4 relationships (`1` to `*`, Single direction):
   - `dim_customers[Customer_ID]` → `fact_sales[Customer_ID]`
   - `dim_products[Product_ID]` → `fact_sales[Product_ID]`
   - `dim_geography[Geo_ID]` → `fact_sales[Geo_ID]`
   - `dim_date[Date_Key]` → `fact_sales[Order_Date_Key]`

## Step 2: Apply Theme & Create Measures
1. Go to **View → Themes → Browse for themes** → select `powerbi/SalesDashboardTheme.json`.
2. Right-click `fact_sales` → **New Measure** and paste the core measures from `powerbi/DAX_MEASURES.md`:
   - `Total Sales` (`76,731,189.27`)
   - `Total Profit` (`25,127,882.66`)
   - `Profit Margin %` (`32.75%`)
   - `Total Orders` (`7,000`)
   - `Total Units Sold` (`21,068`)
   - `Average Order Value` (`10,961.60`)
   - `Return Rate %` (`12.57%`)
   - `Average Customer Rating` (`3.09`)

## Step 3: Build the 1-Page Executive Dashboard
1. **Top Row (5+ KPI Cards)**: Add 6 **Card** visuals for `Total Sales`, `Total Profit`, `Profit Margin %`, `Total Orders`, `Total Units Sold`, `Average Order Value`.
2. **Slicers (4 Slicers — Rubric requires ≥ 3)**:
   - `dim_date[Year]`
   - `dim_geography[Region]`
   - `dim_products[Product_Category]`
   - `dim_customers[Customer_Segment]`
3. **Charts (4 Visuals)**:
   - **Monthly Sales & Profit Trend**: **Line and clustered column chart** → X-axis: `dim_date[Year_Month]`, Column Y-axis: `Total Sales`, Line Y-axis: `Total Profit`.
   - **Regional Drill-Down**: **Clustered bar chart** → Y-axis hierarchy: `Region` → `State` → `City` (enables drill-down arrows!), X-axis: `Total Sales`.
   - **Top 10 Products**: **Clustered bar chart** → Y-axis: `dim_products[Product]`, X-axis: `Total Sales` → in **Filters pane**, set `Product` Filter Type = **Top N (Top 10)** by Value = `Total Sales`.
   - **Category Share**: **Donut chart** → Legend: `dim_products[Product_Category]`, Values: `Total Sales`.
4. **Add Footer**: Insert a **Text Box** at the bottom: `Project 1: Sales Performance Dashboard | Name: Rishank | Section: AIML B | Roll No: 250032530156`.
5. Click **File → Save As** → `Sales_Performance_Dashboard.pbix` and commit/upload it!
