import type {
  DimensionMetric,
  FilterState,
  GeoMetric,
  KpiMetrics,
  MonthlyMetric,
  ProductMetric,
  RawSalesPayload,
  SaleRecord,
} from "../types/sales";

export const DEFAULT_FILTERS: FilterState = {
  year: "All",
  region: "All",
  state: "All",
  city: "All",
  category: "All",
  segment: "All",
  paymentMethod: "All",
  deliveryMode: "All",
  returned: "All",
  month: "All",
  product: "All",
};

export function hydrateRecords(payload: RawSalesPayload): SaleRecord[] {
  const cols = payload.columns;
  return payload.rows.map((row) => {
    const obj: Record<string, string | number> = {};
    for (let i = 0; i < cols.length; i++) {
      obj[cols[i]] = row[i];
    }
    return obj as unknown as SaleRecord;
  });
}

export function filterRecords(records: SaleRecord[], f: FilterState): SaleRecord[] {
  return records.filter((r) => {
    if (f.year !== "All" && String(r.Order_Year) !== f.year) return false;
    if (f.region !== "All" && r.Region !== f.region) return false;
    if (f.state !== "All" && r.State !== f.state) return false;
    if (f.city !== "All" && r.City !== f.city) return false;
    if (f.category !== "All" && r.Product_Category !== f.category) return false;
    if (f.segment !== "All" && r.Customer_Segment !== f.segment) return false;
    if (f.paymentMethod !== "All" && r.Payment_Method !== f.paymentMethod) return false;
    if (f.deliveryMode !== "All" && r.Delivery_Mode !== f.deliveryMode) return false;
    if (f.returned !== "All" && r.Returned !== f.returned) return false;
    if (f.month !== "All" && r.Order_Month !== f.month) return false;
    if (f.product !== "All" && r.Product !== f.product) return false;
    return true;
  });
}

export function computeKpis(records: SaleRecord[]): KpiMetrics {
  const n = records.length;
  if (n === 0) {
    return {
      totalSales: 0,
      totalCost: 0,
      totalProfit: 0,
      profitMarginPct: 0,
      totalOrders: 0,
      uniqueCustomers: 0,
      totalUnits: 0,
      avgOrderValue: 0,
      returnRatePct: 0,
      avgRating: 0,
      avgDeliveryDays: 0,
    };
  }

  let totalSales = 0;
  let totalCost = 0;
  let totalProfit = 0;
  let totalUnits = 0;
  let returnedCount = 0;
  let ratingSum = 0;
  let deliveryDaysSum = 0;
  const customers = new Set<string>();

  for (const r of records) {
    totalSales += r.Sales;
    totalCost += r.Cost;
    totalProfit += r.Profit;
    totalUnits += r.Quantity;
    if (r.Returned === "Yes") returnedCount++;
    ratingSum += r.Customer_Rating;
    deliveryDaysSum += r.Delivery_Days;
    customers.add(r.Customer_ID);
  }

  return {
    totalSales: Math.round(totalSales * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
    totalProfit: Math.round(totalProfit * 100) / 100,
    profitMarginPct: totalSales > 0 ? (totalProfit / totalSales) * 100 : 0,
    totalOrders: n,
    uniqueCustomers: customers.size,
    totalUnits,
    avgOrderValue: totalSales / n,
    returnRatePct: (returnedCount / n) * 100,
    avgRating: ratingSum / n,
    avgDeliveryDays: deliveryDaysSum / n,
  };
}

export function computeMonthlyTrend(records: SaleRecord[]): MonthlyMetric[] {
  const map = new Map<string, { year: number; sales: number; profit: number; orders: number; units: number }>();
  for (const r of records) {
    const cur = map.get(r.Order_Month) ?? {
      year: r.Order_Year,
      sales: 0,
      profit: 0,
      orders: 0,
      units: 0,
    };
    cur.sales += r.Sales;
    cur.profit += r.Profit;
    cur.orders += 1;
    cur.units += r.Quantity;
    map.set(r.Order_Month, cur);
  }

  const sorted = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      year: v.year,
      sales: Math.round(v.sales * 100) / 100,
      profit: Math.round(v.profit * 100) / 100,
      orders: v.orders,
      units: v.units,
      marginPct: v.sales > 0 ? (v.profit / v.sales) * 100 : 0,
      momGrowthPct: null as number | null,
    }));

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].sales;
    sorted[i].momGrowthPct = prev > 0 ? ((sorted[i].sales - prev) / prev) * 100 : null;
  }

  return sorted;
}

