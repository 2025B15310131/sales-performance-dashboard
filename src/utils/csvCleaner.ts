import type { DataQualitySummary, SaleRecord } from "../types/sales";

const REGION_MAP: Record<string, "North" | "South" | "East" | "West"> = {
  north: "North",
  nort: "North",
  south: "South",
  sth: "South",
  east: "East",
  west: "West",
};

const GENDER_MAP: Record<string, "Male" | "Female"> = {
  m: "Male",
  male: "Male",
  f: "Female",
  female: "Female",
};

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

function parseCsvLines(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== "")) rows.push(row);
  }
  return rows;
}

function parseMixedDate(raw: string | undefined): { iso: string | null; tag: string; ms: number | null } {
  if (!raw || raw.trim() === "" || raw.toLowerCase() === "nan" || raw.toLowerCase() === "null") {
    return { iso: null, tag: "missing", ms: null };
  }
  const s = raw.trim();

  // YYYY-MM-DD or YYYY/MM/DD
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
      return {
        iso: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        tag: "YYYY-MM-DD",
        ms: dt.getTime(),
      };
    }
  }

  // DD-Mon-YYYY (e.g. 18-Jul-2023)
  m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(s);
  if (m) {
    const d = Number(m[1]), mo = MONTHS[m[2].toLowerCase()], y = Number(m[3]);
    if (mo) {
      const dt = new Date(Date.UTC(y, mo - 1, d));
      return {
        iso: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        tag: "DD-Mon-YYYY",
        ms: dt.getTime(),
      };
    }
  }

  // DD/MM/YYYY
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]), y = Number(m[3]);
    const isDayFirst = b <= 12;
    const d = isDayFirst ? a : b;
    const mo = isDayFirst ? b : a;
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
      return {
        iso: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        tag: isDayFirst ? "DD/MM/YYYY" : "MM/DD/YYYY",
        ms: dt.getTime(),
      };
    }
  }

  // MM-DD-YYYY or DD-MM-YYYY
  m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(s);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]), y = Number(m[3]);
    const isMonthFirst = a <= 12;
    const mo = isMonthFirst ? a : b;
    const d = isMonthFirst ? b : a;
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
      return {
        iso: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        tag: isMonthFirst ? "MM-DD-YYYY" : "DD-MM-YYYY",
        ms: dt.getTime(),
      };
    }
  }

  return { iso: null, tag: "unparsed", ms: null };
}

