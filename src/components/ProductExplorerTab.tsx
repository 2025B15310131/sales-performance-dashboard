import { useMemo, useState } from "react";
import { ArrowUpDown, Download, Search } from "lucide-react";
import type { ProductMetric, SaleRecord } from "../types/sales";
import { exportRecordsToCsv, formatExactINR, formatInt, formatPct } from "../utils/formatters";

interface ProductExplorerTabProps {
  records: SaleRecord[];
  products: ProductMetric[];
  darkMode: boolean;
}

export function ProductExplorerTab({ records, products, darkMode }: ProductExplorerTabProps) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<"sales" | "profit" | "orders" | "marginPct" | "returnRatePct">("sales");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const sortedProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter(
        (p) =>
          !q ||
          p.product.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .sort((a, b) => (sortAsc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]));
  }, [products, query, sortKey, sortAsc]);

  const filteredTxns = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.Transaction_ID.toLowerCase().includes(q) ||
        r.Customer_ID.toLowerCase().includes(q) ||
        r.Product.toLowerCase().includes(q) ||
        r.City.toLowerCase().includes(q) ||
        r.State.toLowerCase().includes(q)
    );
  }, [records, query]);

  const totalPages = Math.max(1, Math.ceil(filteredTxns.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredTxns.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Export Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
          darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
        }`}
      >
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search Product, Category, Transaction_ID, Customer_ID, State, or City..."
            className={`w-full rounded-xl border py-2 pr-4 pl-9 text-xs outline-none ${
              darkMode
                ? "border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-indigo-400"
                : "border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
            }`}
          />
        </div>

        <button
          type="button"
          onClick={() => exportRecordsToCsv(filteredTxns, "filtered_retail_sales.csv")}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
        >
          <Download className="h-3.5 w-3.5" />
          Export {formatInt(filteredTxns.length)} Rows (CSV)
        </button>
      </div>

      {/* Product Performance Matrix */}
      <div
        className={`overflow-hidden rounded-2xl border ${
          darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
        }`}
      >
        <div className="border-b border-slate-200/70 px-5 py-3.5 dark:border-slate-800">
          <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
            All Products Performance Matrix ({sortedProducts.length} SKUs)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead
              className={`border-b text-[11px] uppercase ${
                darkMode
                  ? "border-slate-800 bg-slate-800/50 text-slate-400"
                  : "border-slate-100 bg-slate-50 text-slate-500"
              }`}
            >
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => toggleSort("orders")} className="inline-flex items-center gap-1 hover:text-indigo-500">
                    Orders <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Units</th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => toggleSort("sales")} className="inline-flex items-center gap-1 hover:text-indigo-500">
                    Total Sales <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => toggleSort("profit")} className="inline-flex items-center gap-1 hover:text-indigo-500">
                    Total Profit <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => toggleSort("marginPct")} className="inline-flex items-center gap-1 hover:text-indigo-500">
                    Margin % <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">
                  <button type="button" onClick={() => toggleSort("returnRatePct")} className="inline-flex items-center gap-1 hover:text-indigo-500">
                    Return % <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Avg Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {sortedProducts.map((p) => (
                <tr key={p.product} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-2.5 font-semibold">{p.product}</td>
                  <td className="px-4 py-2.5 text-slate-500">{p.category}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatInt(p.orders)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatInt(p.units)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatExactINR(p.sales)}</td>
                  <td className="px-4 py-2.5 text-right text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatExactINR(p.profit)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatPct(p.marginPct, 1)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatPct(p.returnRatePct, 1)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{p.avgRating.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Drill-Down Ledger */}
      <div
        className={`overflow-hidden rounded-2xl border ${
          darkMode ? "border-slate-800 bg-slate-900/80" : "border-slate-200/90 bg-white shadow-xs"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 px-5 py-3.5 dark:border-slate-800">
          <h3 className={`text-sm font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
            Transaction Ledger ({formatInt(filteredTxns.length)} orders)
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700"
            >
              Prev
            </button>
            <span className="tabular-nums text-slate-500">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700"
            >
              Next
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead
              className={`border-b text-[11px] uppercase ${
                darkMode
                  ? "border-slate-800 bg-slate-800/50 text-slate-400"
                  : "border-slate-100 bg-slate-50 text-slate-500"
              }`}
            >
              <tr>
                <th className="px-4 py-2.5">Txn ID</th>
                <th className="px-4 py-2.5">Order Date</th>
                <th className="px-4 py-2.5">Region / State / City</th>
                <th className="px-4 py-2.5">Segment</th>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5 text-right">Qty</th>
                <th className="px-4 py-2.5 text-right">Sales</th>
                <th className="px-4 py-2.5 text-right">Profit</th>
                <th className="px-4 py-2.5">Payment</th>
                <th className="px-4 py-2.5">Returned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {pageRows.map((r) => (
                <tr key={r.Transaction_ID} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-2 font-mono text-[11px] font-medium">{r.Transaction_ID}</td>
                  <td className="px-4 py-2 tabular-nums">{r.Order_Date}</td>
                  <td className="px-4 py-2">
                    {r.Region} • {r.State} ({r.City})
                  </td>
                  <td className="px-4 py-2">{r.Customer_Segment}</td>
                  <td className="px-4 py-2 font-medium">{r.Product}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{r.Quantity}</td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums">{formatExactINR(r.Sales)}</td>
                  <td className="px-4 py-2 text-right text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatExactINR(r.Profit)}
                  </td>
                  <td className="px-4 py-2">{r.Payment_Method}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        r.Returned === "Yes"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                      }`}
                    >
                      {r.Returned}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
