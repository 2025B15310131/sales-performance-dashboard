export interface SaleRecord {
  Transaction_ID: string;
  Customer_ID: string;
  Order_Date: string;
  Order_Month: string;
  Order_Year: number;
  Order_Quarter: string;
  Delivery_Days: number;
  Age: number;
  Gender: "Male" | "Female";
  Income: number;
  Region: "North" | "South" | "East" | "West";
  State: string;
  City: string;
  Customer_Segment: "Consumer" | "Corporate" | "Home Office";
  Product_Category: string;
  Product: string;
  Quantity: number;
  Unit_Price: number;
  Discount: number;
  Sales: number;
  Cost: number;
  Profit: number;
  Payment_Method: string;
  Delivery_Mode: string;
  Customer_Rating: number;
  Satisfaction_Level: string;
  Returned: "Yes" | "No";
}

export interface DataQualitySummary {
  dataset: {
    raw_file: string;
    raw_rows: number;
    cleaned_rows: number;
    duplicate_rows_removed: number;
    exact_duplicate_rows: number;
    duplicate_transaction_ids: number;
    unique_customers: number;
    unique_products: number;
    unique_locations: number;
    date_min: string;
    date_max: string;
  };
  reconciliation: {
    raw_csv_total_sales_gross: number;
    raw_csv_duplicate_sales_removed: number;
    baseline_dedup_sales: number;
    cleaned_csv_total_sales: number;
    star_schema_fact_total_sales: number;
    variance_pct: number;
    within_0_1_pct_threshold: boolean;
    cleaned_total_cost: number;
    cleaned_total_profit: number;
    profit_margin_pct: number;
    cleaned_total_units: number;
    return_rate_pct: number;
    avg_customer_rating: number;
    avg_order_value: number;
  };
  test_cases_fixed: {
    nulls_in_raw_csv: Record<string, number>;
    remaining_nulls_after_cleaning: number;
    mixed_order_date_formats: Record<string, number>;
    mixed_delivery_date_formats: Record<string, number>;
    region_typos_and_casing_fixed: number;
    gender_casing_and_abbr_fixed: number;
    age_outliers_fixed: number;
    age_nulls_imputed: number;
    income_outliers_fixed: number;
    income_nulls_imputed: number;
    discount_anomalies_recovered: number;
    delivery_before_order_fixed: number;
    delivery_nulls_imputed: number;
    rating_nulls_imputed: number;
    satisfaction_nulls_derived: number;
    negative_sales_count: number;
    negative_profit_count: number;
    profit_formula_mismatch_count: number;
  };
}

export interface RawSalesPayload {
  meta: DataQualitySummary;
  columns: (keyof SaleRecord)[];
  rows: (string | number)[][];
}

export interface FilterState {
  year: string;
  region: string;
  state: string;
  city: string;
  category: string;
  segment: string;
  paymentMethod: string;
  deliveryMode: string;
  returned: string;
  month: string;
  product: string;
}

export interface KpiMetrics {
  totalSales: number;
  totalCost: number;
  totalProfit: number;
  profitMarginPct: number;
  totalOrders: number;
  uniqueCustomers: number;
  totalUnits: number;
  avgOrderValue: number;
  returnRatePct: number;
  avgRating: number;
  avgDeliveryDays: number;
}

export interface MonthlyMetric {
  month: string;
  year: number;
  sales: number;
  profit: number;
  orders: number;
  units: number;
  marginPct: number;
  momGrowthPct: number | null;
}

export interface GeoMetric {
  name: string;
  parentRegion?: string;
  parentState?: string;
  sales: number;
  profit: number;
  orders: number;
  units: number;
  marginPct: number;
  returnRatePct: number;
  sharePct: number;
}

export interface ProductMetric {
  product: string;
  category: string;
  sales: number;
  profit: number;
  orders: number;
  units: number;
  marginPct: number;
  avgRating: number;
  returnRatePct: number;
  sharePct: number;
}

export interface DimensionMetric {
  label: string;
  sales: number;
  profit: number;
  orders: number;
  units: number;
  aov: number;
  marginPct: number;
  returnRatePct: number;
  avgDeliveryDays: number;
  sharePct: number;
}