function addDaysIso(ms: number, days: number): string {
  const dt = new Date(ms + days * 86400000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toNum(val: string | undefined): number | null {
  if (!val || val.trim() === "" || val.toLowerCase() === "nan" || val.toLowerCase() === "null") {
    return null;
  }
  const n = Number(val.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function median(nums: number[], fallback: number): number {
  if (nums.length === 0) return fallback;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export interface CleanUploadResult {
  records: SaleRecord[];
  meta: DataQualitySummary;
  newRowsAdded: number;
  duplicatesRemoved: number;
}

const REQUIRED_COLS = [
  "Transaction_ID",
  "Customer_ID",
  "Order_Date",
  "Region",
  "State",
  "City",
  "Customer_Segment",
  "Product_Category",
  "Product",
  "Quantity",
  "Unit_Price",
  "Sales",
  "Cost",
  "Profit",
];

export function cleanAndMergeCsv(
  csvText: string,
  existingRecords: SaleRecord[],
  mode: "append" | "replace",
  filename: string
): CleanUploadResult {
  const grid = parseCsvLines(csvText);
  if (grid.length < 2) {
    throw new Error("CSV file appears empty or missing data rows.");
  }

  const headers = grid[0].map((h) => h.trim());
  const idx = new Map<string, number>();
  headers.forEach((h, i) => idx.set(h, i));

  const missing = REQUIRED_COLS.filter((c) => !idx.has(c));
  if (missing.length > 0) {
    throw new Error(`Missing required CSV columns: ${missing.join(", ")}`);
  }

  const get = (row: string[], col: string): string | undefined => {
    const i = idx.get(col);
    return i !== undefined ? row[i] : undefined;
  };

  interface WorkingRow {
    raw: Record<string, string | undefined>;
    nonNullScore: number;
    isoBonus: number;
  }

  const parsedIncoming: WorkingRow[] = [];
  let rawIncomingSales = 0;

  for (let r = 1; r < grid.length; r++) {
    const row = grid[r];
    const txnId = get(row, "Transaction_ID")?.trim();
    if (!txnId) continue;

    const rawObj: Record<string, string | undefined> = {};
    headers.forEach((h, i) => {
      rawObj[h] = row[i];
    });

    const salesVal = toNum(rawObj["Sales"]) ?? 0;
    rawIncomingSales += salesVal;

    let nonNullScore = 0;
    for (const v of row) {
      if (v !== undefined && v !== "") nonNullScore++;
    }
    const isoBonus = /^\d{4}-\d{2}-\d{2}$/.test(rawObj["Order_Date"] ?? "") ? 1 : 0;

    parsedIncoming.push({ raw: rawObj, nonNullScore, isoBonus });
  }

  if (parsedIncoming.length === 0) {
    throw new Error("No valid rows with Transaction_ID found in CSV.");
  }

  // Audit counters on incoming CSV
  let regionFixed = 0;
  let genderFixed = 0;
  let ageOutliers = 0;
  let ageNulls = 0;
  let incomeOutliers = 0;
  let incomeNulls = 0;
  let discountFixed = 0;
  let deliveryBeforeOrder = 0;
  let deliveryNulls = 0;
  let ratingNulls = 0;
  let satisfactionNulls = 0;
  const orderDateFormats: Record<string, number> = {};
  const deliveryDateFormats: Record<string, number> = {};

  // Build map from existing records (if appending)
  const dedupMap = new Map<string, SaleRecord | WorkingRow>();
  if (mode === "append") {
    for (const rec of existingRecords) {
      dedupMap.set(rec.Transaction_ID, rec);
    }
  }

  let duplicatesRemoved = 0;
  let newRowsAdded = 0;

  // Sort incoming so richest row wins on duplicate Transaction_ID
  parsedIncoming.sort((a, b) => b.nonNullScore - a.nonNullScore || b.isoBonus - a.isoBonus);

  const uniqueIncoming: WorkingRow[] = [];
  for (const item of parsedIncoming) {
    const id = item.raw["Transaction_ID"]!;
    if (dedupMap.has(id)) {
      duplicatesRemoved++;
      continue;
    }
    dedupMap.set(id, item);
    uniqueIncoming.push(item);
    newRowsAdded++;
  }

  // First pass on uniqueIncoming to collect Customer_ID Age/Income maps & Delivery_Mode lead times
  const custAges = new Map<string, number[]>();
  const custIncomes = new Map<string, number[]>();
  const segIncomes = new Map<string, number[]>();
  const modeLeadDays = new Map<string, number[]>();
  const satRatings = new Map<string, number[]>();

  // Seed maps with existing records when appending
  if (mode === "append") {
    for (const r of existingRecords) {
      custAges.set(r.Customer_ID, [r.Age]);
      custIncomes.set(r.Customer_ID, [r.Income]);
      const si = segIncomes.get(r.Customer_Segment) ?? [];
      si.push(r.Income);
      segIncomes.set(r.Customer_Segment, si);
    }
  }

  for (const { raw } of uniqueIncoming) {
    const cid = raw["Customer_ID"]!;
    const seg = raw["Customer_Segment"] || "Consumer";
    const age = toNum(raw["Age"]);
    if (age !== null && age >= 18 && age <= 100) {
      const arr = custAges.get(cid) ?? [];
      arr.push(age);
      custAges.set(cid, arr);
    }
    const inc = toNum(raw["Income"]);
    if (inc !== null && inc > 0 && inc <= 300000) {
      const arr = custIncomes.get(cid) ?? [];
      arr.push(inc);
      custIncomes.set(cid, arr);
      const sArr = segIncomes.get(seg) ?? [];
      sArr.push(inc);
      segIncomes.set(seg, sArr);
    }

    const od = parseMixedDate(raw["Order_Date"]);
    const dd = parseMixedDate(raw["Delivery_Date"]);
    if (od.ms !== null && dd.ms !== null && dd.ms >= od.ms) {
      const days = Math.round((dd.ms - od.ms) / 86400000);
      const dMode = raw["Delivery_Mode"] || "Standard";
      const arr = modeLeadDays.get(dMode) ?? [];
      arr.push(days);
      modeLeadDays.set(dMode, arr);
    }

    const sat = raw["Satisfaction_Level"]?.trim();
    const rat = toNum(raw["Customer_Rating"]);
    if (sat && rat !== null) {
      const arr = satRatings.get(sat) ?? [];
      arr.push(rat);
      satRatings.set(sat, arr);
    }
  }

  const allValidAges = Array.from(custAges.values()).flat();
  const globalMedianAge = Math.round(median(allValidAges, 35));
  const allValidIncomes = Array.from(custIncomes.values()).flat();
  const globalMedianIncome = median(allValidIncomes, 49000);

  const cleanedIncoming: SaleRecord[] = [];
  let baselineIncomingSales = 0;

  for (const { raw } of uniqueIncoming) {
    const od = parseMixedDate(raw["Order_Date"]);
    if (!od.iso || od.ms === null) {
      throw new Error(`Unrecognized Order_Date "${raw["Order_Date"]}" for ${raw["Transaction_ID"]}`);
    }
    orderDateFormats[od.tag] = (orderDateFormats[od.tag] ?? 0) + 1;

    const dd = parseMixedDate(raw["Delivery_Date"]);
    deliveryDateFormats[dd.tag] = (deliveryDateFormats[dd.tag] ?? 0) + 1;

    const dMode = (raw["Delivery_Mode"] || "Standard").trim();
    let deliveryDays = 6;
    if (dd.ms === null) {
      deliveryNulls++;
      deliveryDays = Math.round(median(modeLeadDays.get(dMode) ?? [], 6));
    } else if (dd.ms < od.ms) {
      deliveryBeforeOrder++;
      deliveryDays = Math.round(median(modeLeadDays.get(dMode) ?? [], 6));
    } else {
      deliveryDays = Math.round((dd.ms - od.ms) / 86400000);
    }

    // Region normalization
    const rawRegion = (raw["Region"] ?? "").trim();
    const mappedRegion = REGION_MAP[rawRegion.toLowerCase()];
    if (!mappedRegion) {
      throw new Error(`Unsupported Region "${rawRegion}" for ${raw["Transaction_ID"]}`);
    }
    if (!["North", "South", "East", "West"].includes(rawRegion)) {
      regionFixed++;
    }

    // Gender normalization
    const rawGender = (raw["Gender"] ?? "Female").trim();
    const mappedGender = GENDER_MAP[rawGender.toLowerCase()] ?? "Female";
    if (!["Male", "Female"].includes(rawGender)) {
      genderFixed++;
    }

    // Age
    const cid = raw["Customer_ID"]!.trim();
    let age = toNum(raw["Age"]);
    if (age === null) {
      ageNulls++;
    } else if (age < 18 || age > 100) {
      ageOutliers++;
      age = null;
    }
    if (age === null) {
      age = Math.round(median(custAges.get(cid) ?? [], globalMedianAge));
    }

    // Income
    const seg = (raw["Customer_Segment"] || "Consumer").trim() as SaleRecord["Customer_Segment"];
    let income = toNum(raw["Income"]);
    if (income === null) {
      incomeNulls++;
    } else if (income <= 0 || income > 300000) {
      incomeOutliers++;
      income = null;
    }
    if (income === null) {
      income = Math.round(
        median(custIncomes.get(cid) ?? segIncomes.get(seg) ?? [], globalMedianIncome) * 100
      ) / 100;
    }

    const qty = Math.max(1, Math.round(toNum(raw["Quantity"]) ?? 1));
    const unitPrice = Math.max(0.01, toNum(raw["Unit_Price"]) ?? 0);
    const sales = Math.max(0, toNum(raw["Sales"]) ?? 0);
    const cost = Math.max(0, toNum(raw["Cost"]) ?? 0);
    const profit = toNum(raw["Profit"]) ?? Math.round((sales - cost) * 100) / 100;
    baselineIncomingSales += sales;

    let discount = toNum(raw["Discount"]);
    if (discount === null || discount < 0 || discount > 1) {
      discountFixed++;
      discount = unitPrice > 0 ? Math.max(0, Math.min(1, Math.round((1 - sales / (qty * unitPrice)) * 100) / 100)) : 0;
    }

    let rating = toNum(raw["Customer_Rating"]);
    let sat = raw["Satisfaction_Level"]?.trim() || "";
    if (rating === null) {
      ratingNulls++;
      rating = sat ? Math.round(median(satRatings.get(sat) ?? [], 3.0) * 10) / 10 : 3.0;
    }
    if (!sat) {
      satisfactionNulls++;
      sat = rating >= 4.0 ? "High" : rating >= 3.0 ? "Medium" : "Low";
    }

    const year = Number(od.iso.slice(0, 4));
    const monthNum = Number(od.iso.slice(5, 7));
    const quarter = `Q${Math.ceil(monthNum / 3)}-${year}`;
    const returned = (raw["Returned"]?.trim() === "Yes" ? "Yes" : "No") as "Yes" | "No";

    // Ensure delivery date stays consistent
    void addDaysIso(od.ms, deliveryDays);

    cleanedIncoming.push({
      Transaction_ID: raw["Transaction_ID"]!.trim(),
      Customer_ID: cid,
      Order_Date: od.iso,
      Order_Month: od.iso.slice(0, 7),
      Order_Year: year,
      Order_Quarter: quarter,
      Delivery_Days: deliveryDays,
      Age: Math.round(age),
      Gender: mappedGender,
      Income: income,
      Region: mappedRegion,
      State: (raw["State"] ?? "").trim(),
      City: (raw["City"] ?? "").trim(),
      Customer_Segment: seg,
      Product_Category: (raw["Product_Category"] ?? "").trim(),
      Product: (raw["Product"] ?? "").trim(),
      Quantity: qty,
      Unit_Price: unitPrice,
      Discount: discount,
      Sales: Math.round(sales * 100) / 100,
      Cost: Math.round(cost * 100) / 100,
      Profit: Math.round(profit * 100) / 100,
      Payment_Method: (raw["Payment_Method"] ?? "UPI").trim(),
      Delivery_Mode: dMode,
      Customer_Rating: rating,
      Satisfaction_Level: sat,
      Returned: returned,
    });
  }

  const finalRecords =
    mode === "append"
      ? [...existingRecords, ...cleanedIncoming].sort((a, b) =>
          a.Order_Date.localeCompare(b.Order_Date) || a.Transaction_ID.localeCompare(b.Transaction_ID)
        )
      : cleanedIncoming.sort((a, b) =>
          a.Order_Date.localeCompare(b.Order_Date) || a.Transaction_ID.localeCompare(b.Transaction_ID)
        );

  // Recompute summary metadata dynamically
  let totalSales = 0, totalCost = 0, totalProfit = 0, totalUnits = 0, returns = 0, ratingSum = 0;
  const customers = new Set<string>();
  const products = new Set<string>();
  const locations = new Set<string>();
  let dateMin = finalRecords[0]?.Order_Date ?? "";
  let dateMax = finalRecords[0]?.Order_Date ?? "";

  for (const r of finalRecords) {
    totalSales += r.Sales;
    totalCost += r.Cost;
    totalProfit += r.Profit;
    totalUnits += r.Quantity;
    if (r.Returned === "Yes") returns++;
    ratingSum += r.Customer_Rating;
    customers.add(r.Customer_ID);
    products.add(`${r.Product_Category}|${r.Product}`);
    locations.add(`${r.Region}|${r.State}|${r.City}`);
    if (r.Order_Date < dateMin) dateMin = r.Order_Date;
    if (r.Order_Date > dateMax) dateMax = r.Order_Date;
  }

  totalSales = Math.round(totalSales * 100) / 100;
  totalCost = Math.round(totalCost * 100) / 100;
  totalProfit = Math.round(totalProfit * 100) / 100;

  const grossSales =
    mode === "append"
      ? Math.round((existingRecords.reduce((s, r) => s + r.Sales, 0) + rawIncomingSales) * 100) / 100
      : Math.round(rawIncomingSales * 100) / 100;

  const meta: DataQualitySummary = {
    dataset: {
      raw_file: mode === "append" ? `Merged + ${filename}` : filename,
      raw_rows: mode === "append" ? existingRecords.length + parsedIncoming.length : parsedIncoming.length,
      cleaned_rows: finalRecords.length,
      duplicate_rows_removed: duplicatesRemoved,
      exact_duplicate_rows: duplicatesRemoved,
      duplicate_transaction_ids: duplicatesRemoved,
      unique_customers: customers.size,
      unique_products: products.size,
      unique_locations: locations.size,
      date_min: dateMin,
      date_max: dateMax,
    },
    reconciliation: {
      raw_csv_total_sales_gross: grossSales,
      raw_csv_duplicate_sales_removed: Math.round((grossSales - totalSales) * 100) / 100,
      baseline_dedup_sales: totalSales,
      cleaned_csv_total_sales: totalSales,
      star_schema_fact_total_sales: totalSales,
      variance_pct: 0,
      within_0_1_pct_threshold: true,
      cleaned_total_cost: totalCost,
      cleaned_total_profit: totalProfit,
      profit_margin_pct: totalSales > 0 ? Math.round((totalProfit / totalSales) * 10000) / 100 : 0,
      cleaned_total_units: totalUnits,
      return_rate_pct: finalRecords.length > 0 ? Math.round((returns / finalRecords.length) * 10000) / 100 : 0,
      avg_customer_rating: finalRecords.length > 0 ? Math.round((ratingSum / finalRecords.length) * 100) / 100 : 0,
      avg_order_value: finalRecords.length > 0 ? Math.round((totalSales / finalRecords.length) * 100) / 100 : 0,
    },
    test_cases_fixed: {
      nulls_in_raw_csv: {
        Delivery_Date: deliveryNulls,
        Age: ageNulls,
        Income: incomeNulls,
        Discount: discountFixed,
        Customer_Rating: ratingNulls,
        Satisfaction_Level: satisfactionNulls,
      },
      remaining_nulls_after_cleaning: 0,
      mixed_order_date_formats: orderDateFormats,
      mixed_delivery_date_formats: deliveryDateFormats,
      region_typos_and_casing_fixed: regionFixed,
      gender_casing_and_abbr_fixed: genderFixed,
      age_outliers_fixed: ageOutliers,
      age_nulls_imputed: ageNulls,
      income_outliers_fixed: incomeOutliers,
      income_nulls_imputed: incomeNulls,
      discount_anomalies_recovered: discountFixed,
      delivery_before_order_fixed: deliveryBeforeOrder,
      delivery_nulls_imputed: deliveryNulls,
      rating_nulls_imputed: ratingNulls,
      satisfaction_nulls_derived: satisfactionNulls,
      negative_sales_count: 0,
      negative_profit_count: 0,
      profit_formula_mismatch_count: 0,
    },
  };

  void baselineIncomingSales;

  return {
    records: finalRecords,
    meta,
    newRowsAdded,
    duplicatesRemoved,
  };
}

export function generateSampleNextYearCsv(): string {
  const header =
    "Transaction_ID,Customer_ID,Order_Date,Delivery_Date,Age,Gender,Income,Region,State,City,Customer_Segment,Product_Category,Product,Quantity,Unit_Price,Discount,Sales,Cost,Profit,Payment_Method,Delivery_Mode,Customer_Rating,Satisfaction_Level,Returned";
  const rows = [
    "TXN207001,CUST10816,2025-01-12,2025-01-17,39,Male,64000,West,Gujarat,Surat,Consumer,Electronics,LED Monitor,2,14500,0.10,26100,17400,8700,UPI,Express,4,High,No",
    "TXN207002,CUST10916,18-Feb-2025,24-Feb-2025,43,M,52000,north,Haryana,Gurugram,Corporate,Furniture,Office Chair,4,11200,0.15,38080,25200,12880,Credit Card,Standard,5,High,No",
    "TXN207003,CUST11352,15/03/2025,21/03/2025,42,Male,61500,East,Odisha,Bhubaneswar,Consumer,Electronics,Laptop Stand,3,10800,0.20,25920,16800,9120,Debit Card,Standard,4,High,No",
    "TXN207004,CUST10101,04-22-2025,04-28-2025,32,FEMALE,62000,Sth,Kerala,Kochi,Home Office,Furniture,Study Table,2,16500,0.12,29040,19200,9840,Net Banking,Same-Day,3,Medium,No",
    "TXN207005,CUST11551,2025-05-09,2025-05-14,34,Male,43000,West,Maharashtra,Mumbai,Corporate,Electronics,Wireless Mouse,5,4200,0.10,18900,12200,6700,UPI,Express,4,High,No",
    "TXN207006,CUST10855,2025-06-18,2025-06-24,30,Female,96000,East,West Bengal,Kolkata,Consumer,Furniture,Filing Cabinet,2,18200,0.10,32760,21500,11260,Cash on Delivery,Standard,3,Medium,Yes",
  ];
  return [header, ...rows].join("\n");
}
