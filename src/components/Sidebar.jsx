import React from 'react';
import {
  LayoutDashboard,
  Search,
  MapPin,
  Map as MapIcon,
  BarChart3,
  Play,
  Bus,
  X,
  Sliders,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'search', label: 'Pencarian Rute AKAP', icon: Search },
  { id: 'halte', label: 'Terminal & Pemberhentian', icon: MapPin },
  { id: 'map', label: 'Peta Rute Indonesia', icon: MapIcon },
  { id: 'results', label: 'Hasil & Grafik SA', icon: BarChart3 },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  saParams,
  onRunOptimization,
  isOptimizing,
  stopsCount,
  routeTitle,
}) {
  const wD = Number(saParams.weightDistance ?? 0.3);
  const wT = Number(saParams.weightTime ?? 0.3);
  const wP = Number(saParams.weightPassenger ?? 0.4);
  const wSum = wD + wT + wP || 1;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#0b2545] text-white shadow-2xl transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-sky-400/20 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 shadow-lg shadow-sky-500/30">
              <Bus className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-wide text-white">
                TRANS<span className="text-sky-400">OPTIMA</span>
              </h1>
              <p className="text-[11px] font-medium text-sky-200/80">
                AKAP Indonesia SA Router
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-sky-200 hover:bg-white/10 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-5">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-sky-300/60">
            Menu Utama
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-900/40'
                    : 'text-sky-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      isActive ? 'text-white' : 'text-sky-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'halte' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-sky-900/70 text-sky-200'
                    }`}
                  >
                    {stopsCount}
                  </span>
                )}
              </button>
            );
          })}

          {/* SA Parameter Summary Box */}
          <div className="mt-6 rounded-2xl border border-sky-400/20 bg-[#13315c]/80 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Sliders className="h-3.5 w-3.5" />
              Parameter SA Aktif
            </div>
            <div className="space-y-1.5 text-xs text-sky-100/85">
              <div className="flex justify-between">
                <span>Initial Temp (T₀)</span>
                <span className="font-semibold text-white">
                  {saParams.initialTemperature}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Cooling Rate (α)</span>
                <span className="font-semibold text-white">
                  {saParams.coolingRate}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Max Iterations</span>
                <span className="font-semibold text-white">
                  {saParams.maxIterations}
                </span>
              </div>
              <div className="border-t border-sky-400/15 pt-1.5">
                <div className="flex justify-between">
                  <span>Bobot Jarak</span>
                  <span className="font-semibold text-sky-300">
                    {Math.round((wD / wSum) * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Bobot Waktu</span>
                  <span className="font-semibold text-sky-300">
                    {Math.round((wT / wSum) * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Bobot Penumpang</span>
                  <span className="font-semibold text-emerald-300">
                    {Math.round((wP / wSum) * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </nav>

        {/* Bottom CTA */}
        <div className="border-t border-sky-400/20 p-4">
          <button
            type="button"
            disabled={isOptimizing || stopsCount < 2}
            onClick={() => {
              onRunOptimization();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-3 text-sm font-bold text-[#0b2545] shadow-lg shadow-sky-500/20 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {isOptimizing ? 'Mengoptimasi...' : 'Jalankan Optimasi'}
          </button>
          <p className="mt-2.5 truncate text-center text-[11px] text-sky-200/70">
            {routeTitle || 'Cakupan: Seluruh Indonesia'}
          </p>
        </div>
      </aside>
    </>
  );
}
