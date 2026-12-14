import { estimateRoadSegment } from './distance.js';

const OSRM_BASE_URL = 'https://router.project-osrm.org';
const REQUEST_TIMEOUT_MS = 8500;

const matrixCache = new Map();
const routeGeometryCache = new Map();

function buildCoordsKey(stops) {
  return stops
    .map((s) => `${Number(s.lng).toFixed(5)},${Number(s.lat).toFixed(5)}`)
    .join(';');
}

async function fetchJsonWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Memformat durasi menit menjadi teks jam & menit berbahasa Indonesia.
 */
export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours === 0) return `${remMins} mnt`;
  if (remMins === 0) return `${hours} jam`;
  return `${hours} jam ${remMins} mnt`;
}

/**
 * Membangun matriks jarak (km) dan waktu tempuh (menit) berbasis jaringan jalan OSRM.
 * Jika ada pasangan titik lintas pulau atau OSRM tidak terjangkau, sel yang kosong
 * diisi otomatis menggunakan estimasi jalan raya terkalibrasi (Haversine × faktor kelokan).
 */
export async function fetchOsrmMatrix(stops, fallbackOptions = {}) {
  if (!Array.isArray(stops) || stops.length < 2) {
    return {
      distanceMatrix: [],
      durationMatrix: [],
      stopIndexMap: new Map(),
      source: 'fallback',
      osrmCoveragePercent: 0,
    };
  }

  const key = buildCoordsKey(stops);
  const stopIndexMap = new Map(stops.map((s, idx) => [s.id, idx]));

  if (matrixCache.has(key)) {
    const cached = matrixCache.get(key);
    return { ...cached, stopIndexMap };
  }

  const n = stops.length;
  const distanceMatrix = Array.from({ length: n }, () => Array(n).fill(0));
  const durationMatrix = Array.from({ length: n }, () => Array(n).fill(0));

  let osrmDistances = null;
  let osrmDurations = null;

  try {
    const url = `${OSRM_BASE_URL}/table/v1/driving/${key}?annotations=distance,duration`;
    const data = await fetchJsonWithTimeout(url);
    if (data && data.code === 'Ok' && Array.isArray(data.distances) && Array.isArray(data.durations)) {
      osrmDistances = data.distances;
      osrmDurations = data.durations;
    }
  } catch {
    // Fallback ditangani dengan mulus di bawah
  }

  let totalPairs = 0;
  let osrmPairs = 0;

  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === j) {
        distanceMatrix[i][j] = 0;
        durationMatrix[i][j] = 0;
        continue;
      }

      totalPairs += 1;
      const rawDistM = osrmDistances?.[i]?.[j];
      const rawDurS = osrmDurations?.[i]?.[j];

      if (Number.isFinite(rawDistM) && Number.isFinite(rawDurS) && rawDistM > 0) {
        distanceMatrix[i][j] = rawDistM / 1000;
        durationMatrix[i][j] = rawDurS / 60;
        osrmPairs += 1;
      } else {
        const est = estimateRoadSegment(stops[i], stops[j], fallbackOptions);
        distanceMatrix[i][j] = est.distanceKm;
        durationMatrix[i][j] = est.durationMin;
      }
    }
  }

  const osrmCoveragePercent = totalPairs > 0 ? Math.round((osrmPairs / totalPairs) * 100) : 0;
  const source =
    osrmCoveragePercent === 100
      ? 'osrm'
      : osrmCoveragePercent > 0
      ? 'osrm-hybrid'
      : 'fallback';

  const result = {
    distanceMatrix,
    durationMatrix,
    source,
    osrmCoveragePercent,
  };

  matrixCache.set(key, result);
  return { ...result, stopIndexMap };
}

/**
 * Mengambil geometri jalur jalan raya dari OSRM Route API untuk divisualisasikan di Leaflet.
 * Mendukung fallback segmen demi segmen apabila terdapat lintasan antar-pulau.
 */
export async function fetchOsrmRouteGeometry(route) {
  if (!Array.isArray(route) || route.length < 2) {
    return {
      coordinates: route.map((s) => [Number(s.lat), Number(s.lng)]),
      source: 'fallback',
      distanceKm: 0,
      durationMin: 0,
    };
  }

  const key = buildCoordsKey(route);
  if (routeGeometryCache.has(key)) {
    return routeGeometryCache.get(key);
  }

  // 1. Coba panggil 1x OSRM route untuk seluruh urutan titik
  try {
    const url = `${OSRM_BASE_URL}/route/v1/driving/${key}?overview=full&geometries=geojson`;
    const data = await fetchJsonWithTimeout(url);
    const primary = data?.routes?.[0];
    if (data?.code === 'Ok' && primary?.geometry?.coordinates?.length > 1) {
      const result = {
        coordinates: primary.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        source: 'osrm',
        distanceKm: (primary.distance || 0) / 1000,
        durationMin: (primary.duration || 0) / 60,
      };
      routeGeometryCache.set(key, result);
      return result;
    }
  } catch {
    // Coba fallback segmen demi segmen di bawah
  }

  // 2. Fallback segmen per segmen (berguna bila satu segmen menyeberangi selat/pulau)
  const mergedCoords = [];
  let osrmSegments = 0;
  let totalDistKm = 0;
  let totalDurMin = 0;

  for (let i = 1; i < route.length; i += 1) {
    const prev = route[i - 1];
    const curr = route[i];
    const segKey = buildCoordsKey([prev, curr]);
    let segCoords = null;

    try {
      const segUrl = `${OSRM_BASE_URL}/route/v1/driving/${segKey}?overview=full&geometries=geojson`;
      const segData = await fetchJsonWithTimeout(segUrl, 5000);
      const segRoute = segData?.routes?.[0];
      if (segData?.code === 'Ok' && segRoute?.geometry?.coordinates?.length > 1) {
        segCoords = segRoute.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        osrmSegments += 1;
        totalDistKm += (segRoute.distance || 0) / 1000;
        totalDurMin += (segRoute.duration || 0) / 60;
      }
    } catch {
      // Gunakan garis penghubung antar koordinat
    }

    if (!segCoords) {
      const est = estimateRoadSegment(prev, curr);
      totalDistKm += est.distanceKm;
      totalDurMin += est.durationMin;
      segCoords = [
        [Number(prev.lat), Number(prev.lng)],
        [Number(curr.lat), Number(curr.lng)],
      ];
    }

    if (mergedCoords.length > 0) {
      mergedCoords.push(...segCoords.slice(1));
    } else {
      mergedCoords.push(...segCoords);
    }
  }

  const totalSegments = route.length - 1;
  const source =
    osrmSegments === totalSegments
      ? 'osrm'
      : osrmSegments > 0
      ? 'osrm-hybrid'
      : 'fallback';

  const result = {
    coordinates: mergedCoords,
    source,
    distanceKm: totalDistKm,
    durationMin: totalDurMin,
  };

  routeGeometryCache.set(key, result);
  return result;
}
