import React from 'react';
import {
  Play,
  RotateCcw,
  Download,
  FileSpreadsheet,
  Clock,
  Cpu,
  ArrowRight,
  Sliders,
  Activity,
} from 'lucide-react';
import ChartsPanel from './ChartsPanel';
import { formatDuration } from '../utils/osrm';

export default function OptimizationResults({
  stops,
  startId,
  endId,
  saParams,
  onChangeParams,
  onResetParams,
  onRunOptimization,
  isOptimizing,
  result,
  onExportStops,
  onExportResults,
}) {
  const handleNumericParam = (key, value) => {
    const num = Number(value);
    onChangeParams({
      ...saParams,
      [key]: Number.isNaN(num) ? 0 : num,
    });
  };

  const wD = Number(saParams.weightDistance ?? 0.3);
  const wT = Number(saParams.weightTime ?? 0.3);
  const wP = Number(saParams.weightPassenger ?? 0.4);
  const wSum = wD + wT + wP || 1;

  return (
    <div className="space-y-6">
      {/* Simulated Annealing Configuration Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-blue-900">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0b2545]">
                Parameter &amp; Bobot Algoritma Simulated Annealing
              </h3>
              <p className="text-xs text-slate-500">
                Fungsi Objektif Ternormalisasi:{' '}
                <code className="font-mono font-semibold text-blue-900">
                  F(R) = {Math.round((wD / wSum) * 100)}% Jarak +{' '}
                  {Math.round((wT / wSum) * 100)}% Waktu +{' '}
                  {Math.round((wP / wSum) * 100)}% Distribusi Penumpang
                </code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetParams}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Parameter Default
            </button>
            <button
              type="button"
              onClick={onRunOptimization}
              disabled={isOptimizing || stops.length < 2}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2545] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-900 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current text-sky-300" />
              {isOptimizing ? 'Menjalankan...' : 'Jalankan Simulated Annealing'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Initial Temperature (T₀)
            </label>
            <input
              type="number"
              min="1"
              step="10"
              value={saParams.initialTemperature}
              onChange={(e) =>
                handleNumericParam('initialTemperature', e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Cooling Rate (α)
            </label>
            <input
              type="number"
              min="0.5"
              max="0.9999"
              step="0.001"
              value={saParams.coolingRate}
              onChange={(e) => handleNumericParam('coolingRate', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Minimum Temperature
            </label>
            <input
              type="number"
              min="0.0001"
              step="0.005"
              value={saParams.minTemperature}
              onChange={(e) =>
                handleNumericParam('minTemperature', e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Maximum Iterations
            </label>
            <input
              type="number"
              min="100"
              max="50000"
              step="100"
              value={saParams.maxIterations}
              onChange={(e) =>
                handleNumericParam('maxIterations', e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Bobot Jarak (Default 0.30)
            </label>
            <input
              type="number"
              min="0"
              max="1"
              step="0.05"
              value={saParams.weightDistance ?? 0.3}
              onChange={(e) =>
                handleNumericParam('weightDistance', e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-blue-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Bobot Waktu (Default 0.30)
            </label>
            <input
              type="number"
              min="0"
              max="1"
              step="0.05"
              value={saParams.weightTime ?? 0.3}
              onChange={(e) => handleNumericParam('weightTime', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-blue-800 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Bobot Penumpang (Default 0.40)
            </label>
            <input
              type="number"
              min="0"
              max="1"
              step="0.05"
              value={saParams.weightPassenger ?? 0.4}
              onChange={(e) =>
                handleNumericParam('weightPassenger', e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-emerald-700 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Waktu Henti / Titik (menit)
            </label>
            <input
              type="number"
              min="0"
              max="120"
              step="1"
              value={saParams.dwellTimePerStopMin ?? 12}
              onChange={(e) =>
                handleNumericParam('dwellTimePerStopMin', e.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Optimization KPI Summary */}
      {result && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Total Jarak (Awal → Optimasi)
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0b2545]">
                {(result.bestEval?.totalDistance ?? 0).toFixed(1)} km
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Awal {(result.initialEval?.totalDistance ?? 0).toFixed(1)} km •
                Hemat{' '}
                <strong className="text-emerald-700">
                  {(result.distanceSavedPercent ?? 0).toFixed(2)}%
                </strong>
              </p>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-900">
                Estimasi Waktu (Awal → Optimasi)
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0b2545]">
                {formatDuration(result.bestEval?.totalDurationMin ?? 0)}
              </p>
              <p className="mt-1 text-xs font-semibold text-blue-800">
                Awal {formatDuration(result.initialEval?.totalDurationMin ?? 0)} •
                Hemat {(result.timeSavedPercent ?? 0).toFixed(2)}%
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Peningkatan Efisiensi Total
              </p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">
                +{(result.objectiveSavedPercent ?? 0).toFixed(2)}%
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-700">
                Efisiensi penumpang {(result.passengerSavedPercent ?? 0).toFixed(2)}% • F(R) {(result.bestEval?.objectiveValue ?? 100).toFixed(2)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Proses Algoritma SA
                </p>
                <Clock className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0b2545]">
                {(result.executionTimeMs ?? 0).toFixed(2)} ms
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <Cpu className="h-3.5 w-3.5 text-slate-400" />
                {result.iterationsRun} iterasi • {result.improvedCount ?? 0} perbaikan •{' '}
                {result.acceptedWorseCount} Boltzmann
              </p>
            </div>
          </div>

          {/* Route Sequence Comparison & Detail Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0b2545]">
                  Perbandingan Urutan Pemberhentian Sebelum &amp; Sesudah Optimasi
                </h3>
                <p className="text-xs text-slate-500">
                  Rincian jarak antar titik, waktu tempuh kumulatif, dan beban penumpang (simulasi)
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onExportStops}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-sky-600" />
                  Export Titik (CSV)
                </button>
                <button
                  type="button"
                  onClick={onExportResults}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Export Hasil Optimasi (CSV)
                </button>
              </div>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Urutan Rute Awal ({(result.initialEval?.totalDistance ?? 0).toFixed(1)} km •{' '}
                  {formatDuration(result.initialEval?.totalDurationMin ?? 0)})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {result.initialRoute.map((s, idx) => (
                    <React.Fragment key={s.id}>
                      <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                        {idx + 1}. {s.city || s.name}
                      </span>
                      {idx < result.initialRoute.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-900">
                  Urutan Rute Optimasi ({(result.bestEval?.totalDistance ?? 0).toFixed(1)} km •{' '}
                  {formatDuration(result.bestEval?.totalDurationMin ?? 0)})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {result.bestRoute.map((s, idx) => (
                    <React.Fragment key={s.id}>
                      <span className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-bold text-[#0b2545]">
                        {idx + 1}. {s.city || s.name}
                      </span>
                      {idx < result.bestRoute.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-sky-600" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Urutan</th>
                    <th className="px-4 py-3">Rute Awal</th>
                    <th className="px-4 py-3">Kumulatif Awal</th>
                    <th className="px-4 py-3">Rute Optimasi</th>
                    <th className="px-4 py-3">Penumpang (Pi)</th>
                    <th className="px-4 py-3">Segmen Optimasi</th>
                    <th className="px-4 py-3">Kumulatif Jarak</th>
                    <th className="px-4 py-3">Est. Waktu Tiba</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.bestRoute.map((stop, idx) => {
                    const initStop = result.initialRoute[idx];
                    const initCum =
                      result.initialEval?.cumulativeDistances?.[idx] ?? 0;
                    const bestSeg =
                      result.bestEval?.segmentDistances?.[idx] ?? 0;
                    const bestCum =
                      result.bestEval?.cumulativeDistances?.[idx] ?? 0;
                    const bestDur =
                      result.bestEval?.cumulativeDurations?.[idx] ?? 0;

                    return (
                      <tr key={stop.id} className="hover:bg-sky-50/40">
                        <td className="px-4 py-3 font-bold text-[#0b2545]">
                          #{idx + 1}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {initStop?.city ? `${initStop.city} — ` : ''}
                          {initStop?.name || '-'}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500">
                          {initCum.toFixed(1)} km
                        </td>
                        <td className="px-4 py-3 font-bold text-[#0b2545]">
                          {stop.city ? `${stop.city} — ` : ''}
                          {stop.name}
                        </td>
                        <td className="px-4 py-3 font-semibold text-blue-800">
                          {stop.passengers} org
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600">
                          {bestSeg.toFixed(1)} km
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-sky-700">
                          {bestCum.toFixed(1)} km
                        </td>
                        <td className="px-4 py-3 font-semibold text-emerald-700">
                          {formatDuration(bestDur)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* All Charts */}
          <ChartsPanel
            stops={stops}
            startId={startId}
            endId={endId}
            result={result}
          />

          {/* SA Iteration Process Trace */}
          {Array.isArray(result.processLog) && result.processLog.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-sky-600" />
                <div>
                  <h3 className="text-base font-bold text-[#0b2545]">
                    Jejak Proses Iterasi Simulated Annealing
                  </h3>
                  <p className="text-xs text-slate-500">
                    Catatan solusi awal, pembentukan tetangga (Swap &amp; 2-Opt), pembaruan solusi terbaik, dan kondisi penghentian
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5">Iterasi</th>
                      <th className="px-4 py-2.5">Tahap / Kejadian</th>
                      <th className="px-4 py-2.5">Operator Tetangga</th>
                      <th className="px-4 py-2.5">Suhu (T)</th>
                      <th className="px-4 py-2.5">Best F(R)</th>
                      <th className="px-4 py-2.5">Jarak</th>
                      <th className="px-4 py-2.5">Est. Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.processLog.map((entry, idx) => (
                      <tr key={`${entry.iteration}-${idx}`} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono font-bold text-[#0b2545]">
                          #{entry.iteration}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-blue-800">
                          {entry.event}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {entry.moveType}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">
                          {Number(entry.temperature).toFixed(3)}
                        </td>
                        <td className="px-4 py-2.5 font-mono font-bold text-emerald-700">
                          {Number(entry.bestObjective).toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-700">
                          {Number(entry.distanceKm).toFixed(1)} km
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {formatDuration(entry.durationMin)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
