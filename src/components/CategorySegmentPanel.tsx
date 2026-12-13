import type { DimensionMetric } from "../types/sales";
import { formatCompactINR, formatInt, formatPct } from "../utils/formatters";

interface CategorySegmentPanelProps {
  categories: DimensionMetric[];
  segments: DimensionMetric[];
  payments: DimensionMetric[];
  selectedCategory: string;
  selectedSegment: string;
  selectedPayment: string;
  onSelectCategory: (cat: string) => void;
  onSelectSegment: (seg: string) => void;
  onSelectPayment: (pay: string) => void;
  darkMode: boolean;
}

const DONUT_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#0ea5e9", "#8b5cf6"];

export function CategorySegmentPanel({
  categories,
  segments,
  payments,
  selectedCategory,
  selectedSegment,
  selectedPayment,
  onSelectCategory,
  onSelectSegment,
  onSelectPayment,
  darkMode,
}: CategorySegmentPanelProps) {
  // SVG Donut calculation
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Category Donut & Legend */}
      <div
        className={`rounded-2xl border p-5 ${
          darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
        }`}
      >
        <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
          Sales by Product Category
        </h3>
        <p className="mb-4 text-xs text-slate-500">Click category to cross-filter</p>

        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <svg viewBox="0 0 148 148" className="h-36 w-36 shrink-0 -rotate-90">
            {categories.map((cat, idx) => {
              const strokeDasharray = `${(cat.sharePct / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -((cumulativePct / 100) * circumference);
              cumulativePct += cat.sharePct;
              const isSelected = selectedCategory === cat.label;
              const isDimmed = selectedCategory !== "All" && !isSelected;

              return (
                <circle
                  key={cat.label}
                  cx="74"
                  cy="74"
                  r={radius}
                  fill="transparent"
                  stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                  strokeWidth={isSelected ? 22 : 18}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  opacity={isDimmed ? 0.35 : 1}
                  className="cursor-pointer transition-all"
                  onClick={() => onSelectCategory(isSelected ? "All" : cat.label)}
                />
              );
            })}
          </svg>

          <div className="w-full space-y-1.5">
            {categories.map((cat, idx) => {
              const isSelected = selectedCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => onSelectCategory(isSelected ? "All" : cat.label)}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors ${
                    isSelected
                      ? darkMode
                        ? "bg-indigo-500/20 text-white"
                        : "bg-indigo-50 text-indigo-900"
                      : darkMode
                      ? "hover:bg-slate-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="font-medium">{cat.label}</span>
                  </span>
                  <span className="tabular-nums font-semibold">
                    {formatCompactINR(cat.sales)}{" "}
                    <span className="text-[11px] font-normal text-slate-400">
                      ({cat.sharePct.toFixed(1)}%)
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customer Segment Performance */}
      <div
        className={`rounded-2xl border p-5 ${
          darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
        }`}
      >
        <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
          Customer Segment Mix
        </h3>
        <p className="mb-4 text-xs text-slate-500">Revenue, AOV & Margin by Segment</p>

        <div className="space-y-3">
          {segments.map((seg) => {
            const isSelected = selectedSegment === seg.label;
            return (
              <button
                key={seg.label}
                type="button"
                onClick={() => onSelectSegment(isSelected ? "All" : seg.label)}
                className={`block w-full rounded-xl border p-3 text-left transition-colors ${
                  isSelected
                    ? darkMode
                      ? "border-indigo-500/50 bg-indigo-500/15"
                      : "border-indigo-300 bg-indigo-50"
                    : darkMode
                    ? "border-slate-800 bg-slate-800/40 hover:border-slate-700"
                    : "border-slate-100 bg-slate-50/70 hover:border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
                    {seg.label}
                  </span>
                  <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {formatCompactINR(seg.sales)} ({seg.sharePct.toFixed(1)}%)
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>{formatInt(seg.orders)} orders</span>
                  <span>AOV: {formatCompactINR(seg.aov)}</span>
                  <span>Margin: {formatPct(seg.marginPct, 1)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Payment Method Breakdown */}
      <div
        className={`rounded-2xl border p-5 ${
          darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
        }`}
      >
        <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
          Payment Channel Mix
        </h3>
        <p className="mb-4 text-xs text-slate-500">Sales volume & return rate by payment mode</p>

        <div className="space-y-2.5">
          {payments.map((pay) => {
            const isSelected = selectedPayment === pay.label;
            return (
              <button
                key={pay.label}
                type="button"
                onClick={() => onSelectPayment(isSelected ? "All" : pay.label)}
                className={`block w-full rounded-xl p-2 text-left transition-colors ${
                  isSelected
                    ? darkMode
                      ? "bg-indigo-500/15 ring-1 ring-indigo-500/40"
                      : "bg-indigo-50 ring-1 ring-indigo-200"
                    : darkMode
                    ? "hover:bg-slate-800/70"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${darkMode ? "text-slate-100" : "text-slate-800"}`}>
                    {pay.label}
                  </span>
                  <span className="tabular-nums font-bold">
                    {formatCompactINR(pay.sales)}{" "}
                    <span className="text-[11px] font-normal text-slate-400">
                      ({formatInt(pay.orders)})
                    </span>
                  </span>
                </div>
                <div className={`h-1.5 w-full overflow-hidden rounded-full ${darkMode ? "bg-slate-800" : "bg-slate-100"}`}>
                  <div
                    className="h-full rounded-full bg-teal-500"
                    style={{ width: `${Math.max(pay.sharePct * 3.5, 6)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
