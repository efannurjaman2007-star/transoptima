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

export function PassengerDistributionChart({ stops, startId, endId, height = 290 }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = stops.map((s) =>
      s.name.replace('Halte ', '').replace('Terminal ', 'Term. ')
    );
    const data = stops.map((s) => Number(s.passengers) || 0);
    const backgroundColors = stops.map((s) => {
      if (s.id === startId || s.id === endId) return '#0b2545';
      return '#0ea5e9';
    });

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Jumlah Penumpang',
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
                return stops[idx]?.name || '';
              },
              label: (ctx) => `Penumpang: ${ctx.parsed.y} orang`,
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

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Total Jarak Rute (km)', 'Nilai Fungsi Objektif F(R)'],
        datasets: [
          {
            label: 'Sebelum Optimasi',
            data: [
              Number(result.initialEval.totalDistance.toFixed(3)),
              Number(result.initialEval.objectiveValue.toFixed(3)),
            ],
            backgroundColor: '#94a3b8',
            borderRadius: 8,
            maxBarThickness: 48,
          },
          {
            label: 'Setelah Optimasi (SA)',
            data: [
              Number(result.bestEval.totalDistance.toFixed(3)),
              Number(result.bestEval.objectiveValue.toFixed(3)),
            ],
            backgroundColor: '#0284c7',
            borderRadius: 8,
            maxBarThickness: 48,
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
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#334155',
              font: { size: 12, weight: '600' },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#e2e8f0' },
            ticks: { color: '#64748b', font: { size: 11 } },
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
    const bestSeries = history.map((h) => Number(h.bestObjective.toFixed(3)));
    const currentSeries = history.map((h) => Number(h.currentObjective.toFixed(3)));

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
            label: 'Current Objective (Eksplorasi)',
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
              text: 'Nilai Fungsi Objektif F(R)',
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
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Distribusi Jumlah Penumpang per Halte
            </h3>
            <p className="text-xs text-slate-500">
              Warna biru tua menunjukkan terminal awal &amp; terminal akhir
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
              Perbandingan Jarak &amp; Nilai Objektif
            </h3>
            <p className="text-xs text-slate-500">
              Sebelum optimasi vs setelah Simulated Annealing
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
              Perkembangan nilai fungsi objektif F(R) terbaik dan eksplorasi Boltzmann berdasarkan iterasi
            </p>
          </div>
          {result && (
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-blue-800">
              {result.iterationsRun} iterasi • Suhu akhir {result.finalTemperature.toFixed(4)}
            </span>
          )}
        </div>
        <ConvergenceChart history={result?.convergenceHistory || []} />
      </div>
    </div>
  );
}

