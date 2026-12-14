import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  ArrowRightLeft,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Globe,
  Play,
  Users,
  Info,
} from 'lucide-react';
import {
  AKAP_CORRIDOR_PRESETS,
  DATA_SIMULATION_NOTICE,
  INDONESIA_HUBS,
} from '../data/indonesiaTransitData';
import {
  searchLocalIndonesianLocations,
  searchOsmIndonesiaLocations,
  suggestCorridorStops,
  validateRouteConfiguration,
} from '../utils/routeDataProvider';
import { haversineDistance } from '../utils/distance';

function LocationPickerModal({
  title,
  subtitle,
  excludeIds = [],
  onSelect,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const [selectedIsland, setSelectedIsland] = useState('Semua');
  const [osmResults, setOsmResults] = useState([]);
  const [isSearchingOsm, setIsSearchingOsm] = useState(false);
  const [osmAttempted, setOsmAttempted] = useState(false);

  const islands = [
    'Semua',
    'Sumatra',
    'Jawa',
    'Bali & Nusa Tenggara',
    'Kalimantan',
    'Sulawesi',
    'Maluku & Papua',
  ];

  const localResults = useMemo(() => {
    const base = searchLocalIndonesianLocations(query, 60);
    return base.filter((hub) => {
      if (excludeIds.includes(hub.id)) return false;
      if (selectedIsland !== 'Semua' && hub.island !== selectedIsland) {
        return false;
      }
      return true;
    });
  }, [query, selectedIsland, excludeIds]);

  const handleOsmSearch = async () => {
    if (query.trim().length < 3) return;
    setIsSearchingOsm(true);
    setOsmAttempted(true);
    const results = await searchOsmIndonesiaLocations(query, 6);
    setOsmResults(results);
    setIsSearchingOsm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h4 className="text-base font-bold text-[#0b2545]">{title}</h4>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOsmAttempted(false);
                }}
                placeholder="Ketik kota, provinsi, atau nama terminal di Indonesia..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none sm:text-sm"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={handleOsmSearch}
              disabled={query.trim().length < 3 || isSearchingOsm}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-blue-900 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Globe className="h-3.5 w-3.5 text-sky-600" />
              {isSearchingOsm ? 'Mencari OSM...' : 'Cari di OSM Indonesia'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {islands.map((island) => (
              <button
                key={island}
                type="button"
                onClick={() => setSelectedIsland(island)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedIsland === island
                    ? 'bg-[#0b2545] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {island}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {osmResults.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-700">
                Hasil Pencarian OpenStreetMap (Seluruh Indonesia)
              </p>
              <div className="space-y-2">
                {osmResults.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => onSelect(loc)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/50 p-3 text-left transition hover:border-sky-400 hover:bg-sky-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-[#0b2545]">
                          {loc.city}
                        </span>
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                          {loc.province}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {loc.address}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#0b2545] px-2.5 py-1 text-xs font-bold text-white">
                      Pilih
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {osmAttempted && !isSearchingOsm && osmResults.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              Tidak ditemukan lokasi tambahan dari OpenStreetMap untuk kata kunci &ldquo;{query}&rdquo;.
            </div>
          )}

          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Terminal &amp; Kota AKAP Indonesia (Simulasi • {localResults.length} lokasi)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {localResults.map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => onSelect({ ...hub })}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-sky-400 hover:bg-sky-50/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0b2545]">
                        {hub.city}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {hub.province}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-sky-700">
                      {hub.name}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                      {hub.address}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span>Simulasi: {hub.passengers} pnp</span>
                    <span className="font-semibold text-blue-700">Pilih →</span>
                  </div>
                </button>
              ))}
            </div>
            {localResults.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500">
                Tidak ada terminal lokal yang cocok. Coba tekan tombol &ldquo;Cari di OSM Indonesia&rdquo;.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RouteSearchPanel({
  stops,
  startId,
  endId,
  activePresetName,
  isOptimizing,
  onApplyRoute,
  onLoadPreset,
  onLoadClassicBandung,
}) {
  const initialOrigin =
    stops.find((s) => s.id === startId) || INDONESIA_HUBS[15];
  const initialDest =
    stops.find((s) => s.id === endId) || INDONESIA_HUBS[34];
  const initialIntermediates = stops.filter(
    (s) => s.id !== initialOrigin?.id && s.id !== initialDest?.id
  );

  const [originStop, setOriginStop] = useState(initialOrigin);
  const [destinationStop, setDestinationStop] = useState(initialDest);
  const [intermediates, setIntermediates] = useState(initialIntermediates);
  const [pickerMode, setPickerMode] = useState(null); // 'origin' | 'destination' | 'intermediate' | null
  const [routeLabel, setRouteLabel] = useState(activePresetName || 'Rute Kustom AKAP');

  const validation = useMemo(
    () => validateRouteConfiguration(originStop, destinationStop, intermediates),
    [originStop, destinationStop, intermediates]
  );

  const handleSwapEndpoints = () => {
    setOriginStop(destinationStop);
    setDestinationStop(originStop);
    setRouteLabel(
      `${destinationStop?.city || destinationStop?.name} → ${
        originStop?.city || originStop?.name
      }`
    );
  };

  const handleAutoSuggestStops = () => {
    if (!originStop || !destinationStop) return;
    const suggested = suggestCorridorStops(
      originStop,
      destinationStop,
      INDONESIA_HUBS,
      5
    );
    setIntermediates(suggested);
    setRouteLabel(
      `Koridor ${originStop.city || originStop.name} → ${
        destinationStop.city || destinationStop.name
      }`
    );
  };

  const handleSelectFromPicker = (selected) => {
    if (pickerMode === 'origin') {
      setOriginStop(selected);
      setIntermediates((prev) => prev.filter((s) => s.id !== selected.id));
      setRouteLabel(
        `${selected.city || selected.name} → ${
          destinationStop?.city || destinationStop?.name || ''
        }`
      );
    } else if (pickerMode === 'destination') {
      setDestinationStop(selected);
      setIntermediates((prev) => prev.filter((s) => s.id !== selected.id));
      setRouteLabel(
        `${originStop?.city || originStop?.name || ''} → ${
          selected.city || selected.name
        }`
      );
    } else if (pickerMode === 'intermediate') {
      const exists =
        selected.id === originStop?.id ||
        selected.id === destinationStop?.id ||
        intermediates.some((s) => s.id === selected.id);
      if (!exists) {
        setIntermediates((prev) => [...prev, selected]);
      }
    }
    setPickerMode(null);
  };

  const handlePassengerChange = (id, value) => {
    const parsed = Math.max(0, Math.round(Number(value) || 0));
    setIntermediates((prev) =>
      prev.map((s) => (s.id === id ? { ...s, passengers: parsed } : s))
    );
  };

  const handleEndpointPassengerChange = (isOrigin, value) => {
    const parsed = Math.max(0, Math.round(Number(value) || 0));
    if (isOrigin) {
      setOriginStop((prev) => (prev ? { ...prev, passengers: parsed } : prev));
    } else {
      setDestinationStop((prev) => (prev ? { ...prev, passengers: parsed } : prev));
    }
  };

  const handleRemoveIntermediate = (id) => {
    setIntermediates((prev) => prev.filter((s) => s.id !== id));
  };

  const handlePresetClick = (preset) => {
    const presetStops = preset.stopIds
      .map((id) => INDONESIA_HUBS.find((h) => h.id === id))
      .filter(Boolean);
    if (presetStops.length < 2) return;
    const orig = presetStops.find((s) => s.id === preset.startId) || presetStops[0];
    const dest =
      presetStops.find((s) => s.id === preset.endId) ||
      presetStops[presetStops.length - 1];
    const mids = presetStops.filter((s) => s.id !== orig.id && s.id !== dest.id);

    setOriginStop(orig);
    setDestinationStop(dest);
    setIntermediates(mids);
    setRouteLabel(preset.name);
    onLoadPreset(preset);
  };

  const handleSubmitRoute = () => {
    if (!validation.isValid) return;
    const assembled = [originStop, ...intermediates, destinationStop];
    onApplyRoute(assembled, originStop.id, destinationStop.id, routeLabel);
  };

  const straightLineKm =
    originStop && destinationStop
      ? haversineDistance(originStop, destinationStop)
      : 0;

  return (
    <div className="space-y-6">
      {/* Simulation Disclaimer */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
            <Info className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#0b2545] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                {DATA_SIMULATION_NOTICE.badge}
              </span>
              <h3 className="text-sm font-bold text-[#0b2545]">
                {DATA_SIMULATION_NOTICE.title}
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {DATA_SIMULATION_NOTICE.description}
            </p>
          </div>
        </div>
      </div>

      {/* Preset Corridors */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Koridor Bus AKAP Populer Indonesia &amp; Mode Klasik
            </h3>
            <p className="text-xs text-slate-500">
              Pilih koridor simulasi siap pakai atau rancang rute kota asal–tujuan secara mandiri di bawah
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadClassicBandung}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-900"
          >
            Muat Mode Klasik: Kota Bandung (8 Halte)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {AKAP_CORRIDOR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                routeLabel === preset.name
                  ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-400'
                  : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50'
              }`}
            >
              <div>
                <span className="inline-block rounded-full bg-[#0b2545]/10 px-2 py-0.5 text-[10px] font-bold text-[#0b2545]">
                  {preset.region}
                </span>
                <h4 className="mt-1.5 text-sm font-bold text-[#0b2545]">
                  {preset.name}
                </h4>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {preset.description}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-blue-700">
                <span>{preset.stopIds.length} titik terminal</span>
                <span>Gunakan Koridor →</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Route Search Builder */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Pencarian Rute Bus Antarkota &amp; Antarprovinsi
            </h3>
            <p className="text-xs text-slate-500">
              Pilih kota &amp; terminal asal, kota &amp; terminal tujuan, serta titik pemberhentian antara. Kota asal dan tujuan tetap terkunci selama optimasi.
            </p>
          </div>
          {straightLineKm > 0 && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Jarak garis lurus: ~{straightLineKm.toFixed(0)} km
            </span>
          )}
        </div>

        {/* Origin & Destination Cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-11 lg:items-stretch">
          {/* Origin */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                  A
                </span>
                Kota &amp; Terminal Asal (Terkunci)
              </span>
              <button
                type="button"
                onClick={() => setPickerMode('origin')}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-xs ring-1 ring-emerald-200 hover:bg-emerald-100"
              >
                Cari / Ganti Asal
              </button>
            </div>

            {originStop ? (
              <div className="mt-3 space-y-2">
                <div>
                  <p className="text-base font-extrabold text-[#0b2545]">
                    {originStop.city || originStop.name}
                  </p>
                  <p className="text-xs font-semibold text-emerald-800">
                    {originStop.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {originStop.province ? `${originStop.province} • ` : ''}
                    {Number(originStop.lat).toFixed(4)}, {Number(originStop.lng).toFixed(4)}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Users className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="text-xs text-slate-600">Penumpang naik (simulasi):</span>
                  <input
                    type="number"
                    min="0"
                    value={originStop.passengers}
                    onChange={(e) => handleEndpointPassengerChange(true, e.target.value)}
                    className="w-20 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-center text-xs font-bold text-[#0b2545] focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">Belum ada lokasi asal dipilih.</p>
            )}
          </div>

          {/* Swap Button */}
          <div className="flex items-center justify-center lg:col-span-1">
            <button
              type="button"
              onClick={handleSwapEndpoints}
              title="Tukar Kota Asal dan Tujuan"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:border-sky-400 hover:bg-sky-50 hover:text-blue-900"
            >
              <ArrowRightLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Destination */}
          <div className="rounded-2xl border border-blue-200 bg-sky-50/60 p-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-900">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0b2545] text-[10px] font-bold text-white">
                  Z
                </span>
                Kota &amp; Terminal Tujuan (Terkunci)
              </span>
              <button
                type="button"
                onClick={() => setPickerMode('destination')}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-blue-900 shadow-xs ring-1 ring-sky-200 hover:bg-sky-100"
              >
                Cari / Ganti Tujuan
              </button>
            </div>

            {destinationStop ? (
              <div className="mt-3 space-y-2">
                <div>
                  <p className="text-base font-extrabold text-[#0b2545]">
                    {destinationStop.city || destinationStop.name}
                  </p>
                  <p className="text-xs font-semibold text-blue-800">
                    {destinationStop.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {destinationStop.province ? `${destinationStop.province} • ` : ''}
                    {Number(destinationStop.lat).toFixed(4)},{' '}
                    {Number(destinationStop.lng).toFixed(4)}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Users className="h-3.5 w-3.5 text-blue-800" />
                  <span className="text-xs text-slate-600">Penumpang tujuan (simulasi):</span>
                  <input
                    type="number"
                    min="0"
                    value={destinationStop.passengers}
                    onChange={(e) => handleEndpointPassengerChange(false, e.target.value)}
                    className="w-20 rounded-lg border border-sky-200 bg-white px-2 py-1 text-center text-xs font-bold text-[#0b2545] focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">Belum ada lokasi tujuan dipilih.</p>
            )}
          </div>
        </div>

        {/* Intermediate Stops Section */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#0b2545]">
                Titik Pemberhentian Antara ({intermediates.length} titik)
              </h4>
              <p className="text-xs text-slate-500">
                Urutan titik di bawah akan dioptimasi oleh Simulated Annealing untuk meminimalkan jarak, waktu, dan beban penumpang
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAutoSuggestStops}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-blue-900 shadow-xs transition hover:bg-sky-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                Saran Koridor Otomatis
              </button>
              <button
                type="button"
                onClick={() => setPickerMode('intermediate')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2545] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-900"
              >
                <Plus className="h-3.5 w-3.5 text-sky-300" />
                Tambah Pemberhentian
              </button>
            </div>
          </div>

          {intermediates.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {intermediates.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-blue-900">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0b2545]">
                        {stop.city ? `${stop.city} — ` : ''}
                        {stop.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {stop.province || 'Indonesia'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        value={stop.passengers}
                        onChange={(e) =>
                          handlePassengerChange(stop.id, e.target.value)
                        }
                        className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center text-xs font-bold text-[#0b2545] focus:border-sky-500 focus:outline-none"
                        aria-label={`Penumpang ${stop.name}`}
                      />
                      <span className="text-[11px] text-slate-500">pnp</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveIntermediate(stop.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Hapus titik pemberhentian"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-xs text-slate-500">
              Belum ada titik pemberhentian antara. Klik <strong>Saran Koridor Otomatis</strong> atau <strong>Tambah Pemberhentian</strong>.
            </div>
          )}
        </div>

        {/* Validation Messages */}
        <div className="mt-4 space-y-2">
          {validation.errors.map((err) => (
            <div
              key={err}
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
          {validation.warnings.map((warn) => (
            <div
              key={warn}
              className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{warn}</span>
            </div>
          ))}
          {validation.isValid && validation.warnings.length === 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Lokasi tervalidasi di wilayah Indonesia ({2 + intermediates.length} titik siap dihitung via OSRM &amp; Simulated Annealing).
              </span>
            </div>
          )}
        </div>

        {/* Submit Action */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <MapPin className="h-4 w-4 text-sky-600" />
            <span>
              Rute aktif: <strong className="text-[#0b2545]">{routeLabel}</strong>
            </span>
          </div>

          <button
            type="button"
            disabled={!validation.isValid || isOptimizing}
            onClick={handleSubmitRoute}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2545] to-blue-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-900/20 transition hover:from-blue-900 hover:to-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current text-sky-300" />
            {isOptimizing
              ? 'Menghitung Jalur OSRM & SA...'
              : 'Hitung Jalur OSRM & Optimasi Rute'}
          </button>
        </div>
      </div>

      {pickerMode && (
        <LocationPickerModal
          title={
            pickerMode === 'origin'
              ? 'Pilih Kota & Terminal Asal (Indonesia)'
              : pickerMode === 'destination'
              ? 'Pilih Kota & Terminal Tujuan (Indonesia)'
              : 'Tambah Titik Pemberhentian Antara'
          }
          subtitle="Cari kota/kabupaten/terminal dari database simulasi nasional atau OpenStreetMap Indonesia"
          excludeIds={
            pickerMode === 'origin'
              ? destinationStop
                ? [destinationStop.id]
                : []
              : pickerMode === 'destination'
              ? originStop
                ? [originStop.id]
                : []
              : [
                  ...(originStop ? [originStop.id] : []),
                  ...(destinationStop ? [destinationStop.id] : []),
                  ...intermediates.map((s) => s.id),
                ]
          }
          onSelect={handleSelectFromPicker}
          onClose={() => setPickerMode(null)}
        />
      )}
    </div>
  );
}
