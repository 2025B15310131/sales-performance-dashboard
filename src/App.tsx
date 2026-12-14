import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Moon,
  Sun,
  Table2,
  Upload,
} from "lucide-react";
import type { DataQualitySummary, FilterState, RawSalesPayload, SaleRecord } from "./types/sales";
import {
  computeDimensionBreakdown,
  computeGeoBreakdown,
  computeKpis,
  computeMonthlyTrend,
  computeProductMetrics,
  DEFAULT_FILTERS,
  filterRecords,
  hydrateRecords,
} from "./utils/analytics";
import { exportRecordsToCsv, formatInt } from "./utils/formatters";
import type { CleanUploadResult } from "./utils/csvCleaner";
import { clearCustomDataset, loadCustomDataset, saveCustomDataset } from "./utils/storage";
import { KpiCards } from "./components/KpiCards";
import { SlicerBar } from "./components/SlicerBar";
import { MonthlyTrendChart } from "./components/MonthlyTrendChart";
import { RegionalDrilldown } from "./components/RegionalDrilldown";
import { TopProductsChart } from "./components/TopProductsChart";
import { CategorySegmentPanel } from "./components/CategorySegmentPanel";
import { ProductExplorerTab } from "./components/ProductExplorerTab";
import { DataQualityTab } from "./components/DataQualityTab";
import { CsvUploadModal } from "./components/CsvUploadModal";

type ActiveTab = "overview" | "explorer" | "quality";

