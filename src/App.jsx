import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_STOPS, DEFAULT_TERMINALS } from './data/defaultStops';
import {
  AKAP_CORRIDOR_PRESETS,
  DEFAULT_AKAP_SA_PARAMS,
  INDONESIA_HUBS,
} from './data/indonesiaTransitData';
import { runSimulatedAnnealing } from './utils/simulatedAnnealing';
import { fetchOsrmMatrix, formatDuration } from './utils/osrm';
import { exportOptimizationToCsv, exportStopsToCsv } from './utils/exportCsv';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from './utils/storage';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import RouteSearchPanel from './components/RouteSearchPanel';
import HalteManager from './components/HalteManager';
import RouteMap from './components/RouteMap';
import OptimizationResults from './components/OptimizationResults';
import { CheckCircle2 } from 'lucide-react';

function buildDefaultAkapState() {
  const preset = AKAP_CORRIDOR_PRESETS[0];
  const stops = preset.stopIds
    .map((id) => INDONESIA_HUBS.find((h) => h.id === id))
    .filter(Boolean)
    .map((s) => ({ ...s }));

  return {
    stops,
    terminals: {
      startId: preset.startId,
      endId: preset.endId,
    },
    routeTitle: preset.name,
  };
}

function reconcileTerminals(stopsList, currentTerminals) {
  if (!stopsList || stopsList.length === 0) {
    return { startId: '', endId: '' };
  }
  const hasStart = stopsList.some((s) => s.id === currentTerminals.startId);
  const startId = hasStart ? currentTerminals.startId : stopsList[0].id;

  const hasEnd = stopsList.some(
    (s) => s.id === currentTerminals.endId && s.id !== startId
  );
  let endId = currentTerminals.endId;
  if (!hasEnd) {
    const fallbackEnd =
      [...stopsList].reverse().find((s) => s.id !== startId) || stopsList[0];
    endId = fallbackEnd.id;
  }

  return { startId, endId };
}

