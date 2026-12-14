const EARTH_RADIUS_KM = 6371;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Menghitung jarak Haversine (km) antara dua titik koordinat geografis.
 */
export function haversineDistance(stopA, stopB) {
  const lat1 = Number(stopA.lat);
  const lng1 = Number(stopA.lng);
  const lat2 = Number(stopB.lat);
  const lng2 = Number(stopB.lng);

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Mengestimasi jarak dan waktu tempuh segmen jalan raya jika matriks OSRM
 * belum tersedia atau terhalang penyeberangan laut antar-pulau.
 */
export function estimateRoadSegment(stopA, stopB, options = {}) {
  const { roadFactor = 1.25, avgBusSpeedKmh = 58 } = options;
  const straightKm = haversineDistance(stopA, stopB);
  const distanceKm = straightKm * roadFactor;
  const crossIsland =
    stopA.island && stopB.island && stopA.island !== stopB.island;
  const ferryPenaltyMin = crossIsland ? 90 : 0;
  const durationMin = (distanceKm / Math.max(15, avgBusSpeedKmh)) * 60 + ferryPenaltyMin;

  return {
    distanceKm,
    durationMin,
  };
}

/**
 * Menghitung metrik lengkap suatu rute:
 * - totalDistance (km)
 * - totalDurationMin (menit, termasuk dwell time di pemberhentian antara)
 * - cumulativeDistances Ci(R) (km)
 * - cumulativeDurations Ti(R) (menit)
 * - segmentDistances & segmentDurations
 * - weightedPassengerDistance: Σ(Pi × Ci(R))
 * - weightedPassengerTime: Σ(Pi × Ti(R))
 */
export function calculateRouteMetrics(route, options = {}) {
  if (!Array.isArray(route) || route.length === 0) {
    return {
      totalDistance: 0,
      totalDurationMin: 0,
      cumulativeDistances: [],
      cumulativeDurations: [],
      segmentDistances: [],
      segmentDurations: [],
      weightedPassengerDistance: 0,
      weightedPassengerTime: 0,
      totalPassengers: 0,
    };
  }

  const {
    distanceMatrix = null,
    durationMatrix = null,
    stopIndexMap = null,
    dwellTimePerStopMin = 12,
    avgBusSpeedKmh = 58,
    roadFactor = 1.25,
  } = options;

  const cumulativeDistances = [0];
  const cumulativeDurations = [0];
  const segmentDistances = [0];
  const segmentDurations = [0];

  let cumDist = 0;
  let cumDur = 0;
  let weightedPassengerDistance = 0;
  let weightedPassengerTime = 0;
  let totalPassengers = 0;

  for (let i = 0; i < route.length; i += 1) {
    const curr = route[i];
    if (i > 0) {
      const prev = route[i - 1];
      let segDist = null;
      let segDur = null;

      if (distanceMatrix && stopIndexMap) {
        const idxA = stopIndexMap.get(prev.id);
        const idxB = stopIndexMap.get(curr.id);
        if (
          idxA !== undefined &&
          idxB !== undefined &&
          Number.isFinite(distanceMatrix[idxA]?.[idxB])
        ) {
          segDist = distanceMatrix[idxA][idxB];
        }
        if (
          durationMatrix &&
          idxA !== undefined &&
          idxB !== undefined &&
          Number.isFinite(durationMatrix[idxA]?.[idxB])
        ) {
          segDur = durationMatrix[idxA][idxB];
        }
      }

      if (segDist === null || segDur === null) {
        const est = estimateRoadSegment(prev, curr, {
          roadFactor,
          avgBusSpeedKmh,
        });
        if (segDist === null) segDist = est.distanceKm;
        if (segDur === null) segDur = est.durationMin;
      }

      // Tambahkan waktu henti di pemberhentian antara (kecuali terminal akhir)
      const isIntermediate = i < route.length - 1;
      const dwellMin = isIntermediate ? Math.max(0, Number(dwellTimePerStopMin) || 0) : 0;

      segmentDistances.push(segDist);
      segmentDurations.push(segDur + dwellMin);

      cumDist += segDist;
      cumDur += segDur + dwellMin;
      cumulativeDistances.push(cumDist);
      cumulativeDurations.push(cumDur);
    }

    const passengers = Math.max(0, Number(curr.passengers) || 0);
    totalPassengers += passengers;
    weightedPassengerDistance += passengers * cumulativeDistances[i];
    weightedPassengerTime += passengers * cumulativeDurations[i];
  }

  return {
    totalDistance: cumDist,
    totalDurationMin: cumDur,
    cumulativeDistances,
    cumulativeDurations,
    segmentDistances,
    segmentDurations,
    weightedPassengerDistance,
    weightedPassengerTime,
    totalPassengers,
  };
}
