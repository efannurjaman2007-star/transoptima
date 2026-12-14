import React from 'react';
import {
  Menu,
  Play,
  Download,
  FileSpreadsheet,
  Sparkles,
  Search,
} from 'lucide-react';

export default function Header({
  onOpenSidebar,
  onRunOptimization,
  onOpenSearch,
  isOptimizing,
  onExportStops,
  onExportResults,
  hasResult,
  stopsCount,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="flex flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="mt-0.5 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-xs hover:bg-slate-50 lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-blue-900">
                <Sparkles className="h-3 w-3 text-sky-600" />
                TRANSOPTIMA
              </span>
              <span className="text-xs font-medium text-slate-400">
                Indonesia AKAP Transit Analytics
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Data Simulasi
              </span>
            </div>
            <h2 className="mt-1 text-sm font-bold leading-snug text-[#0b2545] sm:text-base lg:text-[17px]">
              Pencarian &amp; Optimasi Rute Bus Antarkota Antarprovinsi (Simulated Annealing &amp; OSRM)
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-blue-900 shadow-xs transition hover:bg-sky-100"
          >
            <Search className="h-3.5 w-3.5 text-sky-600" />
            <span>Cari Rute</span>
          </button>

          <button
            type="button"
            onClick={onExportStops}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-900"
            title="Unduh Data Pemberhentian (CSV)"
          >
            <Download className="h-3.5 w-3.5 text-sky-600" />
            <span className="hidden sm:inline">CSV Titik</span>
          </button>

          <button
            type="button"
            onClick={onExportResults}
            disabled={!hasResult}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
            title="Unduh Hasil Optimasi (CSV)"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-blue-700" />
            <span className="hidden sm:inline">CSV Optimasi</span>
          </button>

          <button
            type="button"
            onClick={onRunOptimization}
            disabled={isOptimizing || stopsCount < 2}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2545] to-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-900/20 transition hover:from-blue-900 hover:to-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current text-sky-300" />
            <span>{isOptimizing ? 'Memproses SA...' : 'Optimasi Rute'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
