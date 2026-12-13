# Problem Statement & KPI Definitions

## 1. Business Problem Statement
A multi-regional Indian retail and e-commerce enterprise operates across **4 regions** (`North`, `South`, `East`, `West`), **16 states**, and **48 cities**, selling **25 products** across **5 categories** (`Electronics`, `Furniture`, `Clothing`, `Grocery`, `Office Supplies`) to `Consumer`, `Corporate`, and `Home Office` segments.

Management currently lacks a unified, reconciled view of revenue, profitability, return risk, and regional performance because raw operational CSV exports contain:
- **84 duplicate transaction records** inflating gross revenue by **₹788,081.82 (1.02%)**,
- **Mixed date formats** (`YYYY-MM-DD`, `MM-DD-YYYY`, `DD/MM/YYYY`, `DD-Mon-YYYY`) breaking monthly trend reporting,
- **Inconsistent region & gender labels** (`north`, `Nort`, `Sth`, `M`, `FEMALE`) causing fragmented slicer buckets,
- **Missing or invalid numeric values** (`Age` outliers like `-12` and `999`, `Income` spikes up to `1.75M`, invalid/null `Discount` values, and missing `Customer_Rating` / `Delivery_Date` entries).

**Objective**: Build an end-to-end, industry-grade **Sales Performance Dashboard** backed by a reproducible Python (pandas) cleaning pipeline, an Oracle SQL Star Schema warehouse, strict cross-layer reconciliation (< 0.1% variance), and interactive executive KPIs with multi-dimensional slicers and drill-down.

---

## 2. Formal KPI Definitions

| KPI Name | Formula | Business Purpose | Verified Baseline (2023–2024) |
|---|---|---|---|
| **Total Sales** | `SUM(Sales)` | Gross net-of-discount revenue across unique completed orders | **₹76,731,189.27** |
| **Total Profit** | `SUM(Profit)` where `Profit = Sales - Cost` | Bottom-line gross margin contribution | **₹25,127,882.66** |
| **Profit Margin %** | `(SUM(Profit) / SUM(Sales)) × 100` | Profitability efficiency across categories, regions, and products | **32.75%** |
| **Total Orders** | `COUNT(DISTINCT Transaction_ID)` | Transaction volume without duplicate inflation | **7,000** |
| **Total Units Sold** | `SUM(Quantity)` | Physical volume throughput across SKUs | **21,068** |
| **Average Order Value (AOV)** | `SUM(Sales) / COUNT(DISTINCT Transaction_ID)` | Average basket size per transaction | **₹10,961.60** |
| **Return Rate %** | `(Orders with Returned='Yes' / Total Orders) × 100` | Product quality & fulfillment risk indicator | **12.57%** |
| **Avg Customer Rating** | `AVG(Customer_Rating)` (scale 1.0–5.0) | Post-purchase customer experience benchmark | **3.09 / 5.0** |
| **MoM Growth %** | `((Sales_t - Sales_{t-1}) / Sales_{t-1}) × 100` | Month-over-month revenue momentum | Tracked across 24 months |
| **Avg Delivery Lead Time** | `AVG(Delivery_Date - Order_Date)` (days) | Logistics SLA fulfillment speed | **5.66 days** |
