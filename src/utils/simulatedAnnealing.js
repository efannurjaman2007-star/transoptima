import { calculateRouteMetrics } from './distance.js';

function normalizeWeights(params = {}) {
  const rawD = Math.max(0, Number(params.weightDistance ?? 0.3));
  const rawT = Math.max(0, Number(params.weightTime ?? 0.3));
  const rawP = Math.max(0, Number(params.weightPassenger ?? 0.4));
  const total = rawD + rawT + rawP;

  if (total <= 0) {
    return { weightDistance: 0.3, weightTime: 0.3, weightPassenger: 0.4 };
  }

  return {
    weightDistance: rawD / total,
    weightTime: rawT / total,
    weightPassenger: rawP / total,
  };
}

/**
 * Mengevaluasi fungsi objektif gabungan yang dinormalisasi terhadap baseline rute awal:
 *   F(R) = 100 × [ wD × (D(R)/D0) + wT × (T(R)/T0) + wP × (P(R)/P0) ]
 * dengan bobot awal:
 *   - Jarak: 30% (0.30)
 *   - Waktu perjalanan: 30% (0.30)
 *   - Distribusi beban penumpang: 40% (0.40)
 *
 * Skala 0-100+ menjaga perbandingan adil lintas satuan (km, menit, pnp·km)
 * di mana rute awal memiliki nilai acuan F(R0) = 100.00.
 */
export function evaluateObjective(route, options = {}) {
  // Dukungan kompatibilitas jika parameter kedua berupa angka lambda (versi lama)
  const opts = typeof options === 'number' ? { lambda: options } : options;
  const metrics = calculateRouteMetrics(route, opts);
  const weights = normalizeWeights(opts);

  const baseline = opts.baseline || {
    totalDistance: Math.max(metrics.totalDistance, 1e-6),
    totalDurationMin: Math.max(metrics.totalDurationMin, 1e-6),
    weightedPassengerDistance: Math.max(metrics.weightedPassengerDistance, 1e-6),
  };

  const normDistance =
    baseline.totalDistance > 0
      ? metrics.totalDistance / baseline.totalDistance
      : 1;
  const normTime =
    baseline.totalDurationMin > 0
      ? metrics.totalDurationMin / baseline.totalDurationMin
      : 1;
  const normPassenger =
    baseline.weightedPassengerDistance > 0
      ? metrics.weightedPassengerDistance / baseline.weightedPassengerDistance
      : 1;

  const combinedNormalized =
    weights.weightDistance * normDistance +
    weights.weightTime * normTime +
    weights.weightPassenger * normPassenger;

  const objectiveValue = combinedNormalized * 100;

  return {
    objectiveValue,
    combinedNormalized,
    normDistance,
    normTime,
    normPassenger,
    weights,
    totalDistance: metrics.totalDistance,
    totalDurationMin: metrics.totalDurationMin,
    weightedPassengerDistance: metrics.weightedPassengerDistance,
    weightedPassengerTime: metrics.weightedPassengerTime,
    totalPassengers: metrics.totalPassengers,
    cumulativeDistances: metrics.cumulativeDistances,
    cumulativeDurations: metrics.cumulativeDurations,
    segmentDistances: metrics.segmentDistances,
    segmentDurations: metrics.segmentDurations,
  };
}

/**
 * Menyusun rute awal dengan mengunci terminal asal di indeks 0
 * dan terminal tujuan di indeks terakhir.
 */
export function buildInitialRoute(stops, startId, endId) {
  if (!Array.isArray(stops) || stops.length === 0) return [];

  const startStop = stops.find((s) => s.id === startId) || stops[0];
  const remainingAfterStart = stops.filter((s) => s.id !== startStop.id);

  let endStop = remainingAfterStart.find((s) => s.id === endId);
  if (!endStop && remainingAfterStart.length > 0) {
    endStop = remainingAfterStart[remainingAfterStart.length - 1];
  }

  if (!endStop) {
    return [startStop];
  }

  const middleStops = remainingAfterStart.filter((s) => s.id !== endStop.id);
  return [startStop, ...middleStops, endStop];
}

/**
 * Membentuk solusi tetangga pada titik pemberhentian antara (indeks 1 .. n-2),
 * sehingga kota/terminal asal dan tujuan tidak pernah berubah.
 * Menggabungkan operator Swap (pertukaran 2 titik) dan 2-Opt (pembalikan sub-segmen).
 */
