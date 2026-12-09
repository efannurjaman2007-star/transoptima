import { calculateRouteMetrics } from './distance.js';

/**
 * Menghitung nilai fungsi objektif:
 * F(R) = D(R) + λ × Σ(Pi × Ci(R))
 */
export function evaluateObjective(route, lambda = 0.01) {
  const metrics = calculateRouteMetrics(route);
  const passengerPenalty = lambda * metrics.weightedPassengerDistance;
  const objectiveValue = metrics.totalDistance + passengerPenalty;

  return {
    objectiveValue,
    totalDistance: metrics.totalDistance,
    weightedPassengerDistance: metrics.weightedPassengerDistance,
    passengerPenalty,
    cumulativeDistances: metrics.cumulativeDistances,
    segmentDistances: metrics.segmentDistances,
  };
}

/**
 * Menyusun rute awal dengan memastikan terminal awal berada di indeks pertama
 * dan terminal akhir berada di indeks terakhir, serta seluruh halte tetap dikunjungi.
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
 * Menghasilkan rute tetangga dengan menukar posisi dua halte perantara secara acak
 * (terminal awal dan terminal akhir tidak ditukar).
 */
function generateNeighborRoute(route) {
  if (route.length <= 3) {
    return [...route];
  }

  const neighbor = [...route];
  const minIndex = 1;
  const maxIndex = neighbor.length - 2;

  const idxA = minIndex + Math.floor(Math.random() * (maxIndex - minIndex + 1));
  let idxB = minIndex + Math.floor(Math.random() * (maxIndex - minIndex + 1));

  while (idxB === idxA) {
    idxB = minIndex + Math.floor(Math.random() * (maxIndex - minIndex + 1));
  }

  const temp = neighbor[idxA];
  neighbor[idxA] = neighbor[idxB];
  neighbor[idxB] = temp;

  return neighbor;
}

/**
 * Menjalankan algoritma Simulated Annealing untuk optimasi rute trayek angkutan umum.
 */
export function runSimulatedAnnealing(stops, options = {}) {
  const {
    startId,
    endId,
    initialTemperature = 1000,
    coolingRate = 0.995,
    minTemperature = 0.01,
    maxIterations = 5000,
    lambda = 0.01,
  } = options;

  const startTime = performance.now();

  const initialRoute = buildInitialRoute(stops, startId, endId);
  const initialEval = evaluateObjective(initialRoute, lambda);

  if (initialRoute.length <= 3) {
    const endTime = performance.now();
    return {
      initialRoute,
      bestRoute: [...initialRoute],
      initialEval,
      bestEval: initialEval,
      distanceSaved: 0,
      distanceSavedPercent: 0,
      objectiveSaved: 0,
      objectiveSavedPercent: 0,
      executionTimeMs: Math.max(0.1, endTime - startTime),
      iterationsRun: 0,
      finalTemperature: initialTemperature,
      acceptedWorseCount: 0,
      convergenceHistory: [
        {
          iteration: 0,
          temperature: initialTemperature,
          currentObjective: initialEval.objectiveValue,
          bestObjective: initialEval.objectiveValue,
          bestDistance: initialEval.totalDistance,
        },
      ],
      params: {
        initialTemperature,
        coolingRate,
        minTemperature,
        maxIterations,
        lambda,
      },
    };
  }

  let currentRoute = [...initialRoute];
  let currentEval = initialEval;

  let bestRoute = [...initialRoute];
  let bestEval = initialEval;

  let temperature = Number(initialTemperature);
  const cooling = Number(coolingRate);
  const minTemp = Number(minTemperature);
  const maxIter = Math.max(1, Math.floor(Number(maxIterations)));

  let iterationsRun = 0;
  let acceptedWorseCount = 0;

  const sampleInterval = Math.max(1, Math.floor(maxIter / 150));
  const convergenceHistory = [
    {
      iteration: 0,
      temperature,
      currentObjective: currentEval.objectiveValue,
      bestObjective: bestEval.objectiveValue,
      bestDistance: bestEval.totalDistance,
    },
  ];

  while (temperature > minTemp && iterationsRun < maxIter) {
    iterationsRun += 1;

    const neighborRoute = generateNeighborRoute(currentRoute);
    const neighborEval = evaluateObjective(neighborRoute, lambda);

    const delta = neighborEval.objectiveValue - currentEval.objectiveValue;

    if (delta < 0) {
      currentRoute = neighborRoute;
      currentEval = neighborEval;
    } else {
      const acceptanceProbability = Math.exp(-delta / temperature);
      if (Math.random() < acceptanceProbability) {
        currentRoute = neighborRoute;
        currentEval = neighborEval;
        acceptedWorseCount += 1;
      }
    }

    if (currentEval.objectiveValue < bestEval.objectiveValue) {
      bestRoute = [...currentRoute];
      bestEval = currentEval;
    }

    temperature *= cooling;

    if (iterationsRun % sampleInterval === 0 || temperature <= minTemp || iterationsRun === maxIter) {
      convergenceHistory.push({
        iteration: iterationsRun,
        temperature,
        currentObjective: currentEval.objectiveValue,
        bestObjective: bestEval.objectiveValue,
        bestDistance: bestEval.totalDistance,
      });
    }
  }

  const endTime = performance.now();

  const distanceSaved = Math.max(0, initialEval.totalDistance - bestEval.totalDistance);
  const distanceSavedPercent =
    initialEval.totalDistance > 0
      ? (distanceSaved / initialEval.totalDistance) * 100
      : 0;

  const objectiveSaved = Math.max(0, initialEval.objectiveValue - bestEval.objectiveValue);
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
    objectiveSaved,
    objectiveSavedPercent,
    executionTimeMs: Math.max(0.1, endTime - startTime),
    iterationsRun,
    finalTemperature: temperature,
    acceptedWorseCount,
    convergenceHistory,
    params: {
      initialTemperature,
      coolingRate,
      minTemperature,
      maxIterations,
      lambda,
    },
  };
}
