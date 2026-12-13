#!/usr/bin/env python3
"""
Retail Customer Sales Data Cleaning, Reconciliation & Star Schema Pipeline
Project 1: Sales Performance Dashboard (Retail & E-Commerce)

Handles:
1. Duplicate row & duplicate Transaction_ID removal (preserving most complete row)
2. Mixed date format standardization (YYYY-MM-DD, DD-Mon-YYYY, DD/MM/YYYY, MM-DD-YYYY)
3. Categorical normalization (Region typos/casing, Gender casing/abbreviations)
4. Numeric outlier & missing value remediation (Age, Income, Discount, Rating, Delivery_Date)
5. Financial integrity checks & reconciliation report (< 0.1% variance acceptance criterion)
6. Star Schema table exports (DIM_CUSTOMER, DIM_PRODUCT, DIM_GEOGRAPHY, DIM_DATE, FACT_SALES)
"""

from __future__ import annotations

import json
from pathlib import Path
import pandas as pd
import numpy as np


BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / "data" / "raw"
RAW_CSV = RAW_DIR / "retail_customer_sales_dataset.csv"
CLEANED_DIR = BASE_DIR / "data" / "cleaned"
SUMMARY_JSON = BASE_DIR / "data" / "data_quality_summary.json"
FRONTEND_DATA_JSON = BASE_DIR / "public" / "data" / "sales_data.json"


REGION_MAP = {
    "north": "North",
    "nort": "North",
    "south": "South",
    "sth": "South",
    "east": "East",
    "west": "West",
}

GENDER_MAP = {
    "m": "Male",
    "male": "Male",
    "f": "Female",
    "female": "Female",
}


def parse_mixed_date(val: object) -> tuple[pd.Timestamp | pd.NaT, str]:
    """Parse multi-format date strings into pandas Timestamp and return detected format tag."""
    if pd.isna(val):
        return pd.NaT, "missing"
    s = str(val).strip()
    format_tags = [
        ("%Y-%m-%d", "YYYY-MM-DD"),
        ("%d-%b-%Y", "DD-Mon-YYYY"),
        ("%d/%m/%Y", "DD/MM/YYYY"),
        ("%m-%d-%Y", "MM-DD-YYYY"),
        ("%m/%d/%Y", "MM/DD/YYYY"),
        ("%d-%m-%Y", "DD-MM-YYYY"),
    ]
    for fmt, tag in format_tags:
        try:
            return pd.to_datetime(s, format=fmt), tag
        except ValueError:
            continue
    return pd.NaT, "unparsed"


