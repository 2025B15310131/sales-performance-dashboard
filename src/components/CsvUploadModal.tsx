import { useRef, useState } from "react";
import { CheckCircle2, Download, FileSpreadsheet, RotateCcw, Sparkles, Upload, X } from "lucide-react";
import type { CleanUploadResult } from "../utils/csvCleaner";
import { cleanAndMergeCsv, generateSampleNextYearCsv } from "../utils/csvCleaner";
import type { SaleRecord } from "../types/sales";
import { formatCompactINR, formatInt } from "../utils/formatters";

interface CsvUploadModalProps {
  open: boolean;
  onClose: () => void;
  existingRecords: SaleRecord[];
  isCustomLoaded: boolean;
  onApplyDataset: (result: CleanUploadResult, sourceLabel: string) => void;
  onResetDefault: () => void;
  darkMode: boolean;
}

export function CsvUploadModal({
  open,
  onClose,
  existingRecords,
  isCustomLoaded,
  onApplyDataset,
  onResetDefault,
  darkMode,
}: CsvUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPreview, setLastPreview] = useState<{
    filename: string;
    added: number;
    dupes: number;
    totalRows: number;
    totalSales: number;
    dateMin: string;
    dateMax: string;
  } | null>(null);

  if (!open) return null;

  const processCsvText = (text: string, filename: string) => {
    setError(null);
    try {
      const res = cleanAndMergeCsv(text, existingRecords, mode, filename);
      setLastPreview({
        filename,
        added: res.newRowsAdded,
        dupes: res.duplicatesRemoved,
        totalRows: res.records.length,
        totalSales: res.meta.reconciliation.cleaned_csv_total_sales,
        dateMin: res.meta.dataset.date_min,
        dateMax: res.meta.dataset.date_max,
      });
      onApplyDataset(res, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse CSV file.");
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => processCsvText(String(reader.result ?? ""), file.name);
    reader.onerror = () => setError("Could not read the selected file.");
    reader.readAsText(file);
  };

  const downloadSample2025 = () => {
    const csv = generateSampleNextYearCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "retail_sales_2025_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload or Append Sales CSV"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        className={`w-full max-w-xl rounded-2xl border p-6 shadow-2xl ${
          darkMode ? "border-slate-800 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-500/15 p-2 text-indigo-600 dark:text-indigo-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Add / Update Sales CSV Data</h2>
              <p className="text-xs text-slate-500">
                Upload next year&apos;s CSV (e.g. 2025/2026) — automatically cleans, deduplicates &amp; updates all KPIs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {[
            {
              id: "append" as const,
              title: "Append & Deduplicate",
              desc: "Merge new year's rows with current data (recommended)",
            },
            {
              id: "replace" as const,
              title: "Replace Dataset",
              desc: "Load only the newly uploaded CSV file",
            },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`rounded-xl border p-3 text-left transition-all ${
                mode === opt.id
                  ? "border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/30"
                  : darkMode
                  ? "border-slate-800 hover:border-slate-700"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="text-xs font-bold">{opt.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</div>
            </button>
          ))}
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition-colors ${
            dragging
              ? "border-indigo-500 bg-indigo-500/10"
              : darkMode
              ? "border-slate-700 bg-slate-800/40 hover:border-indigo-500/60"
              : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30"
          }`}
        >
          <Upload className="h-7 w-7 text-indigo-500" />
          <p className="mt-2 text-xs font-semibold">
            Drag &amp; drop your <span className="font-mono">.csv</span> file here, or click to browse
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Supports raw messy CSVs (mixed dates, region typos, duplicates, nulls) or cleaned CSVs
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {/* Quick 2025 Demo / Template Actions */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => processCsvText(generateSampleNextYearCsv(), "retail_sales_2025_sample.csv")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Test Now with 2025 Sample Data (+6 rows)
          </button>

          <button
            type="button"
            onClick={downloadSample2025}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
              darkMode
                ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                : "border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            Download 2025 CSV Template
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        {lastPreview && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <div className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Loaded &amp; Cleaned: {lastPreview.filename}
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1 text-[11px] sm:grid-cols-4">
              <span>New rows: <strong>+{formatInt(lastPreview.added)}</strong></span>
              <span>Dupes skipped: <strong>{formatInt(lastPreview.dupes)}</strong></span>
              <span>Total rows: <strong>{formatInt(lastPreview.totalRows)}</strong></span>
              <span>Sales: <strong>{formatCompactINR(lastPreview.totalSales)}</strong></span>
            </div>
            <div className="mt-1 text-[11px]">
              Date coverage updated: <strong>{lastPreview.dateMin} → {lastPreview.dateMax}</strong>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
          {isCustomLoaded ? (
            <button
              type="button"
              onClick={() => {
                setLastPreview(null);
                onResetDefault();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Default 2023–2024 Dataset
            </button>
          ) : (
            <span className="text-[11px] text-slate-500">
              Tip: Drop CSVs in <code className="font-mono">data/raw/</code> + run <code className="font-mono">clean_sales_data.py</code> to deploy permanently.
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