export function computeGeoBreakdown(
  records: SaleRecord[],
  level: "Region" | "State" | "City"
): GeoMetric[] {
  const totalSalesAll = records.reduce((acc, r) => acc + r.Sales, 0);
  const map = new Map<
    string,
    { parentRegion?: string; parentState?: string; sales: number; profit: number; orders: number; units: number; returns: number }
  >();

  for (const r of records) {
    const key = level === "Region" ? r.Region : level === "State" ? r.State : r.City;
    const cur = map.get(key) ?? {
      parentRegion: r.Region,
      parentState: r.State,
      sales: 0,
      profit: 0,
      orders: 0,
      units: 0,
      returns: 0,
    };
    cur.sales += r.Sales;
    cur.profit += r.Profit;
    cur.orders += 1;
    cur.units += r.Quantity;
    if (r.Returned === "Yes") cur.returns += 1;
    map.set(key, cur);
  }

  return Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      parentRegion: v.parentRegion,
      parentState: v.parentState,
      sales: Math.round(v.sales * 100) / 100,
      profit: Math.round(v.profit * 100) / 100,
      orders: v.orders,
      units: v.units,
      marginPct: v.sales > 0 ? (v.profit / v.sales) * 100 : 0,
      returnRatePct: v.orders > 0 ? (v.returns / v.orders) * 100 : 0,
      sharePct: totalSalesAll > 0 ? (v.sales / totalSalesAll) * 100 : 0,
    }))
    .sort((a, b) => b.sales - a.sales);
}

export function computeProductMetrics(records: SaleRecord[]): ProductMetric[] {
  const totalSalesAll = records.reduce((acc, r) => acc + r.Sales, 0);
  const map = new Map<
    string,
    { category: string; sales: number; profit: number; orders: number; units: number; ratingSum: number; returns: number }
  >();

  for (const r of records) {
    const cur = map.get(r.Product) ?? {
      category: r.Product_Category,
      sales: 0,
      profit: 0,
      orders: 0,
      units: 0,
      ratingSum: 0,
      returns: 0,
    };
    cur.sales += r.Sales;
    cur.profit += r.Profit;
    cur.orders += 1;
    cur.units += r.Quantity;
    cur.ratingSum += r.Customer_Rating;
    if (r.Returned === "Yes") cur.returns += 1;
    map.set(r.Product, cur);
  }

  return Array.from(map.entries())
    .map(([product, v]) => ({
      product,
      category: v.category,
      sales: Math.round(v.sales * 100) / 100,
      profit: Math.round(v.profit * 100) / 100,
      orders: v.orders,
      units: v.units,
      marginPct: v.sales > 0 ? (v.profit / v.sales) * 100 : 0,
      avgRating: v.orders > 0 ? v.ratingSum / v.orders : 0,
      returnRatePct: v.orders > 0 ? (v.returns / v.orders) * 100 : 0,
      sharePct: totalSalesAll > 0 ? (v.sales / totalSalesAll) * 100 : 0,
    }))
    .sort((a, b) => b.sales - a.sales);
}

export function computeDimensionBreakdown(
  records: SaleRecord[],
  key: "Product_Category" | "Customer_Segment" | "Payment_Method" | "Delivery_Mode"
): DimensionMetric[] {
  const totalSalesAll = records.reduce((acc, r) => acc + r.Sales, 0);
  const map = new Map<
    string,
    { sales: number; profit: number; orders: number; units: number; returns: number; deliverySum: number }
  >();

  for (const r of records) {
    const label = String(r[key]);
    const cur = map.get(label) ?? {
      sales: 0,
      profit: 0,
      orders: 0,
      units: 0,
      returns: 0,
      deliverySum: 0,
    };
    cur.sales += r.Sales;
    cur.profit += r.Profit;
    cur.orders += 1;
    cur.units += r.Quantity;
    if (r.Returned === "Yes") cur.returns += 1;
    cur.deliverySum += r.Delivery_Days;
    map.set(label, cur);
  }

  return Array.from(map.entries())
    .map(([label, v]) => ({
      label,
      sales: Math.round(v.sales * 100) / 100,
      profit: Math.round(v.profit * 100) / 100,
      orders: v.orders,
      units: v.units,
      aov: v.orders > 0 ? v.sales / v.orders : 0,
      marginPct: v.sales > 0 ? (v.profit / v.sales) * 100 : 0,
      returnRatePct: v.orders > 0 ? (v.returns / v.orders) * 100 : 0,
      avgDeliveryDays: v.orders > 0 ? v.deliverySum / v.orders : 0,
      sharePct: totalSalesAll > 0 ? (v.sales / totalSalesAll) * 100 : 0,
    }))
    .sort((a, b) => b.sales - a.sales);
}