export default function App() {
  const defaultAkap = buildDefaultAkapState();

  const [stops, setStops] = useState(() =>
    loadFromStorage(STORAGE_KEYS.STOPS, defaultAkap.stops)
  );
  const [terminals, setTerminals] = useState(() => {
    const savedStops = loadFromStorage(STORAGE_KEYS.STOPS, defaultAkap.stops);
    const savedTerminals = loadFromStorage(
      STORAGE_KEYS.TERMINALS,
      defaultAkap.terminals
    );
    return reconcileTerminals(savedStops, savedTerminals);
  });
  const [routeTitle, setRouteTitle] = useState(() =>
    loadFromStorage(STORAGE_KEYS.ROUTE_META, defaultAkap.routeTitle)
  );
  const [saParams, setSaParams] = useState(() => ({
    ...DEFAULT_AKAP_SA_PARAMS,
    ...loadFromStorage(STORAGE_KEYS.SA_PARAMS, DEFAULT_AKAP_SA_PARAMS),
  }));

  const [result, setResult] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.LAST_RESULT, null);
    if (saved) return saved;
    const initStops = loadFromStorage(STORAGE_KEYS.STOPS, defaultAkap.stops);
    const initTerminals = reconcileTerminals(
      initStops,
      loadFromStorage(STORAGE_KEYS.TERMINALS, defaultAkap.terminals)
    );
    const initParams = {
      ...DEFAULT_AKAP_SA_PARAMS,
      ...loadFromStorage(STORAGE_KEYS.SA_PARAMS, DEFAULT_AKAP_SA_PARAMS),
    };
    return runSimulatedAnnealing(initStops, {
      ...initParams,
      startId: initTerminals.startId,
      endId: initTerminals.endId,
      routeSource: 'fallback',
    });
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const optimizationRunIdRef = useRef(0);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.STOPS, stops);
  }, [stops]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.TERMINALS, terminals);
  }, [terminals]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ROUTE_META, routeTitle);
  }, [routeTitle]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SA_PARAMS, saParams);
  }, [saParams]);

  useEffect(() => {
    if (result) {
      saveToStorage(STORAGE_KEYS.LAST_RESULT, result);
    }
  }, [result]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 3800);
  };

  const executeOptimization = async (
    targetStops = stops,
    targetTerminals = terminals,
    targetParams = saParams,
    silent = false
  ) => {
    if (!Array.isArray(targetStops) || targetStops.length < 2) return;

    const runId = optimizationRunIdRef.current + 1;
    optimizationRunIdRef.current = runId;
    setIsOptimizing(true);

    try {
      const osrmData = await fetchOsrmMatrix(targetStops, {
        roadFactor: targetParams.roadFactor ?? 1.25,
        avgBusSpeedKmh: targetParams.avgBusSpeedKmh ?? 58,
      });

      if (optimizationRunIdRef.current !== runId) return;

      const saResult = runSimulatedAnnealing(targetStops, {
        ...targetParams,
        startId: targetTerminals.startId,
        endId: targetTerminals.endId,
        distanceMatrix: osrmData.distanceMatrix,
        durationMatrix: osrmData.durationMatrix,
        stopIndexMap: osrmData.stopIndexMap,
        routeSource: osrmData.source,
      });

      setResult(saResult);

      if (!silent) {
        showToast(
          `Optimasi selesai: ${saResult.bestEval.totalDistance.toFixed(
            1
          )} km • ${formatDuration(
            saResult.bestEval.totalDurationMin
          )} (efisiensi +${saResult.objectiveSavedPercent.toFixed(2)}%)`
        );
      }
    } finally {
      if (optimizationRunIdRef.current === runId) {
        setIsOptimizing(false);
      }
    }
  };

  // Sinkronkan matriks OSRM pada load awal bila hasil sebelumnya masih fallback
  useEffect(() => {
    if (!result || result.routeSource === 'fallback') {
      executeOptimization(stops, terminals, saParams, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddStop = (newStopData) => {
    const newStop = {
      ...newStopData,
      id: `halte-${Date.now()}`,
      isSimulated: true,
    };
    const endIdx = stops.findIndex((s) => s.id === terminals.endId);
    const updatedStops =
      endIdx > 0
        ? [...stops.slice(0, endIdx), newStop, ...stops.slice(endIdx)]
        : [...stops, newStop];

    setStops(updatedStops);
    executeOptimization(updatedStops, terminals, saParams, true);
    showToast(`Titik "${newStop.name}" berhasil ditambahkan.`);
  };

  const handleUpdateStop = (stopId, updatedData) => {
    const updatedStops = stops.map((s) =>
      s.id === stopId ? { ...s, ...updatedData, id: stopId } : s
    );
    setStops(updatedStops);
    executeOptimization(updatedStops, terminals, saParams, true);
  };

  const handleDeleteStop = (stopId) => {
    if (stops.length <= 3) return;
    const target = stops.find((s) => s.id === stopId);
    const updatedStops = stops.filter((s) => s.id !== stopId);
    const nextTerminals = reconcileTerminals(updatedStops, terminals);
    setStops(updatedStops);
    setTerminals(nextTerminals);
    executeOptimization(updatedStops, nextTerminals, saParams, true);
    if (target) {
      showToast(`Titik "${target.name}" berhasil dihapus.`);
    }
  };

  const handleChangeTerminals = (startId, endId) => {
    const nextTerminals = { startId, endId };
    setTerminals(nextTerminals);
    executeOptimization(stops, nextTerminals, saParams, true);
    showToast('Terminal asal/tujuan diperbarui & rute dioptimasi ulang.');
  };

  const handleResetDefaults = () => {
    const akapDefault = buildDefaultAkapState();
    setStops(akapDefault.stops);
    setTerminals(akapDefault.terminals);
    setRouteTitle(akapDefault.routeTitle);
    setSaParams(DEFAULT_AKAP_SA_PARAMS);
    executeOptimization(
      akapDefault.stops,
      akapDefault.terminals,
      DEFAULT_AKAP_SA_PARAMS,
      false
    );
  };

  const handleLoadClassicBandung = () => {
    const bandungStops = DEFAULT_STOPS.map((s) => ({
      ...s,
      city: 'Bandung',
      province: 'Jawa Barat',
      island: 'Jawa',
      isSimulated: true,
    }));
    const bandungParams = {
      ...DEFAULT_AKAP_SA_PARAMS,
      dwellTimePerStopMin: 3,
      avgBusSpeedKmh: 30,
    };
    setStops(bandungStops);
    setTerminals(DEFAULT_TERMINALS);
    setRouteTitle('Mode Klasik: Dalam Kota Bandung (8 Halte)');
    setSaParams(bandungParams);
    executeOptimization(bandungStops, DEFAULT_TERMINALS, bandungParams, true);
    setActiveTab('dashboard');
    showToast('Mode klasik 8 halte Kota Bandung berhasil dimuat.');
  };

  const handleLoadPreset = (preset) => {
    const presetStops = preset.stopIds
      .map((id) => INDONESIA_HUBS.find((h) => h.id === id))
      .filter(Boolean)
      .map((s) => ({ ...s }));
    if (presetStops.length < 2) return;

    const nextTerminals = { startId: preset.startId, endId: preset.endId };
    setStops(presetStops);
    setTerminals(nextTerminals);
    setRouteTitle(preset.name);
    setSaParams(DEFAULT_AKAP_SA_PARAMS);
    executeOptimization(
      presetStops,
      nextTerminals,
      DEFAULT_AKAP_SA_PARAMS,
      false
    );
  };

  const handleApplyRoute = async (
    assembledStops,
    startId,
    endId,
    newRouteTitle
  ) => {
    const nextTerminals = { startId, endId };
    setStops(assembledStops);
    setTerminals(nextTerminals);
    setRouteTitle(newRouteTitle);
    await executeOptimization(assembledStops, nextTerminals, saParams, false);
    setActiveTab('dashboard');
  };

  return (
    <div className="flex min-h-screen bg-[#f1f5f9] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        saParams={saParams}
        onRunOptimization={() => executeOptimization()}
        isOptimizing={isOptimizing}
        stopsCount={stops.length}
        routeTitle={routeTitle}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onRunOptimization={() => executeOptimization()}
          onOpenSearch={() => setActiveTab('search')}
          isOptimizing={isOptimizing}
          onExportStops={() =>
            exportStopsToCsv(stops, terminals.startId, terminals.endId)
          }
          onExportResults={() => exportOptimizationToCsv(result)}
          hasResult={Boolean(result)}
          stopsCount={stops.length}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {activeTab === 'dashboard' && (
            <Dashboard
              stops={stops}
              startId={terminals.startId}
              endId={terminals.endId}
              result={result}
              routeTitle={routeTitle}
              onNavigate={setActiveTab}
              onRunOptimization={() => executeOptimization()}
            />
          )}

          {activeTab === 'search' && (
            <RouteSearchPanel
              stops={stops}
              startId={terminals.startId}
              endId={terminals.endId}
              activePresetName={routeTitle}
              isOptimizing={isOptimizing}
              onApplyRoute={handleApplyRoute}
              onLoadPreset={handleLoadPreset}
              onLoadClassicBandung={handleLoadClassicBandung}
            />
          )}

          {activeTab === 'halte' && (
            <HalteManager
              stops={stops}
              startId={terminals.startId}
              endId={terminals.endId}
              onAddStop={handleAddStop}
              onUpdateStop={handleUpdateStop}
              onDeleteStop={handleDeleteStop}
              onChangeTerminals={handleChangeTerminals}
              onResetDefaults={handleResetDefaults}
              onLoadClassicBandung={handleLoadClassicBandung}
              onExportStops={() =>
                exportStopsToCsv(stops, terminals.startId, terminals.endId)
              }
            />
          )}

          {activeTab === 'map' && (
            <RouteMap
              stops={stops}
              startId={terminals.startId}
              endId={terminals.endId}
              result={result}
            />
          )}

          {activeTab === 'results' && (
            <OptimizationResults
              stops={stops}
              startId={terminals.startId}
              endId={terminals.endId}
              saParams={saParams}
              onChangeParams={setSaParams}
              onResetParams={() => setSaParams(DEFAULT_AKAP_SA_PARAMS)}
              onRunOptimization={() => executeOptimization()}
              isOptimizing={isOptimizing}
              result={result}
              onExportStops={() =>
                exportStopsToCsv(stops, terminals.startId, terminals.endId)
              }
              onExportResults={() => exportOptimizationToCsv(result)}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[1000] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0b2545] px-4 py-3 text-xs font-semibold text-white shadow-xl ring-1 ring-sky-400/30">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
