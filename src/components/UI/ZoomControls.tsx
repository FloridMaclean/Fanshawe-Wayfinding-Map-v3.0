import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore } from '../../store/useMapStore';
import { CompassIcon, MyLocationIcon } from './Icons';

export const ZoomControls: React.FC = () => {
  const {
    mapView,
    mapData,
    selectedBuildingId,
    directionsMode,
    cameraBearing,
    resetNorth,
    locateUserOnCampus,
  } = useMapStore(
    useShallow((s) => ({
      mapView: s.mapView,
      mapData: s.mapData,
      selectedBuildingId: s.selectedBuildingId,
      directionsMode: s.directionsMode,
      cameraBearing: s.cameraBearing,
      resetNorth: s.resetNorth,
      locateUserOnCampus: s.locateUserOnCampus,
    }))
  );

  const isNavigating = directionsMode === 'navigating';
  const isBottomSheetOpen = directionsMode === 'details' || directionsMode === 'setup';
  const isRotated = Math.abs(cameraBearing) > 2;

  const handleZoomIn = () => {
    if (!mapView) return;
    const currentZoom = mapView.Camera.zoomLevel;
    const maxZoom = mapView.Camera.maxZoomLevel ?? 22;
    const targetZoom = Math.min(currentZoom + 1, maxZoom);
    mapView.Camera.animateTo({ zoomLevel: targetZoom }, { duration: 280 });
  };

  const handleZoomOut = () => {
    if (!mapView) return;
    const currentZoom = mapView.Camera.zoomLevel;
    const minZoom = mapView.Camera.minZoomLevel ?? 0;
    const targetZoom = Math.max(currentZoom - 1, minZoom);
    mapView.Camera.animateTo({ zoomLevel: targetZoom }, { duration: 280 });
  };

  const handleResetView = () => {
    if (!mapView) return;
    const currentStack = mapData
      ?.getByType('floor-stack')
      .find((fs) => fs.id === selectedBuildingId);
    const target =
      currentStack?.defaultFloor || mapView.currentFloor || mapData?.getByType('floor');
    if (target) {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
      mapView.Camera.focusOn(target, {
        pitch: 0,
        bearing: 0,
        padding: { top: 80, right: 80, bottom: 80, left: isDesktop ? 420 : 40 },
        duration: 450,
      } as any);
      resetNorth();
    }
  };

  return (
    <div
      className={`absolute z-20 flex-col bg-white/92 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200/80 p-1 gap-1 transition-all duration-300 ${
        isBottomSheetOpen
          ? 'hidden md:flex md:bottom-6 md:right-6'
          : isNavigating
            ? 'flex bottom-64 right-3 md:bottom-6 md:right-6'
            : 'flex bottom-6 right-3 md:right-6'
      }`}
    >
      {/* Compass / Reset North (shown when bearing is rotated during navigation) */}
      {isRotated && (
        <>
          <button
            onClick={resetNorth}
            disabled={!mapView}
            title="Reset map orientation to North"
            aria-label="Reset orientation to North"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-700 hover:bg-gray-100 active:scale-90 transition-all cursor-pointer"
          >
            <div style={{ transform: `rotate(${-cameraBearing}deg)` }} className="transition-transform duration-150">
              <CompassIcon className="w-5 h-5" />
            </div>
          </button>
          <div className="h-[1px] w-6 bg-gray-200/80 mx-auto" />
        </>
      )}

      <button
        onClick={handleZoomIn}
        disabled={!mapView}
        title="Zoom in"
        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-700 hover:text-[#d9232e] hover:bg-red-50/80 active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
        aria-label="Zoom in"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
        </svg>
      </button>

      <div className="h-[1px] w-6 bg-gray-200/80 mx-auto" />

      <button
        onClick={handleZoomOut}
        disabled={!mapView}
        title="Zoom out"
        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-700 hover:text-[#d9232e] hover:bg-red-50/80 active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
        aria-label="Zoom out"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
        </svg>
      </button>

      <div className="h-[1px] w-6 bg-gray-200/80 mx-auto" />

      <button
        onClick={handleResetView}
        disabled={!mapView}
        title="Center map view"
        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-700 hover:text-[#d9232e] hover:bg-red-50/80 active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
        aria-label="Center map view"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="3" strokeWidth={2.2} />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 2v3m0 14v3M2 12h3m14 0h3" />
        </svg>
      </button>

      <div className="h-[1px] w-6 bg-gray-200/80 mx-auto" />

      <button
        onClick={locateUserOnCampus}
        disabled={!mapView}
        title="Use my GPS location on campus"
        aria-label="Use my GPS location"
        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-700 hover:text-blue-600 hover:bg-blue-50/80 active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
      >
        <MyLocationIcon className="w-4 h-4" />
      </button>
    </div>
  );
};