def run_pipeline(input_paths: list[Path] | None = None) -> dict:
    """Execute end-to-end ETL cleaning, star-schema modeling, and reconciliation across all raw CSVs."""
    CLEANED_DIR.mkdir(parents=True, exist_ok=True)
    FRONTEND_DATA_JSON.parent.mkdir(parents=True, exist_ok=True)

    csv_files = input_paths if input_paths else sorted(RAW_DIR.glob("*.csv"))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in {RAW_DIR}")

    raw_frames = [pd.read_csv(p) for p in csv_files]
    raw_df = pd.concat(raw_frames, ignore_index=True)
    raw_source_label = ", ".join(p.name for p in csv_files)

    # 1. Raw Audit Metrics
    raw_row_count = int(len(raw_df))
    raw_total_sales = round(float(raw_df["Sales"].sum()), 2)
    raw_total_profit = round(float(raw_df["Profit"].sum()), 2)
    raw_total_qty = int(raw_df["Quantity"].sum())
    exact_dup_count = int(raw_df.duplicated().sum())
    dup_txn_id_count = int(raw_df["Transaction_ID"].duplicated().sum())

    raw_nulls = {col: int(raw_df[col].isna().sum()) for col in raw_df.columns if raw_df[col].isna().sum() > 0}

    df = raw_df.copy()

    # 2. Score row completeness before deduplication so we retain the richest record
    df["_non_null_score"] = df.notna().sum(axis=1)
    df["_iso_order_bonus"] = df["Order_Date"].astype(str).str.match(r"^\d{4}-\d{2}-\d{2}$").astype(int)
    df = (
        df.sort_values(
            by=["Transaction_ID", "_non_null_score", "_iso_order_bonus"],
            ascending=[True, False, False],
        )
        .drop_duplicates(subset=["Transaction_ID"], keep="first")
        .drop(columns=["_non_null_score", "_iso_order_bonus"])
        .reset_index(drop=True)
    )

    dedup_row_count = int(len(df))
    removed_duplicates = raw_row_count - dedup_row_count

    # 3. Standardize Dates
    order_parsed = df["Order_Date"].apply(parse_mixed_date)
    df["Order_Date_Parsed"] = [x[0] for x in order_parsed]
    order_format_counts = pd.Series([x[1] for x in order_parsed]).value_counts().to_dict()

    delivery_parsed = df["Delivery_Date"].apply(parse_mixed_date)
    df["Delivery_Date_Parsed"] = [x[0] for x in delivery_parsed]
    delivery_format_counts = pd.Series([x[1] for x in delivery_parsed]).value_counts().to_dict()

    # 4. Standardize Categorical Columns
    string_cols = [
        "Transaction_ID", "Customer_ID", "Gender", "Region", "State", "City",
        "Customer_Segment", "Product_Category", "Product",
        "Payment_Method", "Delivery_Mode", "Satisfaction_Level", "Returned",
    ]
    for col in string_cols:
        mask = df[col].notna()
        df.loc[mask, col] = df.loc[mask, col].astype(str).str.strip()

    raw_regions_fixed = int((~df["Region"].isin(["North", "South", "East", "West"])).sum())
    df["Region"] = df["Region"].str.lower().map(REGION_MAP)

    raw_genders_fixed = int((~df["Gender"].isin(["Male", "Female"])).sum())
    df["Gender"] = df["Gender"].str.lower().map(GENDER_MAP)

    # 5. Remediate Outliers & Missing Numeric Values
    # Age: invalid if < 18 or > 100
    age_outliers = int(((df["Age"] < 18) | (df["Age"] > 100)).sum())
    age_nulls_initial = int(df["Age"].isna().sum())
    df.loc[(df["Age"] < 18) | (df["Age"] > 100), "Age"] = np.nan

    cust_age_map = df.groupby("Customer_ID")["Age"].median().dropna().to_dict()
    df["Age"] = df.apply(
        lambda r: cust_age_map.get(r["Customer_ID"], np.nan) if pd.isna(r["Age"]) else r["Age"],
        axis=1,
    )
    df["Age"] = df["Age"].fillna(df["Age"].median()).round(0).astype(int)

    # Income: invalid if <= 0 or > 300,000 (10x-15x transcription spikes)
    income_outliers = int(((df["Income"] <= 0) | (df["Income"] > 300000)).sum())
    income_nulls_initial = int(df["Income"].isna().sum())
    df.loc[(df["Income"] <= 0) | (df["Income"] > 300000), "Income"] = np.nan

    cust_income_map = df.groupby("Customer_ID")["Income"].median().dropna().to_dict()
    df["Income"] = df.apply(
        lambda r: cust_income_map.get(r["Customer_ID"], np.nan) if pd.isna(r["Income"]) else r["Income"],
        axis=1,
    )
    seg_income_map = df.groupby("Customer_Segment")["Income"].median().to_dict()
    df["Income"] = df.apply(
        lambda r: seg_income_map.get(r["Customer_Segment"], df["Income"].median())
        if pd.isna(r["Income"])
        else r["Income"],
        axis=1,
    ).round(2)

    # Discount: invalid if null, < 0, or > 1 -> recover exact discount from Sales / (Quantity * Unit_Price)
    disc_anomalies = int((df["Discount"].isna() | (df["Discount"] < 0) | (df["Discount"] > 1)).sum())
    bad_disc_mask = df["Discount"].isna() | (df["Discount"] < 0) | (df["Discount"] > 1)
    df.loc[bad_disc_mask, "Discount"] = (
        1.0 - (df.loc[bad_disc_mask, "Sales"] / (df.loc[bad_disc_mask, "Quantity"] * df.loc[bad_disc_mask, "Unit_Price"]))
    ).round(2)

    # Delivery Date: impute missing or negative lead time (< Order_Date) using median lead time per Delivery_Mode
    valid_lead = (df["Delivery_Date_Parsed"] - df["Order_Date_Parsed"]).dt.days
    neg_delivery_count = int((valid_lead < 0).sum())
    missing_delivery_count = int(df["Delivery_Date_Parsed"].isna().sum())

    mode_median_days = (
        df.loc[valid_lead >= 0]
        .assign(_lead=valid_lead[valid_lead >= 0])
        .groupby("Delivery_Mode")["_lead"]
        .median()
        .round()
        .astype(int)
        .to_dict()
    )
    bad_delivery_mask = df["Delivery_Date_Parsed"].isna() | (valid_lead < 0)
    df.loc[bad_delivery_mask, "Delivery_Date_Parsed"] = df.loc[bad_delivery_mask].apply(
        lambda r: r["Order_Date_Parsed"] + pd.Timedelta(days=int(mode_median_days.get(r["Delivery_Mode"], 6))),
        axis=1,
    )

    # Customer Rating & Satisfaction Level mutual imputation
    rating_nulls_initial = int(df["Customer_Rating"].isna().sum())
    sat_nulls_initial = int(df["Satisfaction_Level"].isna().sum())

    sat_to_rating = df.groupby("Satisfaction_Level")["Customer_Rating"].median().dropna().to_dict()
    df["Customer_Rating"] = df.apply(
        lambda r: sat_to_rating.get(r["Satisfaction_Level"], 3.0)
        if pd.isna(r["Customer_Rating"])
        else r["Customer_Rating"],
        axis=1,
    ).round(1)

    def derive_satisfaction(rating: float) -> str:
        if rating >= 4.0:
            return "High"
        if rating >= 3.0:
            return "Medium"
        return "Low"

    df["Satisfaction_Level"] = df.apply(
        lambda r: derive_satisfaction(r["Customer_Rating"])
        if pd.isna(r["Satisfaction_Level"])
        else r["Satisfaction_Level"],
        axis=1,
    )

    # 6. Derived Columns & Formatting
    df["Order_Date"] = df["Order_Date_Parsed"].dt.strftime("%Y-%m-%d")
    df["Delivery_Date"] = df["Delivery_Date_Parsed"].dt.strftime("%Y-%m-%d")
    df["Order_Year"] = df["Order_Date_Parsed"].dt.year.astype(int)
    df["Order_Month_Num"] = df["Order_Date_Parsed"].dt.month.astype(int)
    df["Order_Month"] = df["Order_Date_Parsed"].dt.strftime("%Y-%m")
    df["Order_Quarter"] = "Q" + df["Order_Date_Parsed"].dt.quarter.astype(str) + "-" + df["Order_Year"].astype(str)
    df["Delivery_Days"] = (df["Delivery_Date_Parsed"] - df["Order_Date_Parsed"]).dt.days.astype(int)
    df["Profit_Margin_Pct"] = ((df["Profit"] / df["Sales"]) * 100).round(2)
    df["Is_Returned"] = (df["Returned"] == "Yes").astype(int)

    df = df.drop(columns=["Order_Date_Parsed", "Delivery_Date_Parsed"])
    df = df.sort_values(["Order_Date", "Transaction_ID"]).reset_index(drop=True)

    # Verify zero nulls & financial reconciliation
    remaining_nulls = int(df.isna().sum().sum())
    negative_sales = int((df["Sales"] < 0).sum())
    negative_profit = int((df["Profit"] < 0).sum())
    profit_mismatch = int((df["Sales"] - df["Cost"] - df["Profit"]).abs().gt(0.02).sum())

    clean_total_sales = round(float(df["Sales"].sum()), 2)
    clean_total_cost = round(float(df["Cost"].sum()), 2)
    clean_total_profit = round(float(df["Profit"].sum()), 2)
    clean_total_qty = int(df["Quantity"].sum())

    # Deduplicated baseline sales (source of truth before cleaning non-sales fields)
    baseline_dedup_sales = round(
        float(raw_df.drop_duplicates(subset=["Transaction_ID"], keep="first")["Sales"].sum()), 2
    )
    variance_pct = round(abs(clean_total_sales - baseline_dedup_sales) / baseline_dedup_sales * 100, 6)

    # Export flat cleaned dataset
    df.to_csv(CLEANED_DIR / "retail_sales_cleaned.csv", index=False)

    # 7. Export Star Schema Dimensions & Fact Table
    dim_customers = (
        df[["Customer_ID", "Age", "Gender", "Income", "Customer_Segment"]]
        .drop_duplicates(subset=["Customer_ID"])
        .sort_values("Customer_ID")
        .reset_index(drop=True)
    )
    dim_customers.to_csv(CLEANED_DIR / "dim_customers.csv", index=False)

    dim_products = (
        df[["Product", "Product_Category"]]
        .drop_duplicates()
        .sort_values(["Product_Category", "Product"])
        .reset_index(drop=True)
    )
    dim_products.insert(0, "Product_ID", [f"PROD{100 + i:03d}" for i in range(len(dim_products))])
    dim_products.to_csv(CLEANED_DIR / "dim_products.csv", index=False)

    dim_geography = (
        df[["Region", "State", "City"]]
        .drop_duplicates()
        .sort_values(["Region", "State", "City"])
        .reset_index(drop=True)
    )
    dim_geography.insert(0, "Geo_ID", [f"GEO{100 + i:03d}" for i in range(len(dim_geography))])
    dim_geography.to_csv(CLEANED_DIR / "dim_geography.csv", index=False)

    date_range = pd.date_range(df["Order_Date"].min(), df["Order_Date"].max(), freq="D")
    dim_date = pd.DataFrame({
        "Date_Key": date_range.strftime("%Y%m%d").astype(int),
        "Full_Date": date_range.strftime("%Y-%m-%d"),
        "Year": date_range.year,
        "Quarter": date_range.quarter,
        "Quarter_Label": "Q" + date_range.quarter.astype(str) + "-" + date_range.year.astype(str),
        "Month_Num": date_range.month,
        "Month_Name": date_range.strftime("%b"),
        "Year_Month": date_range.strftime("%Y-%m"),
        "Day_Of_Week": date_range.strftime("%a"),
        "Is_Weekend": date_range.dayofweek.isin([5, 6]).astype(int),
    })
    dim_date.to_csv(CLEANED_DIR / "dim_date.csv", index=False)

    fact_sales = (
        df.merge(dim_products, on=["Product", "Product_Category"], how="left")
        .merge(dim_geography, on=["Region", "State", "City"], how="left")
    )
    fact_sales["Order_Date_Key"] = fact_sales["Order_Date"].str.replace("-", "").astype(int)
    fact_sales = fact_sales[[
        "Transaction_ID", "Order_Date_Key", "Order_Date", "Delivery_Date",
        "Customer_ID", "Product_ID", "Geo_ID",
        "Quantity", "Unit_Price", "Discount", "Sales", "Cost", "Profit",
        "Profit_Margin_Pct", "Payment_Method", "Delivery_Mode", "Delivery_Days",
        "Customer_Rating", "Satisfaction_Level", "Returned", "Is_Returned",
    ]]
    fact_sales.to_csv(CLEANED_DIR / "fact_sales.csv", index=False)

    # Verify star schema join reconciliation
    star_sales_sum = round(float(fact_sales["Sales"].sum()), 2)
    assert star_sales_sum == clean_total_sales, "Star schema sales mismatch!"

    # 8. Build Top 10 Products & Monthly Trend & Quality Summary JSON
    top10_products = (
        df.groupby(["Product", "Product_Category"], as_index=False)
        .agg(
            sales=("Sales", "sum"),
            profit=("Profit", "sum"),
            orders=("Transaction_ID", "count"),
            units=("Quantity", "sum"),
            avg_rating=("Customer_Rating", "mean"),
            returns=("Is_Returned", "sum"),
        )
        .sort_values("sales", ascending=False)
        .head(10)
    )
    top10_products["sales"] = top10_products["sales"].round(2)
    top10_products["profit"] = top10_products["profit"].round(2)
    top10_products["avg_rating"] = top10_products["avg_rating"].round(2)

    monthly_trend = (
        df.groupby("Order_Month", as_index=False)
        .agg(
            sales=("Sales", "sum"),
            profit=("Profit", "sum"),
            orders=("Transaction_ID", "count"),
            units=("Quantity", "sum"),
        )
        .sort_values("Order_Month")
    )
    monthly_trend["sales"] = monthly_trend["sales"].round(2)
    monthly_trend["profit"] = monthly_trend["profit"].round(2)

    summary = {
        "dataset": {
            "raw_file": raw_source_label,
            "raw_rows": raw_row_count,
            "cleaned_rows": dedup_row_count,
            "duplicate_rows_removed": removed_duplicates,
            "exact_duplicate_rows": exact_dup_count,
            "duplicate_transaction_ids": dup_txn_id_count,
            "unique_customers": int(dim_customers.shape[0]),
            "unique_products": int(dim_products.shape[0]),
            "unique_locations": int(dim_geography.shape[0]),
            "date_min": df["Order_Date"].min(),
            "date_max": df["Order_Date"].max(),
        },
        "reconciliation": {
            "raw_csv_total_sales_gross": raw_total_sales,
            "raw_csv_duplicate_sales_removed": round(raw_total_sales - baseline_dedup_sales, 2),
            "baseline_dedup_sales": baseline_dedup_sales,
            "cleaned_csv_total_sales": clean_total_sales,
            "star_schema_fact_total_sales": star_sales_sum,
            "variance_pct": variance_pct,
            "within_0_1_pct_threshold": variance_pct <= 0.1,
            "cleaned_total_cost": clean_total_cost,
            "cleaned_total_profit": clean_total_profit,
            "profit_margin_pct": round(clean_total_profit / clean_total_sales * 100, 2),
            "cleaned_total_units": clean_total_qty,
            "return_rate_pct": round(float(df["Is_Returned"].mean() * 100), 2),
            "avg_customer_rating": round(float(df["Customer_Rating"].mean()), 2),
            "avg_order_value": round(clean_total_sales / dedup_row_count, 2),
        },
        "test_cases_fixed": {
            "nulls_in_raw_csv": raw_nulls,
            "remaining_nulls_after_cleaning": remaining_nulls,
            "mixed_order_date_formats": order_format_counts,
            "mixed_delivery_date_formats": delivery_format_counts,
            "region_typos_and_casing_fixed": raw_regions_fixed,
            "gender_casing_and_abbr_fixed": raw_genders_fixed,
            "age_outliers_fixed": age_outliers,
            "age_nulls_imputed": age_nulls_initial,
            "income_outliers_fixed": income_outliers,
            "income_nulls_imputed": income_nulls_initial,
            "discount_anomalies_recovered": disc_anomalies,
            "delivery_before_order_fixed": neg_delivery_count,
            "delivery_nulls_imputed": missing_delivery_count,
            "rating_nulls_imputed": rating_nulls_initial,
            "satisfaction_nulls_derived": sat_nulls_initial,
            "negative_sales_count": negative_sales,
            "negative_profit_count": negative_profit,
            "profit_formula_mismatch_count": profit_mismatch,
        },
        "top_10_products": top10_products.to_dict(orient="records"),
        "monthly_trend": monthly_trend.to_dict(orient="records"),
    }

    with open(SUMMARY_JSON, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    # Export compact frontend payload (records + metadata) for instant Vercel client-side slicing
    frontend_cols = [
        "Transaction_ID", "Customer_ID", "Order_Date", "Order_Month", "Order_Year", "Order_Quarter",
        "Delivery_Days", "Age", "Gender", "Income", "Region", "State", "City",
        "Customer_Segment", "Product_Category", "Product", "Quantity", "Unit_Price",
        "Discount", "Sales", "Cost", "Profit", "Payment_Method", "Delivery_Mode",
        "Customer_Rating", "Satisfaction_Level", "Returned",
    ]
    frontend_payload = {
        "meta": summary,
        "columns": frontend_cols,
        "rows": df[frontend_cols].values.tolist(),
    }
    with open(FRONTEND_DATA_JSON, "w", encoding="utf-8") as f:
        json.dump(frontend_payload, f, separators=(",", ":"))

    return summary


if __name__ == "__main__":
    result = run_pipeline()
    print("=== CLEANING & RECONCILIATION COMPLETE ===")
    print(json.dumps(result["dataset"], indent=2))
    print(json.dumps(result["reconciliation"], indent=2))
    print(json.dumps(result["test_cases_fixed"], indent=2))
