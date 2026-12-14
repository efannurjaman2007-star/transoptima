import { formatDuration } from './osrm.js';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename, rows) {
  const csvContent = rows
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Mengunduh data master terminal & titik pemberhentian dalam format CSV.
 */
export function exportStopsToCsv(stops, startId, endId) {
  const headers = [
    'No',
    'ID Lokasi',
    'Nama Terminal / Pemberhentian',
    'Kota',
    'Provinsi',
    'Status Peran',
    'Jumlah Penumpang (Simulasi)',
    'Latitude',
    'Longitude',
    'Alamat',
  ];

  const rows = stops.map((stop, idx) => {
    let status = 'Pemberhentian Antara';
    if (stop.id === startId) status = 'Terminal Asal';
    else if (stop.id === endId) status = 'Terminal Tujuan';

    return [
      idx + 1,
      stop.id,
      stop.name,
      stop.city || '-',
      stop.province || '-',
      status,
      stop.passengers,
      stop.lat,
      stop.lng,
      stop.address || '',
    ];
  });

  triggerCsvDownload('transoptima_data_pemberhentian.csv', [headers, ...rows]);
}

/**
 * Mengunduh laporan lengkap hasil optimasi rute Simulated Annealing dalam format CSV.
 */
export function exportOptimizationToCsv(result) {
  if (!result) return;

  const initDist = result.initialEval?.totalDistance ?? 0;
  const bestDist = result.bestEval?.totalDistance ?? 0;
  const initDur = result.initialEval?.totalDurationMin ?? 0;
  const bestDur = result.bestEval?.totalDurationMin ?? 0;

  const summaryHeaders = ['Metrik Optimasi', 'Nilai'];
  const summaryRows = [
    ['Catatan Data', 'Data Simulasi (Bukan Jadwal Operasional Resmi)'],
    ['Sumber Jaringan Jalan', result.routeSource || 'osrm/fallback'],
    ['Total Jarak Rute Awal (km)', initDist.toFixed(2)],
    ['Total Jarak Rute Optimasi (km)', bestDist.toFixed(2)],
    ['Penghematan Jarak (km)', (result.distanceSaved ?? 0).toFixed(2)],
    ['Persentase Penghematan Jarak (%)', (result.distanceSavedPercent ?? 0).toFixed(2)],
    ['Estimasi Waktu Awal', formatDuration(initDur)],
    ['Estimasi Waktu Optimasi', formatDuration(bestDur)],
    ['Penghematan Waktu (menit)', (result.timeSavedMin ?? 0).toFixed(1)],
    ['Persentase Penghematan Waktu (%)', (result.timeSavedPercent ?? 0).toFixed(2)],
    ['Efisiensi Distribusi Penumpang (%)', (result.passengerSavedPercent ?? 0).toFixed(2)],
    ['Nilai Fungsi Objektif Awal F(R)', (result.initialEval?.objectiveValue ?? 0).toFixed(2)],
    ['Nilai Fungsi Objektif Optimasi F(R)', (result.bestEval?.objectiveValue ?? 0).toFixed(2)],
    ['Peningkatan Efisiensi Keseluruhan (%)', (result.objectiveSavedPercent ?? 0).toFixed(2)],
    ['Bobot Jarak / Waktu / Penumpang', `${Math.round((result.params?.weightDistance ?? 0.3) * 100)}% / ${Math.round((result.params?.weightTime ?? 0.3) * 100)}% / ${Math.round((result.params?.weightPassenger ?? 0.4) * 100)}%`],
    ['Initial Temperature', result.params?.initialTemperature ?? 100],
    ['Cooling Rate', result.params?.coolingRate ?? 0.995],
    ['Minimum Temperature', result.params?.minTemperature ?? 0.01],
    ['Maximum Iterations', result.params?.maxIterations ?? 3000],
    ['Iterasi Dijalankan', result.iterationsRun ?? 0],
    ['Waktu Proses Algoritma (ms)', (result.executionTimeMs ?? 0).toFixed(2)],
  ];

  const routeHeaders = [
    'Urutan',
    'Rute Awal',
    'Penumpang Awal',
    'Kumulatif Jarak Awal (km)',
    'Kumulatif Waktu Awal (mnt)',
    'Rute Optimasi',
    'Kota / Provinsi',
    'Penumpang Optimasi',
    'Jarak Segmen Optimasi (km)',
    'Kumulatif Jarak Optimasi (km)',
    'Kumulatif Waktu Optimasi (mnt)',
  ];

  const routeRows = result.bestRoute.map((stop, idx) => {
    const initialStop = result.initialRoute[idx];
    return [
      idx + 1,
      initialStop ? initialStop.name : '-',
      initialStop ? initialStop.passengers : 0,
      result.initialEval?.cumulativeDistances?.[idx]?.toFixed(2) ?? '0',
      result.initialEval?.cumulativeDurations?.[idx]?.toFixed(1) ?? '0',
      stop.name,
      [stop.city, stop.province].filter(Boolean).join(', ') || '-',
      stop.passengers,
      result.bestEval?.segmentDistances?.[idx]?.toFixed(2) ?? '0',
      result.bestEval?.cumulativeDistances?.[idx]?.toFixed(2) ?? '0',
      result.bestEval?.cumulativeDurations?.[idx]?.toFixed(1) ?? '0',
    ];
  });

  const combined = [
    summaryHeaders,
    ...summaryRows,
    [],
    routeHeaders,
    ...routeRows,
  ];

  triggerCsvDownload('transoptima_hasil_optimasi_akap.csv', combined);
}
