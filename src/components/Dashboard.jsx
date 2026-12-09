import React from 'react';
import {
  MapPin,
  Users,
  Route,
  Navigation,
  TrendingDown,
  ArrowRight,
  Map as MapIcon,
  BarChart3,
  Clock,
} from 'lucide-react';
import { PassengerDistributionChart } from './ChartsPanel';

export default function Dashboard({
  stops,
  startId,
  endId,
  result,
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

  const startStop = stops.find((s) => s.id === startId) || stops[0];
  const endStop = stops.find((s) => s.id === endId) || stops[stops.length - 1];

  const statCards = [
    {
      title: 'Total Halte',
      value: `${totalStops} Halte`,
      sub: `${startStop?.name?.replace('Terminal ', '') || '-'} → ${
        endStop?.name?.replace('Terminal ', '') || '-'
      }`,
      icon: MapPin,
      accent: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      title: 'Total Jumlah Penumpang',
      value: `${totalPassengers.toLocaleString('id-ID')} Org`,
      sub: `Rata-rata ${
        totalStops > 0 ? Math.round(totalPassengers / totalStops) : 0
      } penumpang/halte`,
      icon: Users,
      accent: 'bg-blue-50 text-blue-800 border-blue-200',
    },
    {
      title: 'Jarak Rute Awal',
      value: `${initialDistance.toFixed(2)} km`,
      sub: `F(R) awal: ${result?.initialEval?.objectiveValue?.toFixed(2) ?? '0.00'}`,
      icon: Route,
      accent: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    {
      title: 'Jarak Rute Optimasi',
      value: `${optimizedDistance.toFixed(2)} km`,
      sub: `F(R) optimasi: ${result?.bestEval?.objectiveValue?.toFixed(2) ?? '0.00'}`,
      icon: Navigation,
      accent: 'bg-sky-100 text-[#0b2545] border-sky-300',
    },
    {
      title: 'Penghematan Jarak',
      value: `${distanceSavedPercent.toFixed(2)}%`,
      sub: `Hemat ${distanceSavedKm.toFixed(2)} km per trayek`,
      icon: TrendingDown,
      accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="space-y-6">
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
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.title}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#0b2545]">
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

      {/* Main Chart + Summary Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Passenger Distribution Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0b2545]">
                Grafik Distribusi Penumpang Halte
              </h3>
              <p className="text-xs text-slate-500">
                Distribusi beban penumpang yang menjadi bobot pada fungsi objektif Simulated Annealing
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0b2545]" />
                Terminal
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0ea5e9]" />
                Halte Antara
              </span>
            </div>
          </div>
          <PassengerDistributionChart
            stops={stops}
            startId={startId}
            endId={endId}
            height={300}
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
                  {result.executionTimeMs.toFixed(1)} ms
                </span>
              )}
            </div>

            <h3 className="mt-4 text-lg font-bold text-white">
              Fungsi Objektif F(R)
            </h3>
            <p className="mt-1 font-mono text-xs text-sky-200">
              F(R) = D(R) + λ × Σ(Pi × Ci(R))
            </p>

            <div className="mt-5 space-y-3 rounded-xl bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Nilai Objektif Awal</span>
                <span className="font-bold text-white">
                  {result?.initialEval?.objectiveValue?.toFixed(2) ?? '-'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Nilai Objektif Optimasi</span>
                <span className="font-bold text-sky-300">
                  {result?.bestEval?.objectiveValue?.toFixed(2) ?? '-'}
                </span>
              </div>
              <div className="border-t border-white/15 pt-2.5 flex items-center justify-between text-xs">
                <span className="text-sky-100/80">Reduksi Fungsi Objektif</span>
                <span className="font-bold text-emerald-300">
                  {result?.objectiveSavedPercent?.toFixed(2) ?? '0.00'}%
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

      {/* Route Sequence Quick Comparison */}
      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0b2545]">
                Perbandingan Urutan Halte Trayek
              </h3>
              <p className="text-xs text-slate-500">
                Terminal awal dan terminal akhir tetap terkunci; halte antara dioptimasi berdasarkan jarak &amp; penumpang
              </p>
            </div>
            <button
              type="button"
              onClick={onRunOptimization}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
            >
              Jalankan Ulang Optimasi →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Rute Sebelum Optimasi
                </span>
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  {result.initialEval.totalDistance.toFixed(2)} km
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {result.initialRoute.map((stop, idx) => (
                  <React.Fragment key={stop.id}>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                      <span className="font-bold text-slate-400">{idx + 1}.</span>
                      {stop.name}
                    </span>
                    {idx < result.initialRoute.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
                  Rute Setelah Optimasi (Simulated Annealing)
                </span>
                <span className="rounded-full bg-blue-700 px-2.5 py-0.5 text-xs font-bold text-white">
                  {result.bestEval.totalDistance.toFixed(2)} km
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {result.bestRoute.map((stop, idx) => (
                  <React.Fragment key={stop.id}>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0b2545]">
                      <span className="font-bold text-sky-600">{idx + 1}.</span>
                      {stop.name}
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
      )}
    </div>
  );
}

