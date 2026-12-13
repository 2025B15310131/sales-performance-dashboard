import { useState } from "react";
import { Award } from "lucide-react";
import type { ProductMetric } from "../types/sales";
import { formatCompactINR, formatExactINR, formatInt, formatPct } from "../utils/formatters";

interface TopProductsChartProps {
  products: ProductMetric[];
  selectedProduct: string;
  onSelectProduct: (product: string) => void;
  darkMode: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  Electronics: "bg-indigo-500",
  Furniture: "bg-emerald-500",
  Clothing: "bg-amber-500",
  Grocery: "bg-sky-500",
  "Office Supplies": "bg-violet-500",
};

export function TopProductsChart({
  products,
  selectedProduct,
  onSelectProduct,
  darkMode,
}: TopProductsChartProps) {
  const [metric, setMetric] = useState<"sales" | "profit" | "units">("sales");

  const sorted = [...products]
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, 10);

  const maxVal = Math.max(...sorted.map((p) => p[metric]), 1);

  return (
    <div
      className={`rounded-2xl border p-5 ${
        darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <Award className={`h-4 w-4 ${darkMode ? "text-amber-400" : "text-amber-600"}`} />
            <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
              Top 10 Products
            </h3>
          </div>
          <p className="text-xs text-slate-500">Click any product to filter • Ranked by {metric}</p>
        </div>

        <div
          className={`inline-flex rounded-xl p-0.5 text-xs font-medium ${
            darkMode ? "bg-slate-800" : "bg-slate-100"
          }`}
        >
          {(["sales", "profit", "units"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`rounded-lg px-2.5 py-1 capitalize transition-colors ${
                metric === m
                  ? darkMode
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {sorted.map((p, idx) => {
          const val = p[metric];
          const pct = (val / maxVal) * 100;
          const isSelected = selectedProduct === p.product;

          return (
            <button
              key={p.product}
              type="button"
              onClick={() => onSelectProduct(isSelected ? "All" : p.product)}
              title={`${p.product} (${p.category}): Sales ${formatExactINR(p.sales)} | Profit ${formatExactINR(p.profit)} | ${p.orders} orders`}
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
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="w-4 font-mono text-[11px] font-bold text-slate-400">
                    #{idx + 1}
                  </span>
                  <span className={`truncate font-semibold ${darkMode ? "text-slate-100" : "text-slate-800"}`}>
                    {p.product}
                  </span>
                  <span
                    className={`hidden rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-block ${
                      darkMode ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {p.category}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 tabular-nums">
                  <span className="text-[11px] text-slate-400">
                    {formatPct(p.marginPct, 1)} margin
                  </span>
                  <span className={`font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
                    {metric === "units" ? `${formatInt(val)} units` : formatCompactINR(val)}
                  </span>
                </div>
              </div>
              <div className={`h-2 w-full overflow-hidden rounded-full ${darkMode ? "bg-slate-800" : "bg-slate-100"}`}>
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    CATEGORY_COLORS[p.category] ?? "bg-indigo-500"
                  }`}
                  style={{ width: `${Math.max(pct, 3)}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
