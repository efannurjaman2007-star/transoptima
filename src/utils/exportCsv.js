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
 * Mengunduh data master halte dalam format CSV.
 */
export function exportStopsToCsv(stops, startId, endId) {
  const headers = [
    'No',
    'ID Halte',
    'Nama Halte',
    'Status Terminal',
    'Jumlah Penumpang',
    'Latitude',
    'Longitude',
    'Alamat',
  ];

  const rows = stops.map((stop, idx) => {
    let status = 'Halte Antara';
    if (stop.id === startId) status = 'Terminal Awal';
    else if (stop.id === endId) status = 'Terminal Akhir';

    return [
      idx + 1,
      stop.id,
      stop.name,
      status,
      stop.passengers,
      stop.lat,
      stop.lng,
      stop.address || '',
    ];
  });

  triggerCsvDownload('transoptima_data_halte.csv', [headers, ...rows]);
}

/**
 * Mengunduh laporan lengkap hasil optimasi rute Simulated Annealing dalam format CSV.
 */
export function exportOptimizationToCsv(result) {
  if (!result) return;

  const summaryHeaders = ['Metrik Optimasi', 'Nilai'];
  const summaryRows = [
    ['Total Jarak Rute Awal (km)', result.initialEval.totalDistance.toFixed(4)],
    ['Total Jarak Rute Optimasi (km)', result.bestEval.totalDistance.toFixed(4)],
    ['Penghematan Jarak (km)', result.distanceSaved.toFixed(4)],
    ['Persentase Penghematan Jarak (%)', result.distanceSavedPercent.toFixed(2)],
    ['Nilai Fungsi Objektif Awal F(R)', result.initialEval.objectiveValue.toFixed(4)],
    ['Nilai Fungsi Objektif Optimasi F(R)', result.bestEval.objectiveValue.toFixed(4)],
    ['Parameter Lambda', result.params.lambda],
    ['Initial Temperature', result.params.initialTemperature],
    ['Cooling Rate', result.params.coolingRate],
    ['Minimum Temperature', result.params.minTemperature],
    ['Maximum Iterations', result.params.maxIterations],
    ['Iterasi Dijalankan', result.iterationsRun],
    ['Waktu Proses (ms)', result.executionTimeMs.toFixed(2)],
  ];

  const routeHeaders = [
    'Urutan',
    'Halte Rute Awal',
    'Penumpang (Awal)',
    'Jarak Kumulatif Awal (km)',
    'Halte Rute Optimasi',
    'Penumpang (Optimasi)',
    'Jarak Segmen Optimasi (km)',
    'Jarak Kumulatif Optimasi (km)',
  ];

  const routeRows = result.bestRoute.map((stop, idx) => {
    const initialStop = result.initialRoute[idx];
    return [
      idx + 1,
      initialStop ? initialStop.name : '-',
      initialStop ? initialStop.passengers : 0,
      result.initialEval.cumulativeDistances[idx]?.toFixed(4) ?? '0',
      stop.name,
      stop.passengers,
      result.bestEval.segmentDistances[idx]?.toFixed(4) ?? '0',
      result.bestEval.cumulativeDistances[idx]?.toFixed(4) ?? '0',
    ];
  });

  const combined = [
    summaryHeaders,
    ...summaryRows,
    [],
    routeHeaders,
    ...routeRows,
  ];

  triggerCsvDownload('transoptima_hasil_optimasi.csv', combined);
}