function generateNeighborRoute(route) {
  if (route.length <= 3) {
    return { neighbor: [...route], moveType: 'none' };
  }

  const neighbor = [...route];
  const minIndex = 1;
  const maxIndex = neighbor.length - 2;

  let idxA = minIndex + Math.floor(Math.random() * (maxIndex - minIndex + 1));
  let idxB = minIndex + Math.floor(Math.random() * (maxIndex - minIndex + 1));

  while (idxB === idxA) {
    idxB = minIndex + Math.floor(Math.random() * (maxIndex - minIndex + 1));
  }

  const low = Math.min(idxA, idxB);
  const high = Math.max(idxA, idxB);

  // Gunakan 2-opt reversal 50% waktu jika rentang >= 2, selainnya swap
  if (high - low >= 2 && Math.random() < 0.5) {
    let left = low;
    let right = high;
    while (left < right) {
      const temp = neighbor[left];
      neighbor[left] = neighbor[right];
      neighbor[right] = temp;
      left += 1;
      right -= 1;
    }
    return { neighbor, moveType: `2-Opt (${low + 1}–${high + 1})` };
  }

  const temp = neighbor[idxA];
  neighbor[idxA] = neighbor[idxB];
  neighbor[idxB] = temp;
  return { neighbor, moveType: `Swap (#${idxA + 1} ↔ #${idxB + 1})` };
}

/**
 * Menjalankan algoritma Simulated Annealing untuk optimasi urutan titik pemberhentian
 * bus antarkota/antarprovinsi (AKAP) dengan asal & tujuan terkunci.
 */
