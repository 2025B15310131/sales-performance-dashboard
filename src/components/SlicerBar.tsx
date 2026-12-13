import { Filter, RotateCcw, X } from "lucide-react";
import type { FilterState } from "../types/sales";

interface SlicerBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  options: {
    years: string[];
    regions: string[];
    categories: string[];
    segments: string[];
    paymentMethods: string[];
    deliveryModes: string[];
  };
  darkMode: boolean;
}

export function SlicerBar({ filters, onChange, onReset, options, darkMode }: SlicerBarProps) {
  const activeTags: { key: keyof FilterState; label: string; value: string }[] = [];
  const labelMap: Record<keyof FilterState, string> = {
    year: "Year",
    region: "Region",
    state: "State",
    city: "City",
    category: "Category",
    segment: "Segment",
    paymentMethod: "Payment",
    deliveryMode: "Delivery",
    returned: "Returned",
    month: "Month",
    product: "Product",
  };

  (Object.keys(filters) as (keyof FilterState)[]).forEach((key) => {
    if (filters[key] !== "All") {
      activeTags.push({ key, label: labelMap[key], value: filters[key] });
    }
  });

  const selectClass = `w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none transition-colors ${
    darkMode
      ? "border-slate-700 bg-slate-800/90 text-slate-100 focus:border-indigo-400"
      : "border-slate-200 bg-slate-50/80 text-slate-800 focus:border-indigo-500 focus:bg-white"
  }`;

  const clearSingle = (key: keyof FilterState) => {
    const next = { ...filters, [key]: "All" };
    if (key === "region") {
      next.state = "All";
      next.city = "All";
    }
    if (key === "state") {
      next.city = "All";
    }
    onChange(next);
  };

  const yearRangeLabel =
    options.years.length > 1
      ? `${options.years[0]}–${options.years[options.years.length - 1]}`
      : options.years[0] ?? "All";

  return (
    <section
      aria-label="Interactive Slicers"
      className={`rounded-2xl border p-4 ${
        darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Filter className={`h-4 w-4 ${darkMode ? "text-indigo-400" : "text-indigo-600"}`} />
          <h2 className={`text-xs font-semibold tracking-wider uppercase ${darkMode ? "text-slate-300" : "text-slate-700"}`}>
            Interactive Slicers (6 Dimensions)
          </h2>
        </div>

        {activeTags.length > 0 && (
          <button
            type="button"
            onClick={onReset}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              darkMode
                ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            Reset All ({activeTags.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Order Year</label>
          <select
            aria-label="Order Year Slicer"
            value={filters.year}
            onChange={(e) => onChange({ ...filters, year: e.target.value, month: "All" })}
            className={selectClass}
          >
            <option value="All">All Years ({yearRangeLabel})</option>
            {options.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Region</label>
          <select
            aria-label="Region Slicer"
            value={filters.region}
            onChange={(e) =>
              onChange({ ...filters, region: e.target.value, state: "All", city: "All" })
            }
            className={selectClass}
          >
            <option value="All">All Regions (4)</option>
            {options.regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Product Category</label>
          <select
            aria-label="Product Category Slicer"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value, product: "All" })}
            className={selectClass}
          >
            <option value="All">All Categories (5)</option>
            {options.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Customer Segment</label>
          <select
            aria-label="Customer Segment Slicer"
            value={filters.segment}
            onChange={(e) => onChange({ ...filters, segment: e.target.value })}
            className={selectClass}
          >
            <option value="All">All Segments (3)</option>
            {options.segments.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Payment Method</label>
          <select
            aria-label="Payment Method Slicer"
            value={filters.paymentMethod}
            onChange={(e) => onChange({ ...filters, paymentMethod: e.target.value })}
            className={selectClass}
          >
            <option value="All">All Payment Modes</option>
            {options.paymentMethods.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-500">Delivery & Return</label>
          <div className="flex gap-1.5">
            <select
              aria-label="Delivery Mode Slicer"
              value={filters.deliveryMode}
              onChange={(e) => onChange({ ...filters, deliveryMode: e.target.value })}
              className={selectClass}
            >
              <option value="All">All Modes</option>
              {options.deliveryModes.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Return Status Slicer"
              value={filters.returned}
              onChange={(e) => onChange({ ...filters, returned: e.target.value })}
              className={selectClass}
            >
              <option value="All">All</option>
              <option value="No">Kept</option>
              <option value="Yes">Returned</option>
            </select>
          </div>
        </div>
      </div>

      {activeTags.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/60 pt-2.5 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500">Active filters:</span>
          {activeTags.map((tag) => (
            <button
              key={tag.key}
              type="button"
              onClick={() => clearSingle(tag.key)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                darkMode
                  ? "bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30"
                  : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              <span>
                {tag.label}: <strong>{tag.value}</strong>
              </span>
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
