import {
  IndianRupee,
  TrendingUp,
  Percent,
  ShoppingBag,
  Package,
  Receipt,
  RotateCcw,
  Star,
} from "lucide-react";
import type { KpiMetrics } from "../types/sales";
import { formatCompactINR, formatExactINR, formatInt, formatPct } from "../utils/formatters";

interface KpiCardsProps {
  kpis: KpiMetrics;
  baselineSales: number;
  isFiltered: boolean;
  darkMode: boolean;
}

export function KpiCards({ kpis, baselineSales, isFiltered, darkMode }: KpiCardsProps) {
  const shareOfTotal = baselineSales > 0 ? (kpis.totalSales / baselineSales) * 100 : 0;

  const cards = [
    {
      label: "Total Sales",
      value: formatCompactINR(kpis.totalSales),
      sub: isFiltered
        ? `${formatPct(shareOfTotal, 1)} of total (${formatExactINR(kpis.totalSales)})`
        : formatExactINR(kpis.totalSales),
      icon: IndianRupee,
      accent: "indigo",
    },
    {
      label: "Total Profit",
      value: formatCompactINR(kpis.totalProfit),
      sub: formatExactINR(kpis.totalProfit),
      icon: TrendingUp,
      accent: "emerald",
    },
    {
      label: "Profit Margin",
      value: formatPct(kpis.profitMarginPct),
      sub: `Cost: ${formatCompactINR(kpis.totalCost)}`,
      icon: Percent,
      accent: "teal",
    },
    {
      label: "Total Orders",
      value: formatInt(kpis.totalOrders),
      sub: `${formatInt(kpis.uniqueCustomers)} unique customers`,
      icon: ShoppingBag,
      accent: "blue",
    },
    {
      label: "Units Sold",
      value: formatInt(kpis.totalUnits),
      sub: `${(kpis.totalOrders > 0 ? kpis.totalUnits / kpis.totalOrders : 0).toFixed(2)} units / order`,
      icon: Package,
      accent: "violet",
    },
    {
      label: "Avg Order Value",
      value: formatCompactINR(kpis.avgOrderValue),
      sub: formatExactINR(kpis.avgOrderValue),
      icon: Receipt,
      accent: "amber",
    },
    {
      label: "Return Rate",
      value: formatPct(kpis.returnRatePct),
      sub: `${formatInt((kpis.returnRatePct / 100) * kpis.totalOrders)} returned orders`,
      icon: RotateCcw,
      accent: "rose",
    },
    {
      label: "Avg Rating & SLA",
      value: `${kpis.avgRating.toFixed(2)} / 5.0`,
      sub: `Avg delivery: ${kpis.avgDeliveryDays.toFixed(1)} days`,
      icon: Star,
      accent: "sky",
    },
  ] as const;

  const accentClasses: Record<string, string> = {
    indigo: darkMode ? "bg-indigo-500/15 text-indigo-400" : "bg-indigo-50 text-indigo-600",
    emerald: darkMode ? "bg-emerald-500/15 text-emerald-400" : "bg-emerald-50 text-emerald-600",
    teal: darkMode ? "bg-teal-500/15 text-teal-400" : "bg-teal-50 text-teal-600",
    blue: darkMode ? "bg-blue-500/15 text-blue-400" : "bg-blue-50 text-blue-600",
    violet: darkMode ? "bg-violet-500/15 text-violet-400" : "bg-violet-50 text-violet-600",
    amber: darkMode ? "bg-amber-500/15 text-amber-400" : "bg-amber-50 text-amber-600",
    rose: darkMode ? "bg-rose-500/15 text-rose-400" : "bg-rose-50 text-rose-600",
    sky: darkMode ? "bg-sky-500/15 text-sky-400" : "bg-sky-50 text-sky-600",
  };

  return (
    <section aria-label="Executive KPIs" className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            title={card.sub}
            className={`group rounded-2xl border p-4 transition-all duration-150 ${
              darkMode
                ? "border-slate-800 bg-slate-900/80 hover:border-slate-700"
                : "border-slate-200/90 bg-white shadow-xs hover:border-indigo-200 hover:shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-semibold tracking-wide uppercase ${
                  darkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {card.label}
              </span>
              <span className={`rounded-lg p-1.5 ${accentClasses[card.accent]}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div
              className={`mt-2.5 text-xl font-bold tracking-tight tabular-nums ${
                darkMode ? "text-white" : "text-slate-900"
              }`}
            >
              {card.value}
            </div>
            <div
              className={`mt-1 truncate text-[11px] tabular-nums ${
                darkMode ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {card.sub}
            </div>
          </div>
        );
      })}
    </section>
  );
}