export function runSimulatedAnnealing(stops, options = {}) {
  const {
    startId,
    endId,
    initialTemperature = 100,
    coolingRate = 0.995,
    minTemperature = 0.01,
    maxIterations = 3000,
    weightDistance = 0.3,
    weightTime = 0.3,
    weightPassenger = 0.4,
    dwellTimePerStopMin = 12,
    avgBusSpeedKmh = 58,
    roadFactor = 1.25,
    lambda = 0.01,
    distanceMatrix = null,
    durationMatrix = null,
    stopIndexMap = null,
    routeSource = 'fallback',
  } = options;

  const startTime = performance.now();
  const normalizedWeights = normalizeWeights({
    weightDistance,
    weightTime,
    weightPassenger,
  });

  const metricOpts = {
    distanceMatrix,
    durationMatrix,
    stopIndexMap,
    dwellTimePerStopMin,
    avgBusSpeedKmh,
    roadFactor,
    ...normalizedWeights,
  };

  const initialRoute = buildInitialRoute(stops, startId, endId);
  const rawInitialMetrics = calculateRouteMetrics(initialRoute, metricOpts);
  const baseline = {
    totalDistance: Math.max(rawInitialMetrics.totalDistance, 1e-6),
    totalDurationMin: Math.max(rawInitialMetrics.totalDurationMin, 1e-6),
    weightedPassengerDistance: Math.max(
      rawInitialMetrics.weightedPassengerDistance,
      1e-6
    ),
  };

  const evalOpts = { ...metricOpts, baseline };
  const initialEval = evaluateObjective(initialRoute, evalOpts);

  if (initialRoute.length <= 3) {
    const endTime = performance.now();
    return {
      initialRoute,
      bestRoute: [...initialRoute],
      initialEval,
      bestEval: initialEval,
      distanceSaved: 0,
      distanceSavedPercent: 0,
      timeSavedMin: 0,
      timeSavedPercent: 0,
      passengerSavedPercent: 0,
      objectiveSaved: 0,
      objectiveSavedPercent: 0,
      executionTimeMs: Math.max(0.1, endTime - startTime),
      iterationsRun: 0,
      finalTemperature: initialTemperature,
      acceptedWorseCount: 0,
      improvedCount: 0,
      routeSource,
      processLog: [
        {
          iteration: 0,
          temperature: Number(initialTemperature),
          event: 'Inisialisasi',
          moveType: 'Tidak ada titik antara yang dapat diurutkan ulang',
          objective: initialEval.objectiveValue,
          bestObjective: initialEval.objectiveValue,
          distanceKm: initialEval.totalDistance,
          durationMin: initialEval.totalDurationMin,
        },
      ],
      convergenceHistory: [
        {
          iteration: 0,
          temperature: Number(initialTemperature),
          currentObjective: initialEval.objectiveValue,
          bestObjective: initialEval.objectiveValue,
          bestDistance: initialEval.totalDistance,
          bestDurationMin: initialEval.totalDurationMin,
        },
      ],
      params: {
        initialTemperature,
        coolingRate,
        minTemperature,
        maxIterations,
        ...normalizedWeights,
        dwellTimePerStopMin,
        avgBusSpeedKmh,
        roadFactor,
        lambda,
      },
    };
  }

  let currentRoute = [...initialRoute];
  let currentEval = initialEval;

  let bestRoute = [...initialRoute];
  let bestEval = initialEval;

  let temperature = Math.max(0.01, Number(initialTemperature) || 100);
  const cooling = Math.min(0.9999, Math.max(0.5, Number(coolingRate) || 0.995));
  const minTemp = Math.max(0.0001, Number(minTemperature) || 0.01);
  const maxIter = Math.max(1, Math.floor(Number(maxIterations) || 3000));

  let iterationsRun = 0;
  let acceptedWorseCount = 0;
  let improvedCount = 0;

  const sampleInterval = Math.max(1, Math.floor(maxIter / 150));
  const convergenceHistory = [
    {
      iteration: 0,
      temperature,
      currentObjective: currentEval.objectiveValue,
      bestObjective: bestEval.objectiveValue,
      bestDistance: bestEval.totalDistance,
      bestDurationMin: bestEval.totalDurationMin,
    },
  ];

  const processLog = [
    {
      iteration: 0,
      temperature,
      event: 'Solusi Awal',
      moveType: `${initialRoute[0]?.city || initialRoute[0]?.name} → ${
        initialRoute[initialRoute.length - 1]?.city ||
        initialRoute[initialRoute.length - 1]?.name
      }`,
      objective: initialEval.objectiveValue,
      bestObjective: initialEval.objectiveValue,
      distanceKm: initialEval.totalDistance,
      durationMin: initialEval.totalDurationMin,
    },
  ];

  while (temperature > minTemp && iterationsRun < maxIter) {
    iterationsRun += 1;

    const { neighbor, moveType } = generateNeighborRoute(currentRoute);
    const neighborEval = evaluateObjective(neighbor, evalOpts);
    const delta = neighborEval.objectiveValue - currentEval.objectiveValue;

    if (delta < 0) {
      currentRoute = neighbor;
      currentEval = neighborEval;
    } else {
      const acceptanceProbability = Math.exp(-delta / temperature);
      if (Math.random() < acceptanceProbability) {
        currentRoute = neighbor;
        currentEval = neighborEval;
        acceptedWorseCount += 1;
      }
    }

    if (currentEval.objectiveValue < bestEval.objectiveValue - 1e-6) {
      bestRoute = [...currentRoute];
      bestEval = currentEval;
      improvedCount += 1;

      if (processLog.length < 30) {
        processLog.push({
          iteration: iterationsRun,
          temperature,
          event: 'Solusi Terbaik Baru',
          moveType,
          objective: currentEval.objectiveValue,
          bestObjective: bestEval.objectiveValue,
          distanceKm: bestEval.totalDistance,
          durationMin: bestEval.totalDurationMin,
        });
      }
    }

    temperature *= cooling;

    if (
      iterationsRun % sampleInterval === 0 ||
      temperature <= minTemp ||
      iterationsRun === maxIter
    ) {
      convergenceHistory.push({
        iteration: iterationsRun,
        temperature,
        currentObjective: currentEval.objectiveValue,
        bestObjective: bestEval.objectiveValue,
        bestDistance: bestEval.totalDistance,
        bestDurationMin: bestEval.totalDurationMin,
      });
    }
  }

  processLog.push({
    iteration: iterationsRun,
    temperature,
    event: 'Konvergen / Selesai',
    moveType:
      temperature <= minTemp ? 'Mencapai suhu minimum' : 'Mencapai batas iterasi',
    objective: currentEval.objectiveValue,
    bestObjective: bestEval.objectiveValue,
    distanceKm: bestEval.totalDistance,
    durationMin: bestEval.totalDurationMin,
  });

  const endTime = performance.now();

  const distanceSaved = Math.max(
    0,
    initialEval.totalDistance - bestEval.totalDistance
  );
  const distanceSavedPercent =
    initialEval.totalDistance > 0
      ? (distanceSaved / initialEval.totalDistance) * 100
      : 0;

  const timeSavedMin = Math.max(
    0,
    initialEval.totalDurationMin - bestEval.totalDurationMin
  );
  const timeSavedPercent =
    initialEval.totalDurationMin > 0
      ? (timeSavedMin / initialEval.totalDurationMin) * 100
      : 0;

  const passengerSaved = Math.max(
    0,
    initialEval.weightedPassengerDistance - bestEval.weightedPassengerDistance
  );
  const passengerSavedPercent =
    initialEval.weightedPassengerDistance > 0
      ? (passengerSaved / initialEval.weightedPassengerDistance) * 100
      : 0;

  const objectiveSaved = Math.max(
    0,
    initialEval.objectiveValue - bestEval.objectiveValue
  );
  const objectiveSavedPercent =
    initialEval.objectiveValue > 0
      ? (objectiveSaved / initialEval.objectiveValue) * 100
      : 0;

  return {
    initialRoute,
    bestRoute,
    initialEval,
    bestEval,
    distanceSaved,
    distanceSavedPercent,
    timeSavedMin,
    timeSavedPercent,
    passengerSavedPercent,
    objectiveSaved,
    objectiveSavedPercent,
    executionTimeMs: Math.max(0.1, endTime - startTime),
    iterationsRun,
    finalTemperature: temperature,
    acceptedWorseCount,
    improvedCount,
    routeSource,
    processLog,
    convergenceHistory,
    params: {
      initialTemperature,
      coolingRate,
      minTemperature,
      maxIterations,
      ...normalizedWeights,
      dwellTimePerStopMin,
      avgBusSpeedKmh,
      roadFactor,
      lambda,
    },
  };
}
