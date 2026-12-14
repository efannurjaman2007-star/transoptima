const STORAGE_KEYS = {
  STOPS: 'transoptima_stops_v2',
  TERMINALS: 'transoptima_terminals_v2',
  SA_PARAMS: 'transoptima_sa_params_v2',
  LAST_RESULT: 'transoptima_last_result_v2',
  ROUTE_META: 'transoptima_route_meta_v2',
};

export function loadFromStorage(key, fallbackValue) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallbackValue;
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function clearTransoptimaStorage() {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export { STORAGE_KEYS };
