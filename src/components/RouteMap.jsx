import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, LocateFixed } from 'lucide-react';

function createStopMarkerIcon(stop, orderIndex, isStart, isEnd) {
  let bg = '#0ea5e9';
  let ring = '#e0f2fe';
  let badgeText = String(orderIndex + 1);

  if (isStart) {
    bg = '#059669';
    ring = '#d1fae5';
    badgeText = 'A';
  } else if (isEnd) {
    bg = '#0b2545';
    ring = '#dbeafe';
    badgeText = 'Z';
  }

  return L.divIcon({
    className: 'transoptima-marker-wrapper',
    iconSize: [36, 44],
    iconAnchor: [18, 22],
    popupAnchor: [0, -18],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-4px);">
        <div style="
          width:32px;
          height:32px;
          border-radius:9999px;
          background:${bg};
          border:3px solid ${ring};
          box-shadow:0 4px 12px rgba(11,37,69,0.35);
          color:#ffffff;
          font-weight:800;
          font-size:12px;
          display:flex;
          align-items:center;
          justify-content:center;
          font-family:Inter,sans-serif;
        ">${badgeText}</div>
        <div style="
          margin-top:2px;
          background:rgba(11,37,69,0.9);
          color:#ffffff;
          font-size:10px;
          font-weight:700;
          padding:1px 6px;
          border-radius:9999px;
          white-space:nowrap;
          box-shadow:0 2px 6px rgba(0,0,0,0.2);
        ">${stop.passengers} pnp</div>
      </div>
    `,
  });
}

export default function RouteMap({ stops, startId, endId, result }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [showInitialRoute, setShowInitialRoute] = useState(true);
  const [showOptimizedRoute, setShowOptimizedRoute] = useState(true);

  const fitBoundsToStops = () => {
    const map = mapInstanceRef.current;
    if (!map || stops.length === 0) return;
    const bounds = L.latLngBounds(
      stops.map((s) => [Number(s.lat), Number(s.lng)])
    );
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  };

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return undefined;

    const map = L.map(container, {
      center: [-6.9147, 107.6098],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    const initialRoute = result?.initialRoute || stops;
    const bestRoute = result?.bestRoute || stops;

    // 1. Polyline rute sebelum optimasi (amber dashed)
    if (showInitialRoute && initialRoute.length > 1) {
      const initialCoords = initialRoute.map((s) => [
        Number(s.lat),
        Number(s.lng),
      ]);
      L.polyline(initialCoords, {
        color: '#f59e0b',
        weight: 4,
        opacity: 0.85,
        dashArray: '9, 8',
      })
        .bindTooltip(
          `Rute Sebelum Optimasi (${
            result?.initialEval?.totalDistance?.toFixed(2) ?? '0.00'
          } km)`,
          { sticky: true }
        )
        .addTo(layerGroup);
    }

    // 2. Polyline rute setelah optimasi (solid deep/vivid blue)
    if (showOptimizedRoute && bestRoute.length > 1) {
      const optimizedCoords = bestRoute.map((s) => [
        Number(s.lat),
        Number(s.lng),
      ]);
      L.polyline(optimizedCoords, {
        color: '#0284c7',
        weight: 5,
        opacity: 0.95,
      })
        .bindTooltip(
          `Rute Setelah Optimasi (${
            result?.bestEval?.totalDistance?.toFixed(2) ?? '0.00'
          } km)`,
          { sticky: true }
        )
        .addTo(layerGroup);
    }

    // 3. Markers for every halte (ordered by optimized route so numbering matches final route)
    bestRoute.forEach((stop, optIndex) => {
      const isStart = stop.id === startId;
      const isEnd = stop.id === endId;
      const initIndex = initialRoute.findIndex((s) => s.id === stop.id);
      const cumDistOpt =
        result?.bestEval?.cumulativeDistances?.[optIndex] ?? 0;

      const roleLabel = isStart
        ? 'Terminal Awal'
        : isEnd
        ? 'Terminal Akhir'
        : 'Halte Antara';

      const marker = L.marker([Number(stop.lat), Number(stop.lng)], {
        icon: createStopMarkerIcon(stop, optIndex, isStart, isEnd),
      });

      const popupHtml = `
        <div style="min-width:210px;">
          <div style="font-size:11px;font-weight:700;color:#0284c7;text-transform:uppercase;letter-spacing:0.04em;">
            ${roleLabel}
          </div>
          <div style="font-size:14px;font-weight:800;color:#0b2545;margin-top:2px;">
            ${stop.name}
          </div>
          ${
            stop.address
              ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">${stop.address}</div>`
              : ''
          }
          <hr style="margin:8px 0;border:none;border-top:1px solid #e2e8f0;" />
          <div style="display:grid;grid-template-columns:1fr auto;gap:4px 12px;font-size:12px;">
            <span style="color:#475569;">Jumlah Penumpang:</span>
            <strong style="color:#0b2545;">${stop.passengers} orang</strong>
            <span style="color:#475569;">Urutan Awal:</span>
            <strong style="color:#64748b;">#${initIndex >= 0 ? initIndex + 1 : '-'}</strong>
            <span style="color:#475569;">Urutan Optimasi:</span>
            <strong style="color:#0284c7;">#${optIndex + 1}</strong>
            <span style="color:#475569;">Jarak Kumulatif Ci(R):</span>
            <strong style="color:#0b2545;">${cumDistOpt.toFixed(2)} km</strong>
            <span style="color:#475569;">Koordinat:</span>
            <span style="font-family:monospace;font-size:11px;color:#334155;">${Number(
              stop.lat
            ).toFixed(4)}, ${Number(stop.lng).toFixed(4)}</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.addTo(layerGroup);
    });

    fitBoundsToStops();
    setTimeout(() => map.invalidateSize(), 150);
  }, [stops, startId, endId, result, showInitialRoute, showOptimizedRoute]);

  return (
    <div className="space-y-4">
      {/* Map Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-[#0b2545]">
            Peta Interaktif Rute Trayek Bandung (OpenStreetMap)
          </h3>
          <p className="text-xs text-slate-500">
            Klik marker halte untuk melihat detail jumlah penumpang, urutan rute, dan jarak kumulatif
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            <input
              type="checkbox"
              checked={showInitialRoute}
              onChange={(e) => setShowInitialRoute(e.target.checked)}
              className="accent-amber-500"
            />
            Rute Awal
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-blue-900">
            <input
              type="checkbox"
              checked={showOptimizedRoute}
              onChange={(e) => setShowOptimizedRoute(e.target.checked)}
              className="accent-sky-600"
            />
            Rute Optimasi
          </label>

          <button
            type="button"
            onClick={fitBoundsToStops}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LocateFixed className="h-3.5 w-3.5 text-blue-700" />
            Pusatkan Peta
          </button>
        </div>
      </div>

      {/* Map Container + Floating Legend */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div
          ref={mapContainerRef}
          className="h-[440px] w-full sm:h-[520px] lg:h-[560px]"
        />

        {/* Floating Legend */}
        <div className="pointer-events-auto absolute bottom-4 left-4 z-[400] max-w-[260px] rounded-xl border border-slate-200/90 bg-white/95 p-3.5 shadow-lg backdrop-blur-xs">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0b2545]">
            <Layers className="h-3.5 w-3.5 text-sky-600" />
            Legenda Rute
          </div>
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex items-center gap-2.5">
              <span className="h-0.5 w-6 border-t-[3px] border-dashed border-amber-500" />
              <span>Rute Sebelum Optimasi</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-1 w-6 rounded-full bg-sky-600" />
              <span className="font-semibold text-[#0b2545]">
                Rute Setelah Optimasi
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-bold text-white">
                A
              </span>
              <span>Terminal Awal</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-[9px] font-bold text-white">
                2
              </span>
              <span>Halte Antara (Urutan + Penumpang)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#0b2545] text-[9px] font-bold text-white">
                Z
              </span>
              <span>Terminal Akhir</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

