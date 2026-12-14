import React from 'react';
import {
  MapPin,
  Users,
  Route,
  Clock,
  TrendingDown,
  ArrowRight,
  Map as MapIcon,
  BarChart3,
  Search,
  Info,
} from 'lucide-react';
import {
  DistanceComparisonChart,
  PassengerDistributionChart,
} from './ChartsPanel';
import { formatDuration } from '../utils/osrm';
import { DATA_SIMULATION_NOTICE } from '../data/indonesiaTransitData';

export default function Dashboard({
  stops,
  startId,
  endId,
  result,
  routeTitle,
  onNavigate,
  onRunOptimization,
}) {
  const totalStops = stops.length;
  const totalPassengers = stops.reduce(
    (sum, stop) => sum + (Number(stop.passengers) || 0),
    0
  );

  const initialDistance = result?.initialEval?.totalDistance ?? 0;
  const optimizedDistance = result?.bestEval?.totalDistance ?? 0;
  const distanceSavedPercent = result?.distanceSavedPercent ?? 0;
  const distanceSavedKm = result?.distanceSaved ?? 0;

  const initialDurationMin = result?.initialEval?.totalDurationMin ?? 0;
  const optimizedDurationMin = result?.bestEval?.totalDurationMin ?? 0;
  const timeSavedPercent = result?.timeSavedPercent ?? 0;
  const timeSavedMin = result?.timeSavedMin ?? 0;

  const overallEfficiencyPercent = result?.objectiveSavedPercent ?? 0;

  const startStop = stops.find((s) => s.id === startId) || stops[0];
  const endStop = stops.find((s) => s.id === endId) || stops[stops.length - 1];

  const sourceBadge =
    result?.routeSource === 'osrm'
      ? 'Jalur Jalan OSRM'
      : result?.routeSource === 'osrm-hybrid'
      ? 'OSRM + Penyeberangan'
      : 'Estimasi Jalan Raya';

  const statCards = [
    {
      title: 'Koridor & Pemberhentian',
      value: `${totalStops} Titik`,
      sub: `${startStop?.city || startStop?.name || '-'} → ${
        endStop?.city || endStop?.name || '-'
      }`,
      icon: MapPin,
      accent: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      title: 'Total Penumpang (Simulasi)',
      value: `${totalPassengers.toLocaleString('id-ID')} Org`,
      sub: `Rata-rata ${
        totalStops > 0 ? Math.round(totalPassengers / totalStops) : 0
      } org/titik`,
      icon: Users,
      accent: 'bg-blue-50 text-blue-800 border-blue-200',
    },
    {
      title: 'Total Jarak (Awal → Optimasi)',
      value: `${optimizedDistance.toFixed(1)} km`,
      sub: `Awal ${initialDistance.toFixed(1)} km (hemat ${distanceSavedKm.toFixed(
        1
      )} km / ${distanceSavedPercent.toFixed(1)}%)`,
      icon: Route,
      accent: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    {
      title: 'Estimasi Waktu Perjalanan',
      value: formatDuration(optimizedDurationMin),
      sub: `Awal ${formatDuration(initialDurationMin)} (hemat ${formatDuration(
        timeSavedMin
      )} / ${timeSavedPercent.toFixed(1)}%)`,
      icon: Clock,
      accent: 'bg-sky-100 text-[#0b2545] border-sky-300',
    },
    {
      title: 'Peningkatan Efisiensi SA',
      value: `${overallEfficiencyPercent.toFixed(2)}%`,
      sub: `F(R): ${(result?.initialEval?.objectiveValue ?? 100).toFixed(
        1
      )} → ${(result?.bestEval?.objectiveValue ?? 100).toFixed(1)}`,
      icon: TrendingDown,
      accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Active Route + Simulation Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b2545] text-sky-300">
            <Info className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                {DATA_SIMULATION_NOTICE.badge}
              </span>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-900">
                {sourceBadge}
              </span>
              <span className="text-xs font-bold text-[#0b2545]">
                {routeTitle || 'Koridor AKAP Indonesia'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {DATA_SIMULATION_NOTICE.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('search')}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-600"
        >
          <Search className="h-3.5 w-3.5" />
          Cari / Ganti Rute Kota
        </button>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-sky-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.title}
                  </p>
                  <p className="mt-2 truncate text-xl font-extrabold text-[#0b2545] sm:text-2xl">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 truncate text-xs font-medium text-slate-500">
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts + Snapshot Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Passenger Distribution Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0b2545]">
                Distribusi Penumpang Terminal &amp; Pemberhentian
              </h3>
              <p className="text-xs text-slate-500">
                Data simulasi jumlah penumpang yang dibobotkan sebesar 40% dalam fungsi objektif Simulated Annealing
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#059669]" />
                Asal
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0ea5e9]" />
                Antara
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0b2545]" />
                Tujuan
              </span>
            </div>
          </div>
          <PassengerDistributionChart
            stops={stops}
            startId={startId}
            endId={endId}
            height={280}
          />
        </div>

        {/* Optimization Snapshot Card */}
        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0b2545] via-[#13315c] to-[#1e40af] p-6 text-white shadow-lg">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-sky-400/20 px-3 py-1 text-xs font-semibold text-sky-200">
                Ringkasan Optimasi SA
              </span>
              {result && (
                <span className="inline-flex items-center gap-1 text-xs text-sky-200">
                  <Clock className="h-3.5 w-3.5" />
                  {(result.executionTimeMs ?? 0).toFixed(1)} ms
                </span>
              )}
            </div>

            <h3 className="mt-4 text-lg font-bold text-white">
              Fungsi Objektif Ternormalisasi
            </h3>
            <p className="mt-1 font-mono text-[11px] text-sky-200">
              F(R) = 30% Jarak + 30% Waktu + 40% Penumpang
            </p>

            <div className="mt-4 space-y-2.5 rounded-xl bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Skor Objektif Awal</span>
                <span className="font-bold text-white">
                  {result?.initialEval?.objectiveValue?.toFixed(2) ?? '-'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Skor Objektif Optimasi</span>
                <span className="font-bold text-sky-300">
                  {result?.bestEval?.objectiveValue?.toFixed(2) ?? '-'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Efisiensi Jarak</span>
                <span className="font-bold text-sky-200">
                  -{distanceSavedPercent.toFixed(2)}%
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Efisiensi Waktu</span>
                <span className="font-bold text-sky-200">
                  -{timeSavedPercent.toFixed(2)}%
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/15 pt-2.5 text-xs">
                <span className="text-sky-100/80">Peningkatan Efisiensi Total</span>
                <span className="font-bold text-emerald-300">
                  +{overallEfficiencyPercent.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-[#0b2545] transition hover:bg-sky-50"
            >
              <MapIcon className="h-3.5 w-3.5 text-blue-700" />
              Lihat Peta
            </button>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-3 py-2.5 text-xs font-bold text-[#0b2545] transition hover:bg-sky-300"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Detail SA
            </button>
          </div>
        </div>
      </div>

      {/* Multi-metric Bar Comparison + Route Sequence */}
      {result && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5">
            <div className="mb-3">
              <h3 className="text-base font-bold text-[#0b2545]">
                Grafik Perbandingan Efisiensi
              </h3>
              <p className="text-xs text-slate-500">
                Perbandingan jarak, waktu, beban penumpang, dan objektif (Rute awal = 100%)
              </p>
            </div>
            <DistanceComparisonChart result={result} height={250} />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0b2545]">
                  Perbandingan Rute Awal vs Rute Optimasi
                </h3>
                <p className="text-xs text-slate-500">
                  Kota asal &amp; tujuan tetap terkunci; pemberhentian antara diurutkan ulang
                </p>
              </div>
              <button
                type="button"
                onClick={onRunOptimization}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
              >
                Jalankan Ulang SA →
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Rute Awal
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {initialDistance.toFixed(1)} km
                    </span>
                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {formatDuration(initialDurationMin)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {result.initialRoute.map((stop, idx) => (
                    <React.Fragment key={stop.id}>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                        <span className="font-bold text-slate-400">
                          {idx + 1}.
                        </span>
                        {stop.city || stop.name}
                      </span>
                      {idx < result.initialRoute.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
                    Rute Hasil Optimasi (Simulated Annealing)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-700 px-2.5 py-0.5 text-xs font-bold text-white">
                      {optimizedDistance.toFixed(1)} km
                    </span>
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      {formatDuration(optimizedDurationMin)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {result.bestRoute.map((stop, idx) => (
                    <React.Fragment key={stop.id}>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0b2545]">
                        <span className="font-bold text-sky-600">
                          {idx + 1}.
                        </span>
                        {stop.city || stop.name}
                      </span>
                      {idx < result.bestRoute.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-sky-500" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