export function App() {
  const [records, setRecords] = useState<SaleRecord[]>([]);
  const [meta, setMeta] = useState<DataQualitySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [darkMode, setDarkMode] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [customSourceLabel, setCustomSourceLabel] = useState<string | null>(null);

  const loadDefaultDataset = async () => {
    const res = await fetch("/data/sales_data.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as RawSalesPayload;
    setMeta(payload.meta);
    setRecords(hydrateRecords(payload));
    setCustomSourceLabel(null);
  };

  useEffect(() => {
    (async () => {
      try {
        const stored = await loadCustomDataset();
        if (stored && stored.records.length > 0) {
          setRecords(stored.records);
          setMeta(stored.meta);
          setCustomSourceLabel(stored.sourceLabel);
        } else {
          await loadDefaultDataset();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load sales dataset");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleApplyDataset = async (result: CleanUploadResult, sourceLabel: string) => {
    setRecords(result.records);
    setMeta(result.meta);
    setFilters(DEFAULT_FILTERS);
    setCustomSourceLabel(sourceLabel);
    try {
      await saveCustomDataset({
        records: result.records,
        meta: result.meta,
        savedAt: new Date().toISOString(),
        sourceLabel,
      });
    } catch {
      // Non-fatal if IndexedDB is blocked
    }
  };

  const handleResetDefault = async () => {
    setLoading(true);
    await clearCustomDataset();
    await loadDefaultDataset();
    setFilters(DEFAULT_FILTERS);
    setLoading(false);
  };

  const slicerOptions = useMemo(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr)).sort();
    return {
      years: uniq(records.map((r) => String(r.Order_Year))),
      regions: ["East", "West", "South", "North"].filter((reg) =>
        records.some((r) => r.Region === reg)
      ),
      categories: uniq(records.map((r) => r.Product_Category)),
      segments: uniq(records.map((r) => r.Customer_Segment)),
      paymentMethods: uniq(records.map((r) => r.Payment_Method)),
      deliveryModes: uniq(records.map((r) => r.Delivery_Mode)),
    };
  }, [records]);

  const yearSpanLabel = useMemo(() => {
    if (slicerOptions.years.length === 0) return "";
    if (slicerOptions.years.length === 1) return slicerOptions.years[0];
    return `${slicerOptions.years[0]}–${slicerOptions.years[slicerOptions.years.length - 1]}`;
  }, [slicerOptions.years]);

  const filteredRecords = useMemo(() => filterRecords(records, filters), [records, filters]);
  const isFiltered = useMemo(
    () => Object.values(filters).some((v) => v !== "All"),
    [filters]
  );

  const allKpis = useMemo(() => computeKpis(records), [records]);
  const kpis = useMemo(() => computeKpis(filteredRecords), [filteredRecords]);
  const monthlyTrend = useMemo(() => computeMonthlyTrend(filteredRecords), [filteredRecords]);

  const geoLevel: "Region" | "State" | "City" =
    filters.state !== "All" ? "City" : filters.region !== "All" ? "State" : "Region";
  const geoData = useMemo(
    () => computeGeoBreakdown(filteredRecords, geoLevel),
    [filteredRecords, geoLevel]
  );

  const productMetrics = useMemo(() => computeProductMetrics(filteredRecords), [filteredRecords]);
  const categoryBreakdown = useMemo(
    () => computeDimensionBreakdown(filteredRecords, "Product_Category"),
    [filteredRecords]
  );
  const segmentBreakdown = useMemo(
    () => computeDimensionBreakdown(filteredRecords, "Customer_Segment"),
    [filteredRecords]
  );
  const paymentBreakdown = useMemo(
    () => computeDimensionBreakdown(filteredRecords, "Payment_Method"),
    [filteredRecords]
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Loading reconciled sales transactions...
          </p>
        </div>
      </div>
    );
  }

  if (error || !meta) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-base font-bold text-rose-700">Dataset Load Error</h1>
          <p className="mt-2 text-xs text-slate-600">{error ?? "Unknown error"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={darkMode ? "dark min-h-screen bg-slate-950 text-slate-100" : "min-h-screen bg-slate-50 text-slate-900"}>
      {/* Top Executive Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode ? "border-slate-800 bg-slate-950/90" : "border-slate-200/90 bg-white/90"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className={`text-base font-extrabold tracking-tight sm:text-lg ${darkMode ? "text-white" : "text-slate-900"}`}>
                  Sales Performance Dashboard
                </h1>
                <button
                  type="button"
                  onClick={() => setActiveTab("quality")}
                  className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/25 sm:inline-flex dark:text-emerald-400"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  0.00% Variance
                </button>
                {customSourceLabel && (
                  <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                    Updated: {customSourceLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Retail & E-Commerce • {formatInt(filteredRecords.length)} of {formatInt(records.length)} orders • {yearSpanLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Tabs */}
            <nav
              aria-label="Dashboard sections"
              className={`inline-flex rounded-xl p-1 text-xs font-semibold ${
                darkMode ? "bg-slate-900" : "bg-slate-100"
              }`}
            >
              {[
                { id: "overview" as const, label: "Overview", icon: BarChart3 },
                { id: "explorer" as const, label: "Product & Ledger", icon: Table2 },
                { id: "quality" as const, label: "Data Quality & SQL", icon: Database },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                      active
                        ? darkMode
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Add / Update CSV</span>
            </button>

            <button
              type="button"
              onClick={() => exportRecordsToCsv(filteredRecords, "sales_dashboard_slice.csv")}
              title="Export current filtered slice as CSV"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                darkMode
                  ? "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export CSV</span>
            </button>

            <button
              type="button"
              aria-label="Toggle dark mode"
              onClick={() => setDarkMode((d) => !d)}
              className={`rounded-xl border p-2 transition-colors ${
                darkMode
                  ? "border-slate-700 bg-slate-900 text-amber-400 hover:bg-slate-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        <SlicerBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
          options={slicerOptions}
          darkMode={darkMode}
        />

        <KpiCards
          kpis={kpis}
          baselineSales={allKpis.totalSales}
          isFiltered={isFiltered}
          darkMode={darkMode}
        />

        {activeTab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <MonthlyTrendChart
                  data={monthlyTrend}
                  selectedMonth={filters.month}
                  onSelectMonth={(month) => setFilters({ ...filters, month })}
                  darkMode={darkMode}
                />
              </div>
              <div className="xl:col-span-5">
                <RegionalDrilldown
                  data={geoData}
                  level={geoLevel}
                  filters={filters}
                  onChangeFilters={setFilters}
                  darkMode={darkMode}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <TopProductsChart
                  products={productMetrics}
                  selectedProduct={filters.product}
                  onSelectProduct={(product) => setFilters({ ...filters, product })}
                  darkMode={darkMode}
                />
              </div>
              <div className="xl:col-span-7">
                <CategorySegmentPanel
                  categories={categoryBreakdown}
                  segments={segmentBreakdown}
                  payments={paymentBreakdown}
                  selectedCategory={filters.category}
                  selectedSegment={filters.segment}
                  selectedPayment={filters.paymentMethod}
                  onSelectCategory={(category) => setFilters({ ...filters, category, product: "All" })}
                  onSelectSegment={(segment) => setFilters({ ...filters, segment })}
                  onSelectPayment={(paymentMethod) => setFilters({ ...filters, paymentMethod })}
                  darkMode={darkMode}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "explorer" && (
          <ProductExplorerTab
            records={filteredRecords}
            products={productMetrics}
            darkMode={darkMode}
          />
        )}

        {activeTab === "quality" && (
          <DataQualityTab
            meta={meta}
            dashboardTotalSales={allKpis.totalSales}
            dashboardRowCount={allKpis.totalOrders}
            darkMode={darkMode}
          />
        )}
      </main>

      <CsvUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        existingRecords={records}
        isCustomLoaded={Boolean(customSourceLabel)}
        onApplyDataset={handleApplyDataset}
        onResetDefault={handleResetDefault}
        darkMode={darkMode}
      />

      <footer className="mx-auto max-w-[1440px] border-t border-slate-200/70 px-4 py-6 text-center text-xs text-slate-500 sm:px-6 dark:border-slate-800">
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
          <span>
            Project No: 1 — Sales Performance Dashboard (HCLTech Career Shaper) • Cleaned via Python (pandas) • Modeled in Oracle SQL Star Schema • Reconciled at 0.0000% variance
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Name: Rishank • Section: AIML B • Roll No: 250032530156
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
