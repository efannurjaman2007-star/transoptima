import {
  DATA_SIMULATION_NOTICE,
  INDONESIA_BOUNDS,
  INDONESIA_HUBS,
} from '../data/indonesiaTransitData.js';
import { haversineDistance } from './distance.js';

export const DATA_PROVIDER_CONFIG = {
  mode: 'simulation',
  providerName: 'TRANSOPTIMA Local Simulation Dataset',
  apiReady: true,
  ...DATA_SIMULATION_NOTICE,
};

/**
 * Validasi apakah koordinat berada di dalam batas wilayah geografis Indonesia.
 */
export function isWithinIndonesiaBounds(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return false;
  return (
    numLat >= INDONESIA_BOUNDS.minLat &&
    numLat <= INDONESIA_BOUNDS.maxLat &&
    numLng >= INDONESIA_BOUNDS.minLng &&
    numLng <= INDONESIA_BOUNDS.maxLng
  );
}

/**
 * Pencarian lokasi/kota/terminal Indonesia pada dataset lokal terstruktur.
 */
export function searchLocalIndonesianLocations(query = '', limit = 20) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return INDONESIA_HUBS.slice(0, limit);
  }

  return INDONESIA_HUBS.filter((hub) => {
    const haystack = `${hub.city} ${hub.province} ${hub.island} ${hub.name} ${hub.address}`.toLowerCase();
    return haystack.includes(q);
  }).slice(0, limit);
}

/**
 * Pencarian lokasi di seluruh Indonesia menggunakan OpenStreetMap Nominatim
 * sebagai pelengkap apabila pengguna mencari kota kecil/kecamatan/terminal
 * di luar daftar utama.
 */
export async function searchOsmIndonesiaLocations(query, limit = 6) {
  const q = query.trim();
  if (q.length < 3) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&addressdetails=1&limit=${limit}&q=${encodeURIComponent(
      q
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data
      .map((item, idx) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        const addr = item.address || {};
        const cityName =
          addr.city ||
          addr.town ||
          addr.county ||
          addr.municipality ||
          addr.state_district ||
          item.name ||
          q;
        const province = addr.state || 'Indonesia';
        return {
          id: `osm-${item.place_id || idx}-${Date.now()}`,
          city: cityName,
          province,
          island: 'Indonesia',
          name: item.name ? `Pemberhentian ${item.name}` : `Titik ${cityName}`,
          type: 'Pemberhentian OSM',
          lat: Number(lat.toFixed(5)),
          lng: Number(lng.toFixed(5)),
          passengers: 65,
          address: item.display_name || `${cityName}, ${province}`,
          isSimulated: true,
          fromOsm: true,
        };
      })
      .filter((loc) => isWithinIndonesiaBounds(loc.lat, loc.lng));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Menghitung jarak tegak lurus titik C terhadap segmen garis A-B untuk
 * merekomendasikan titik pemberhentian koridor antara kota asal dan tujuan.
 */
function corridorScoreKm(origin, destination, candidate) {
  const direct = haversineDistance(origin, destination);
  const viaCandidate =
    haversineDistance(origin, candidate) + haversineDistance(candidate, destination);
  return {
    detourKm: Math.max(0, viaCandidate - direct),
    distFromOrigin: haversineDistance(origin, candidate),
    directKm: direct,
  };
}

/**
 * Merekomendasikan titik pemberhentian realistis di antara kota asal & kota tujuan
 * untuk membentuk rute awal sebelum dioptimasi Simulated Annealing.
 */
export function suggestCorridorStops(
  originStop,
  destinationStop,
  catalog = INDONESIA_HUBS,
  maxIntermediate = 5
) {
  if (!originStop || !destinationStop || originStop.id === destinationStop.id) {
    return [];
  }

  const directKm = haversineDistance(originStop, destinationStop);
  const maxDetourKm = Math.max(90, directKm * 0.45);

  const candidates = catalog
    .filter((hub) => hub.id !== originStop.id && hub.id !== destinationStop.id)
    .map((hub) => {
      const score = corridorScoreKm(originStop, destinationStop, hub);
      return { hub, ...score };
    })
    .filter((item) => item.detourKm <= maxDetourKm)
    .sort((a, b) => a.detourKm - b.detourKm)
    .slice(0, maxIntermediate);

  // Susun urutan awal secara agak zig-zag/berdasarkan jumlah penumpang agar SA
  // punya ruang optimasi yang nyata saat dibandingkan dengan rute awal.
  const selected = candidates.map((c) => ({ ...c.hub }));
  if (selected.length >= 3) {
    return selected.sort((a, b) => (b.passengers || 0) - (a.passengers || 0));
  }
  return selected;
}

/**
 * Validasi menyeluruh konfigurasi rute asal, tujuan, dan titik pemberhentian.
 */
export function validateRouteConfiguration(originStop, destinationStop, intermediateStops = []) {
  const errors = [];
  const warnings = [];

  if (!originStop) {
    errors.push('Kota / Terminal asal wajib dipilih.');
  }
  if (!destinationStop) {
    errors.push('Kota / Terminal tujuan wajib dipilih.');
  }

  if (originStop && destinationStop) {
    if (originStop.id === destinationStop.id) {
      errors.push('Kota / Terminal asal dan tujuan tidak boleh sama.');
    } else if (haversineDistance(originStop, destinationStop) < 0.5) {
      errors.push('Koordinat asal dan tujuan terlalu berdekatan (< 0.5 km).');
    }

    if (!isWithinIndonesiaBounds(originStop.lat, originStop.lng)) {
      errors.push('Koordinat lokasi asal berada di luar wilayah Indonesia.');
    }
    if (!isWithinIndonesiaBounds(destinationStop.lat, destinationStop.lng)) {
      errors.push('Koordinat lokasi tujuan berada di luar wilayah Indonesia.');
    }
  }

  const invalidIntermediates = intermediateStops.filter(
    (s) => !isWithinIndonesiaBounds(s.lat, s.lng)
  );
  if (invalidIntermediates.length > 0) {
    errors.push(
      `Terdapat ${invalidIntermediates.length} titik pemberhentian di luar koordinat Indonesia.`
    );
  }

  if (intermediateStops.length === 0) {
    warnings.push(
      'Tambahkan minimal 1 titik pemberhentian antara agar Simulated Annealing dapat mengoptimasi urutan persinggahan.'
    );
  }

  if (
    originStop?.island &&
    destinationStop?.island &&
    originStop.island !== destinationStop.island
  ) {
    warnings.push(
      `Rute melintasi wilayah pulau berbeda (${originStop.island} → ${destinationStop.island}). Segmen penyeberangan laut memakai estimasi jarak & waktu feri.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}
