import React, { useEffect, useRef } from 'react';
import {
  Chart,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { formatDuration } from '../utils/osrm';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

export function PassengerDistributionChart({
  stops,
  startId,
  endId,
  height = 290,
}) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = stops.map((s) => {
      const base = s.city || s.name.replace('Halte ', '').replace('Terminal ', 'Term. ');
      return base.length > 16 ? `${base.slice(0, 15)}…` : base;
    });
    const data = stops.map((s) => Number(s.passengers) || 0);
    const backgroundColors = stops.map((s) => {
      if (s.id === startId) return '#059669';
      if (s.id === endId) return '#0b2545';
      return '#0ea5e9';
    });

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Jumlah Penumpang (Simulasi)',
            data,
            backgroundColor: backgroundColors,
            borderRadius: 8,
            borderSkipped: false,
            maxBarThickness: 44,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: '#0b2545',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex ?? 0;
                const stop = stops[idx];
                return stop
                  ? `${stop.name}${stop.city ? ` (${stop.city})` : ''}`
                  : '';
              },
              label: (ctx) => `Penumpang (Simulasi): ${ctx.parsed.y} orang`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#475569',
              font: { size: 11, weight: '500' },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#e2e8f0' },
            ticks: {
              color: '#64748b',
              font: { size: 11 },
            },
            title: {
              display: true,
              text: 'Penumpang (orang)',
              color: '#475569',
              font: { size: 11, weight: '600' },
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
      }
    };
  }, [stops, startId, endId]);

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function DistanceComparisonChart({ result, height = 290 }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !result) return undefined;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const initDist = result.initialEval?.totalDistance || 0;
    const bestDist = result.bestEval?.totalDistance || 0;
    const initTime = result.initialEval?.totalDurationMin || 0;
    const bestTime = result.bestEval?.totalDurationMin || 0;
    const initPass = result.initialEval?.weightedPassengerDistance || 0;
    const bestPass = result.bestEval?.weightedPassengerDistance || 0;
    const initObj = result.initialEval?.objectiveValue || 100;
    const bestObj = result.bestEval?.objectiveValue || 100;

    const pct = (val, base) =>
      base > 0 ? Number(((val / base) * 100).toFixed(1)) : 100;

    const rawBefore = [
      `${initDist.toFixed(1)} km`,
      formatDuration(initTime),
      `${Math.round(initPass).toLocaleString('id-ID')} pnp·km`,
      `${initObj.toFixed(2)} indeks`,
    ];
    const rawAfter = [
      `${bestDist.toFixed(1)} km`,
      formatDuration(bestTime),
      `${Math.round(bestPass).toLocaleString('id-ID')} pnp·km`,
      `${bestObj.toFixed(2)} indeks`,
    ];

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: [
          'Jarak (30%)',
          'Waktu (30%)',
          'Beban Penumpang (40%)',
          'Objektif F(R)',
        ],
        datasets: [
          {
            label: 'Rute Awal (Acuan 100%)',
            data: [100, 100, 100, 100],
            backgroundColor: '#94a3b8',
            borderRadius: 8,
            maxBarThickness: 42,
          },
          {
            label: 'Setelah Optimasi (SA)',
            data: [
              pct(bestDist, initDist),
              pct(bestTime, initTime),
              pct(bestPass, initPass),
              pct(bestObj, initObj),
            ],
            backgroundColor: '#0284c7',
            borderRadius: 8,
            maxBarThickness: 42,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              color: '#334155',
              font: { size: 12, weight: '600' },
            },
          },
          tooltip: {
            backgroundColor: '#0b2545',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => {
                const idx = ctx.dataIndex;
                const isBefore = ctx.datasetIndex === 0;
                const detail = isBefore ? rawBefore[idx] : rawAfter[idx];
                return `${ctx.dataset.label}: ${ctx.parsed.y}% (${detail})`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#334155',
              font: { size: 11, weight: '600' },
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax: 110,
            grid: { color: '#e2e8f0' },
            ticks: {
              color: '#64748b',
              font: { size: 11 },
              callback: (v) => `${v}%`,
            },
            title: {
              display: true,
              text: 'Skor Ternormalisasi (% thd Rute Awal)',
              color: '#475569',
              font: { size: 11, weight: '600' },
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
      }
    };
  }, [result]);

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function ConvergenceChart({ history, height = 310 }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !Array.isArray(history) || history.length === 0) return undefined;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = history.map((h) => h.iteration);
    const bestSeries = history.map((h) => Number(h.bestObjective.toFixed(2)));
    const currentSeries = history.map((h) => Number(h.currentObjective.toFixed(2)));

    chartRef.current = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Best Objective F(R)',
            data: bestSeries,
            borderColor: '#0b2545',
            backgroundColor: 'rgba(14, 165, 233, 0.14)',
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.25,
            fill: true,
          },
          {
            label: 'Current Objective (Eksplorasi Boltzmann)',
            data: currentSeries,
            borderColor: '#38bdf8',
            borderWidth: 1.5,
            borderDash: [4, 3],
            pointRadius: 0,
            tension: 0.2,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              color: '#334155',
              font: { size: 12, weight: '600' },
            },
          },
          tooltip: {
            backgroundColor: '#0b2545',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              title: (items) => `Iterasi ke-${items[0]?.label ?? 0}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              maxTicksLimit: 10,
              color: '#64748b',
              font: { size: 11 },
            },
            title: {
              display: true,
              text: 'Iterasi Simulated Annealing',
              color: '#475569',
              font: { size: 11, weight: '600' },
            },
          },
          y: {
            grid: { color: '#e2e8f0' },
            ticks: { color: '#64748b', font: { size: 11 } },
            title: {
              display: true,
              text: 'Nilai Fungsi Objektif F(R) (Indeks)',
              color: '#475569',
              font: { size: 11, weight: '600' },
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
      }
    };
  }, [history]);

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export default function ChartsPanel({ stops, startId, endId, result }) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Distribusi Jumlah Penumpang per Titik
            </h3>
            <p className="text-xs text-slate-500">
              Hijau = Terminal Asal • Biru Tua = Terminal Tujuan • Biru Langit = Antara (Simulasi)
            </p>
          </div>
        </div>
        <PassengerDistributionChart
          stops={stops}
          startId={startId}
          endId={endId}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Perbandingan Jarak, Waktu &amp; Objektif (Ternormalisasi)
            </h3>
            <p className="text-xs text-slate-500">
              Nilai di bawah 100% menunjukkan peningkatan efisiensi setelah optimasi SA
            </p>
          </div>
        </div>
        <DistanceComparisonChart result={result} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Grafik Konvergensi Simulated Annealing
            </h3>
            <p className="text-xs text-slate-500">
              Perkembangan nilai fungsi objektif gabungan F(R) terbaik dan eksplorasi Boltzmann berdasarkan iterasi
            </p>
          </div>
          {result && (
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-blue-800">
              {result.iterationsRun} iterasi • Suhu akhir{' '}
              {(result.finalTemperature ?? 0).toFixed(4)}
            </span>
          )}
        </div>
        <ConvergenceChart history={result?.convergenceHistory || []} />
      </div>
    </div>
  );
}
