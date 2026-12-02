import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { SearchPanel } from './components/UI/SearchPanel';
import { Footer } from './components/UI/Footer';
import { useMapStore } from './store/useMapStore';
import { loadCampusMapData } from './utils/mapDataLoader';
import { getReadableLocationName } from './utils/searchMarkerUtils';

// Immediately kick off MVF data load / IndexedDB hydration in parallel with chunk download
loadCampusMapData().catch(() => { });

const MappedinMap = lazy(() =>
  import('./components/Map/MappedinMap').then((m) => ({ default: m.MappedinMap }))
);

const QRCodeModal = lazy(() =>
  import('./components/UI/QRCodeModal').then((m) => ({ default: m.QRCodeModal }))
);

const KIOSK_IDLE_SECONDS = 90;

export const App: React.FC = () => {
  const {
    kioskLocation,
    mapPickTarget,
    toastMessage,
    setMapPickTarget,
    resetToKioskHome,
  } = useMapStore(
    useShallow((s) => ({
      kioskLocation: s.kioskLocation,
      mapPickTarget: s.mapPickTarget,
      toastMessage: s.toastMessage,
      setMapPickTarget: s.setMapPickTarget,
      resetToKioskHome: s.resetToKioskHome,
    }))
  );

  const [kioskCountdown, setKioskCountdown] = useState<number | null>(null);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      const state = useMapStore.getState();

      if (e.key === 'Escape') {
        if (state.mapPickTarget) {
          state.setMapPickTarget(null);
        } else if (state.qrModalUrl) {
          state.closeQrModal();
        } else if (state.directionsMode === 'details') {
          state.closeLocationPanel();
        } else if (state.isSearchFocused) {
          state.setSearchFocused(false);
          target?.blur?.();
        }
        return;
      }

      if (isTyping) return;

      const stepCount =
        state.activeRouteSummary?.steps?.length ??
        state.activeDirections?.instructions?.length ??
        0;
      if (state.directionsMode === 'navigating' && stepCount > 0) {
        const maxIndex = stepCount - 1;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          state.setActiveStepIndex(Math.min(maxIndex, state.activeStepIndex + 1));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          state.setActiveStepIndex(Math.max(0, state.activeStepIndex - 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Kiosk Mode (?kiosk=...) automatic idle reset with 10-second warning countdown
  useEffect(() => {
    if (!kioskLocation) {
      setKioskCountdown(null);
      return;
    }

    let idleSeconds = 0;
    const resetIdle = () => {
      idleSeconds = 0;
      setKioskCountdown(null);
    };

    const interval = window.setInterval(() => {
      const state = useMapStore.getState();
      const isAtHome =
        state.directionsMode === 'none' &&
        !state.searchQuery.trim() &&
        !state.qrModalUrl;
      if (isAtHome) {
        idleSeconds = 0;
        setKioskCountdown(null);
        return;
      }

      idleSeconds += 1;
      const remaining = KIOSK_IDLE_SECONDS - idleSeconds;
      if (remaining <= 0) {
        idleSeconds = 0;
        setKioskCountdown(null);
        resetToKioskHome();
      } else if (remaining <= 10) {
        setKioskCountdown(remaining);
      }
    }, 1000);

    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
    return () => {
      window.clearInterval(interval);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, [kioskLocation, resetToKioskHome]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-100">
      <main className="relative w-full h-full overflow-hidden">
        <Suspense
          fallback={
            <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
              <div className="bg-white px-6 py-4 rounded-2xl shadow-xl border border-gray-200/80 flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-[#d9232e] border-t-transparent rounded-full animate-spin" />
                <span className="font-semibold text-sm text-gray-700">
                  Loading Fanshawe Campus Map...
                </span>
              </div>
            </div>
          }
        >
          <MappedinMap />
        </Suspense>

        <SearchPanel />

        {/* Map-Pick Mode Floating Prompt */}
        {mapPickTarget && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-4 py-2.5 rounded-full shadow-2xl border border-slate-700 flex items-center gap-3 text-xs sm:text-sm font-bold animate-fadeIn">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              Tap any room on the map to set{' '}
              {mapPickTarget === 'origin' ? 'Starting Point' : 'Destination'}
            </span>
            <button
              onClick={() => setMapPickTarget(null)}
              className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer transition"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Active Kiosk Badge (bottom-left on desktop) */}
        {kioskLocation && (
          <div className="hidden md:flex fixed bottom-5 left-5 z-20 bg-white/95 backdrop-blur-md border border-red-200 shadow-lg rounded-full px-3.5 py-1.5 items-center gap-2 text-xs font-bold text-gray-800 pointer-events-none">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e1251b]" />
            <span>Kiosk • {getReadableLocationName(kioskLocation, 'You Are Here')}</span>
          </div>
        )}

        {/* Kiosk Inactivity Countdown Banner */}
        {kioskCountdown !== null && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs sm:text-sm font-bold animate-fadeIn">
            <span>Resetting kiosk map in {kioskCountdown}s — touch anywhere to continue</span>
          </div>
        )}

        {/* Polite Status Toast */}
        {toastMessage && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-4 py-2.5 rounded-full shadow-xl text-xs sm:text-sm font-semibold animate-fadeIn pointer-events-none">
            {toastMessage}
          </div>
        )}
      </main>

      <Footer />

      <Suspense fallback={null}>
        <QRCodeModal />
      </Suspense>
    </div>
  );
};

export default App;
