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
 * Menghitung detail jarak segmen, jarak kumulatif Ci(R), dan total jarak D(R) untuk suatu rute.
 */
export function calculateRouteMetrics(route) {
  if (!Array.isArray(route) || route.length === 0) {
    return {
      totalDistance: 0,
      cumulativeDistances: [],
      segmentDistances: [],
      weightedPassengerDistance: 0,
    };
  }

  const cumulativeDistances = [0];
  const segmentDistances = [0];
  let cumulative = 0;
  let weightedPassengerDistance = 0;

  for (let i = 0; i < route.length; i += 1) {
    if (i > 0) {
      const segDist = haversineDistance(route[i - 1], route[i]);
      segmentDistances.push(segDist);
      cumulative += segDist;
      cumulativeDistances.push(cumulative);
    }
    const passengers = Number(route[i].passengers) || 0;
    weightedPassengerDistance += passengers * cumulativeDistances[i];
  }

  return {
    totalDistance: cumulative,
    cumulativeDistances,
    segmentDistances,
    weightedPassengerDistance,
  };
}

