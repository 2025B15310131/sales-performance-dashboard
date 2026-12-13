import { ChevronRight, MapPin } from "lucide-react";
import type { FilterState, GeoMetric } from "../types/sales";
import { formatCompactINR, formatExactINR, formatInt, formatPct } from "../utils/formatters";

interface RegionalDrilldownProps {
  data: GeoMetric[];
  level: "Region" | "State" | "City";
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  darkMode: boolean;
}

export function RegionalDrilldown({
  data,
  level,
  filters,
  onChangeFilters,
  darkMode,
}: RegionalDrilldownProps) {
  const maxSales = Math.max(...data.map((d) => d.sales), 1);

  const handleDrill = (name: string) => {
    if (level === "Region") {
      onChangeFilters({ ...filters, region: name, state: "All", city: "All" });
    } else if (level === "State") {
      onChangeFilters({ ...filters, state: name, city: "All" });
    } else {
      onChangeFilters({ ...filters, city: filters.city === name ? "All" : name });
    }
  };

  return (
    <div
      className={`rounded-2xl border p-5 ${
        darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <MapPin className={`h-4 w-4 ${darkMode ? "text-indigo-400" : "text-indigo-600"}`} />
            <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
              Geographic Drill-Down ({level})
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Click a {level.toLowerCase()} bar to drill down: Region → State → City
          </p>
        </div>

        {/* Breadcrumb */}
        <nav aria-label="Geographic drilldown breadcrumb" className="flex items-center gap-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => onChangeFilters({ ...filters, region: "All", state: "All", city: "All" })}
            className={`rounded px-1.5 py-0.5 ${
              filters.region === "All"
                ? "font-bold text-indigo-600 dark:text-indigo-400"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            All Regions
          </button>
          {filters.region !== "All" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, state: "All", city: "All" })}
                className={`rounded px-1.5 py-0.5 ${
                  filters.state === "All"
                    ? "font-bold text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {filters.region}
              </button>
            </>
          )}
          {filters.state !== "All" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-bold text-indigo-600 dark:text-indigo-400">{filters.state}</span>
            </>
          )}
        </nav>
      </div>

      <div className="space-y-3">
        {data.slice(0, 8).map((row) => {
          const pct = (row.sales / maxSales) * 100;
          const isSelected =
            (level === "City" && filters.city === row.name) ||
            (level === "State" && filters.state === row.name) ||
            (level === "Region" && filters.region === row.name);

          return (
            <button
              key={row.name}
              type="button"
              onClick={() => handleDrill(row.name)}
              title={`${row.name}: ${formatExactINR(row.sales)} | Profit: ${formatExactINR(row.profit)}`}
              className={`group block w-full rounded-xl p-2 text-left transition-colors ${
                isSelected
                  ? darkMode
                    ? "bg-indigo-500/15 ring-1 ring-indigo-500/40"
                    : "bg-indigo-50 ring-1 ring-indigo-200"
                  : darkMode
                  ? "hover:bg-slate-800/70"
                  : "hover:bg-slate-50"
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`font-semibold ${darkMode ? "text-slate-100" : "text-slate-800"}`}>
                    {row.name}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {formatInt(row.orders)} orders • {formatPct(row.marginPct, 1)} margin
                  </span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className={`font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
                    {formatCompactINR(row.sales)}
                  </span>
                  <span className="w-11 text-right text-[11px] text-slate-500">
                    {formatPct(row.sharePct, 1)}
                  </span>
                </div>
              </div>
              <div className={`h-2 w-full overflow-hidden rounded-full ${darkMode ? "bg-slate-800" : "bg-slate-100"}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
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
