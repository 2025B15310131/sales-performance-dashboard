# Data Quality & Cross-Layer Reconciliation Report

## 1. Executive Verification Summary
All acceptance criteria were tested and passed by `scripts/clean_sales_data.py`:
- **Total Sales Variance**: **0.000000%** (Requirement: within `0.1%`)
- **Null Values Remaining**: **0** across all 7,000 cleaned transactions and star-schema tables
- **Negative Sales / Profit / Invalid Discounts**: **0**
- **Financial Identity (`Sales - Cost = Profit`)**: **100% verified** (0 rows with > ₹0.02 rounding drift)

---

## 2. Cross-Layer Reconciliation Table

| Pipeline Layer | Row Count | Total Sales (₹) | Total Profit (₹) | Total Units | Variance vs Baseline |
|---|---:|---:|---:|---:|---:|
| **Raw Source CSV** (`retail_customer_sales_dataset.csv`) | 7,084 | ₹77,519,271.09 | ₹25,383,124.28 | 21,316 | +1.0166% (includes 84 duplicates) |
| **Deduplicated Baseline** (`unique Transaction_ID`) | 7,000 | ₹76,731,189.27 | ₹25,127,882.66 | 21,068 | Baseline (0.0000%) |
| **Cleaned CSV** (`data/cleaned/retail_sales_cleaned.csv`) | 7,000 | ₹76,731,189.27 | ₹25,127,882.66 | 21,068 | **0.0000%** (PASS) |
| **Star Schema Fact** (`data/cleaned/fact_sales.csv` / Oracle `FACT_SALES`) | 7,000 | ₹76,731,189.27 | ₹25,127,882.66 | 21,068 | **0.0000%** (PASS) |
| **Interactive Web Dashboard** (`public/data/sales_data.json`) | 7,000 | ₹76,731,189.27 | ₹25,127,882.66 | 21,068 | **0.0000%** (PASS) |

---

## 3. Key Test Cases & Remediations Applied

| Test Case Category | Raw Issues Detected | Remediation Logic Applied | Post-Clean Result |
|---|---|---|---|
| **Duplicate Rows & IDs** | 61 exact duplicate rows + 23 non-exact duplicate `Transaction_ID`s (total **84 duplicate rows**, ₹788,081.82 inflated sales) | Ranked rows by completeness (`non_null_score`) and ISO date preference; deduplicated on `Transaction_ID` | **7,000** unique `Transaction_ID`s (`TXN200000`–`TXN206999`) |
| **Mixed Date Formats** | `Order_Date` used 4 formats (`6,531` `YYYY-MM-DD`, `157` `MM-DD-YYYY`, `157` `DD/MM/YYYY`, `155` `DD-Mon-YYYY`); `Delivery_Date` had `105` nulls + 4 mixed formats | Format-aware deterministic parser normalizing all dates to ISO `YYYY-MM-DD`; imputed missing `Delivery_Date` via `Delivery_Mode` median lead time (`6 days`) | **0** unparsed or missing dates |
| **Delivery Date < Order Date** | **15** rows had `Delivery_Date` 1–4 days prior to `Order_Date` | Replaced invalid delivery dates with `Order_Date + median_lead_days(Delivery_Mode)` | **0** negative delivery lead times |
| **Region Slicer Fragmentation** | **156** rows had lowercase or typo variants (`north`, `Nort`, `east`, `south`, `Sth`, `west`, `WEST`, `NORTH`) | Whitespace-trimmed and mapped to canonical `North`, `South`, `East`, `West` | Exactly **4** clean Region values |
| **Gender Standardization** | **266** rows had `FEMALE`, `female`, `male`, `MALE`, `M`, `F` | Normalized to canonical `Male` and `Female` | Exactly **2** clean Gender values |
| **Age Outliers & Nulls** | **6** outliers (`-12`, `-5`, `-1`, `150`, `180`, `999`) + **140** missing values (deduped) | Replaced outliers with `NaN`, recovered 100% from matching `Customer_ID` records | **0** nulls; range `18–65` |
| **Income Outliers & Nulls** | **9** extreme spikes (`> ₹300,000`, up to `₹1.75M`) + **245** missing values (deduped) | Recovered valid customer income from matching `Customer_ID` records; filled remaining 5 customers with segment median | **0** nulls or extreme transcription spikes |
| **Discount Anomalies** | **76** rows (71 null + 5 out-of-bounds `<0` or `>1` post-dedup) | Back-calculated exact implied discount: `1 - Sales / (Quantity × Unit_Price)` | **0** invalid discounts; all within `0.00–0.50` |
| **Customer Rating & Satisfaction** | **420** missing `Customer_Rating` + **175** missing `Satisfaction_Level` (deduped) | Imputed `Customer_Rating` from `Satisfaction_Level` median (`High=4.0`, `Medium=3.0`, `Low=2.0`); derived missing `Satisfaction_Level` from rating | **0** nulls |
