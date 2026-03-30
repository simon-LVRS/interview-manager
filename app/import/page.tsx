"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";

type Headers = string[];
type Preview = string[][];

const REQUIRED_COLS = ["name", "email"] as const;
const OPTIONAL_COLS = ["company", "role", "linkedin", "notes"] as const;

export default function ImportPage() {
  const router = useRouter();
  const [sheetUrl, setSheetUrl] = useState("");
  const [headers, setHeaders] = useState<Headers | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [columnMap, setColumnMap] = useState<Record<string, number>>({ name: 0, email: 1 });
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [error, setError] = useState("");

  const loadPreview = async () => {
    setLoadingPreview(true);
    setError("");
    setHeaders(null);
    setPreview(null);
    const res = await fetch(`/api/import?sheetUrl=${encodeURIComponent(sheetUrl)}`);
    setLoadingPreview(false);
    if (res.ok) {
      const data = await res.json();
      setHeaders(data.headers);
      setPreview(data.preview);
      // Auto-detect column indices by header name
      const autoMap: Record<string, number> = {};
      data.headers.forEach((h: string, i: number) => {
        const lc = h.toLowerCase().trim();
        if (lc.includes("name") && !autoMap.name) autoMap.name = i;
        if (lc.includes("email") && !autoMap.email) autoMap.email = i;
        if (lc.includes("company")) autoMap.company = i;
        if (lc.includes("role") || lc.includes("title")) autoMap.role = i;
        if (lc.includes("linkedin")) autoMap.linkedin = i;
        if (lc.includes("note")) autoMap.notes = i;
      });
      setColumnMap({ name: 0, email: 1, ...autoMap });
    } else {
      const d = await res.json();
      setError(d.error ?? "Failed to load sheet.");
    }
  };

  const runImport = async () => {
    setImporting(true);
    setError("");
    const res = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sheetUrl, columnMap }),
    });
    setImporting(false);
    if (res.ok) {
      const data = await res.json();
      setResult(data);
    } else {
      const d = await res.json();
      setError(d.error ?? "Import failed.");
    }
  };

  if (result) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="max-w-lg mx-auto px-4 py-20 text-center">
          <p className="text-5xl mb-4">✅</p>
          <h2 className="text-2xl font-bold text-slate-800">Import complete</h2>
          <p className="text-slate-500 mt-2">
            <strong className="text-emerald-600">{result.imported}</strong> customers imported,{" "}
            <strong className="text-slate-500">{result.skipped}</strong> skipped.
          </p>
          <button
            onClick={() => router.push("/")}
            className="mt-6 px-6 py-2.5 bg-sky-600 text-white rounded-lg font-medium hover:bg-sky-700"
          >
            View pipeline →
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Import from Google Sheets</h1>
        <p className="text-slate-400 text-sm mb-6">
          Paste the URL of your Google Sheet. The sheet must be shared with your Google account.
        </p>

        {/* URL input */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Google Sheet URL</label>
            <div className="flex gap-2 mt-1">
              <input
                type="url"
                placeholder="https://docs.google.com/spreadsheets/d/…"
                value={sheetUrl}
                onChange={(e) => { setSheetUrl(e.target.value); setHeaders(null); setPreview(null); }}
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400"
              />
              <button
                onClick={loadPreview}
                disabled={!sheetUrl || loadingPreview}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
              >
                {loadingPreview ? "Loading…" : "Preview"}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 text-sm">{error}</div>
          )}
        </div>

        {/* Column mapping */}
        {headers && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mt-4 space-y-4">
            <h2 className="font-semibold text-slate-700">Map columns</h2>
            <p className="text-sm text-slate-400">Match your sheet columns to the fields below.</p>

            <div className="grid grid-cols-2 gap-4">
              {[...REQUIRED_COLS, ...OPTIONAL_COLS].map((col) => (
                <div key={col}>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                    {col} {REQUIRED_COLS.includes(col as typeof REQUIRED_COLS[number]) ? "*" : ""}
                  </label>
                  <select
                    value={columnMap[col] ?? ""}
                    onChange={(e) =>
                      setColumnMap({ ...columnMap, [col]: e.target.value === "" ? undefined as unknown as number : Number(e.target.value) })
                    }
                    className="mt-1 w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-sky-400"
                  >
                    {!REQUIRED_COLS.includes(col as typeof REQUIRED_COLS[number]) && (
                      <option value="">— skip —</option>
                    )}
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        Col {i + 1}: {h || `(empty)`}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Preview table */}
            {preview && preview.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Preview (first 5 rows)</p>
                <div className="overflow-x-auto rounded-lg border border-slate-100">
                  <table className="min-w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        {headers.map((h, i) => (
                          <th key={i} className="px-3 py-2 text-left font-medium text-slate-500 whitespace-nowrap">{h || `Col ${i+1}`}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((row, ri) => (
                        <tr key={ri} className="border-t border-slate-100">
                          {headers.map((_, ci) => (
                            <td key={ci} className="px-3 py-2 text-slate-600 truncate max-w-[150px]">{row[ci] ?? ""}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => { setHeaders(null); setPreview(null); }}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50"
              >
                Back
              </button>
              <button
                onClick={runImport}
                disabled={importing || !columnMap.name || columnMap.email === undefined}
                className="flex-1 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
              >
                {importing ? "Importing…" : "Import customers"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
