import React, { useEffect, useState } from 'react';
import {
  DEFAULT_SA_PARAMS,
  DEFAULT_STOPS,
  DEFAULT_TERMINALS,
} from './data/defaultStops';
import { runSimulatedAnnealing } from './utils/simulatedAnnealing';
import { exportOptimizationToCsv, exportStopsToCsv } from './utils/exportCsv';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from './utils/storage';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import HalteManager from './components/HalteManager';
import RouteMap from './components/RouteMap';
import OptimizationResults from './components/OptimizationResults';
import { CheckCircle2 } from 'lucide-react';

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
  const [stops, setStops] = useState(() =>
    loadFromStorage(STORAGE_KEYS.STOPS, DEFAULT_STOPS)
  );
  const [terminals, setTerminals] = useState(() => {
    const savedStops = loadFromStorage(STORAGE_KEYS.STOPS, DEFAULT_STOPS);
    const savedTerminals = loadFromStorage(
      STORAGE_KEYS.TERMINALS,
      DEFAULT_TERMINALS
    );
    return reconcileTerminals(savedStops, savedTerminals);
  });
  const [saParams, setSaParams] = useState(() =>
    loadFromStorage(STORAGE_KEYS.SA_PARAMS, DEFAULT_SA_PARAMS)
  );
  const [result, setResult] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.LAST_RESULT, null);
    if (saved) return saved;
    const initStops = loadFromStorage(STORAGE_KEYS.STOPS, DEFAULT_STOPS);
    const initTerminals = reconcileTerminals(
      initStops,
      loadFromStorage(STORAGE_KEYS.TERMINALS, DEFAULT_TERMINALS)
    );
    const initParams = loadFromStorage(
      STORAGE_KEYS.SA_PARAMS,
      DEFAULT_SA_PARAMS
    );
    return runSimulatedAnnealing(initStops, {
      ...initParams,
      startId: initTerminals.startId,
      endId: initTerminals.endId,
    });
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.STOPS, stops);
  }, [stops]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.TERMINALS, terminals);
  }, [terminals]);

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
    }, 3200);
  };

  const executeOptimization = (
    targetStops = stops,
    targetTerminals = terminals,
    targetParams = saParams,
    silent = false
  ) => {
    if (targetStops.length < 3) return;
    setIsOptimizing(true);

    // Defer slightly to allow React to render loading state cleanly
    setTimeout(() => {
      const saResult = runSimulatedAnnealing(targetStops, {
        ...targetParams,
        startId: targetTerminals.startId,
        endId: targetTerminals.endId,
      });
      setResult(saResult);
      setIsOptimizing(false);
      if (!silent) {
        showToast(
          `Optimasi selesai: jarak ${saResult.bestEval.totalDistance.toFixed(
            2
          )} km (hemat ${saResult.distanceSavedPercent.toFixed(2)}%)`
        );
      }
    }, 30);
  };

  const handleAddStop = (newStopData) => {
    const newStop = {
      ...newStopData,
      id: `halte-${Date.now()}`,
    };
    // Insert new intermediate stop before end terminal
    const endIdx = stops.findIndex((s) => s.id === terminals.endId);
    const updatedStops =
      endIdx > 0
        ? [...stops.slice(0, endIdx), newStop, ...stops.slice(endIdx)]
        : [...stops, newStop];

    setStops(updatedStops);
    executeOptimization(updatedStops, terminals, saParams, true);
    showToast(`Halte "${newStop.name}" berhasil ditambahkan.`);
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
      showToast(`Halte "${target.name}" berhasil dihapus.`);
    }
  };

  const handleChangeTerminals = (startId, endId) => {
    const nextTerminals = { startId, endId };
    setTerminals(nextTerminals);
    executeOptimization(stops, nextTerminals, saParams, true);
    showToast('Terminal awal/akhir diperbarui & rute dioptimasi ulang.');
  };

  const handleResetDefaults = () => {
    setStops(DEFAULT_STOPS);
    setTerminals(DEFAULT_TERMINALS);
    setSaParams(DEFAULT_SA_PARAMS);
    executeOptimization(
      DEFAULT_STOPS,
      DEFAULT_TERMINALS,
      DEFAULT_SA_PARAMS,
      true
    );
    showToast('8 data halte default Bandung berhasil dipulihkan.');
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
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onRunOptimization={() => executeOptimization()}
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
              onNavigate={setActiveTab}
              onRunOptimization={() => executeOptimization()}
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
              onResetParams={() => setSaParams(DEFAULT_SA_PARAMS)}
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
        <div className="fixed bottom-5 right-5 z-[1000] flex items-center gap-2.5 rounded-xl bg-[#0b2545] px-4 py-3 text-xs font-semibold text-white shadow-xl ring-1 ring-sky-400/30">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

