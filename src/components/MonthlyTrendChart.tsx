import { useState } from "react";
import type { MonthlyMetric } from "../types/sales";
import { formatCompactINR, formatExactINR, formatInt, formatPct } from "../utils/formatters";

interface MonthlyTrendChartProps {
  data: MonthlyMetric[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  darkMode: boolean;
}

export function MonthlyTrendChart({
  data,
  selectedMonth,
  onSelectMonth,
  darkMode,
}: MonthlyTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showProfitLine, setShowProfitLine] = useState(true);

  if (data.length === 0) {
    return (
      <div
        className={`flex h-80 items-center justify-center rounded-2xl border p-6 text-sm ${
          darkMode ? "border-slate-800 bg-slate-900/80 text-slate-400" : "border-slate-200 bg-white text-slate-500"
        }`}
      >
        No monthly records match the current filters.
      </div>
    );
  }

  const width = 760;
  const height = 268;
  const pad = { top: 28, right: 20, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxSales = Math.max(...data.map((d) => d.sales), 1);
  const rawMax = maxSales * 1.15;
  const step = rawMax >= 3000000 ? 500000 : rawMax >= 1000000 ? 250000 : rawMax >= 200000 ? 100000 : 25000;
  const yMax = Math.ceil(rawMax / step) * step;

  const slotW = plotW / data.length;
  const barW = Math.max(8, Math.min(24, slotW * 0.62));

  const profitPoints = data
    .map((d, i) => {
      const x = pad.left + i * slotW + slotW / 2;
      const y = pad.top + plotH - (d.profit / yMax) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: yMax * t,
    y: pad.top + plotH - t * plotH,
  }));

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div
      className={`rounded-2xl border p-5 ${
        darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
      }`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
            Monthly Sales & Profit Trend
          </h3>
          <p className="text-xs text-slate-500">
            Click any month bar to cross-filter the dashboard • Hover for MoM growth %
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" />
            Sales
          </span>
          <button
            type="button"
            onClick={() => setShowProfitLine((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 transition-colors ${
              showProfitLine
                ? darkMode
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
                : darkMode
                ? "border-slate-700 text-slate-400"
                : "border-slate-200 text-slate-500"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Profit Line
          </button>
        </div>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full overflow-visible">
          {yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={tick.y}
                y2={tick.y}
                stroke={darkMode ? "#1e293b" : "#f1f5f9"}
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] tabular-nums"
              >
                {formatCompactINR(tick.val)}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const x = pad.left + i * slotW + (slotW - barW) / 2;
            const barH = (d.sales / yMax) * plotH;
            const y = pad.top + plotH - barH;
            const isSelected = selectedMonth === d.month;
            const isDimmed = selectedMonth !== "All" && !isSelected;

            return (
              <g
                key={d.month}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => onSelectMonth(isSelected ? "All" : d.month)}
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(barH, 2)}
                  rx={4}
                  fill={isSelected ? "#4338ca" : hoveredIdx === i ? "#6366f1" : "#818cf8"}
                  opacity={isDimmed ? 0.35 : 0.92}
                />
                {(data.length <= 14 || i % 2 === 0) && (
                  <text
                    x={pad.left + i * slotW + slotW / 2}
                    y={height - 12}
                    textAnchor="middle"
                    className={`text-[9.5px] tabular-nums ${
                      isSelected ? "fill-indigo-600 font-bold" : "fill-slate-400"
                    }`}
                  >
                    {d.month.slice(2)}
                  </text>
                )}
              </g>
            );
          })}

          {showProfitLine && data.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth={2.2}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={profitPoints}
                className="pointer-events-none"
              />
              {data.map((d, i) => {
                const cx = pad.left + i * slotW + slotW / 2;
                const cy = pad.top + plotH - (d.profit / yMax) * plotH;
                return (
                  <circle
                    key={`p-${d.month}`}
                    cx={cx}
                    cy={cy}
                    r={hoveredIdx === i ? 4.5 : 2.8}
                    fill="#10b981"
                    stroke={darkMode ? "#0f172a" : "#ffffff"}
                    strokeWidth={1.5}
                    className="pointer-events-none"
                  />
                );
              })}
            </>
          )}
        </svg>

        {hovered && (
          <div
            className={`mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-xs ${
              darkMode
                ? "border-slate-700 bg-slate-800/90 text-slate-200"
                : "border-indigo-100 bg-indigo-50/70 text-slate-800"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {hovered.month}
              </span>
              <span>
                Sales: <strong className="tabular-nums">{formatExactINR(hovered.sales)}</strong>
              </span>
              <span>
                Profit: <strong className="text-emerald-600 tabular-nums dark:text-emerald-400">{formatExactINR(hovered.profit)}</strong> ({formatPct(hovered.marginPct, 1)})
              </span>
            </div>
            <div className="flex items-center gap-3 tabular-nums">
              <span>{formatInt(hovered.orders)} orders</span>
              {hovered.momGrowthPct !== null && (
                <span
                  className={`font-semibold ${
                    hovered.momGrowthPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  MoM: {hovered.momGrowthPct >= 0 ? "+" : ""}
                  {hovered.momGrowthPct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
