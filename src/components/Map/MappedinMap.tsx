import React, { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Coordinate,
  show3dMap,
  type MapData,
  type MapView,
  type Facade,
  type Floor,
  type FloorStack,
  type TCancellablePromise,
} from '@mappedin/mappedin-js';
import { useMapStore } from '../../store/useMapStore';
import { ZoomControls } from '../UI/ZoomControls';
import {
  applySpaceColors,
  initProgressiveLabeling,
  type ProgressiveLabelingController,
} from '../../utils/mapStyleUtils';
import { syncNavigationFloorAndPathVisibility } from '../../utils/routeUtils';
import { renderRouteWaypointMarkers } from '../../utils/navigationMarkerUtils';
import { loadCampusMapData } from '../../utils/mapDataLoader';

const ANIMATION_DURATION = 150;

export const MappedinMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInitialized = useRef<boolean>(false);

  const {
    setMapData,
    setMapView,
    setLoading,
    setError,
    syncFromMapView,
    setZoomLevel,
    setFloor,
    isLoading,
    error,
    selectedFloorId,
    floors,
  } = useMapStore(
    useShallow((s) => ({
      setMapData: s.setMapData,
      setMapView: s.setMapView,
      setLoading: s.setLoading,
      setError: s.setError,
      syncFromMapView: s.syncFromMapView,
      setZoomLevel: s.setZoomLevel,
      setFloor: s.setFloor,
      isLoading: s.isLoading,
      error: s.error,
      selectedFloorId: s.selectedFloorId,
      floors: s.floors,
    }))
  );

  useEffect(() => {
    let isCancelled = false;
    let mapViewInstance: MapView | null = null;
    let progressiveController: ProgressiveLabelingController | null = null;
    const animationsByFacade = new Map<string, TCancellablePromise<any>>();
    const floorToShowByBuilding = new Map<string, Floor>();
    let elevation = 0;

    function updateFloorsToShow(mapData: MapData) {
      floorToShowByBuilding.clear();
      for (const floorStack of mapData.getByType('floor-stack')) {
        const floor = floorStack.floors.find((f) => f.elevation === elevation);
        if (floor) {
          floorToShowByBuilding.set(floorStack.id, floor);
        }
      }
    }

    function showFloors(building: FloorStack, mapView: MapView) {
      const floorToShow =
        floorToShowByBuilding.get(building.id) ?? building.defaultFloor;
      if (!floorToShow) return;

      for (const floor of building.floors) {
        if (floor.id === floorToShow.id) {
          mapView.updateState(floor, {
            visible: true,
            altitude: 0,
            footprint: {
              visible: false,
            },
          });
        } else {
          mapView.updateState(floor, { visible: false });
        }
      }
    }

    function openFacade(facade: Facade, mapView: MapView) {
      if (animationsByFacade.has(facade.id)) {
        animationsByFacade.get(facade.id)?.cancel();
      }
      showFloors(facade.floorStack, mapView);

      if (mapView.getState(facade)?.opacity === 0) return;

      const animation = mapView.animateState(
        facade,
        { opacity: 0 },
        { duration: ANIMATION_DURATION }
      );
      animationsByFacade.set(facade.id, animation);
      animation.then(() => {
        animationsByFacade.delete(facade.id);
      });
    }

    function closeFacade(facade: Facade, mapView: MapView) {
      if (animationsByFacade.has(facade.id)) {
        animationsByFacade.get(facade.id)?.cancel();
      }

      if (mapView.getState(facade)?.opacity === 1) return;

      const animation = mapView.animateState(
        facade,
        { opacity: 1 },
        { duration: ANIMATION_DURATION }
      );
      animationsByFacade.set(facade.id, animation);
      animation.then(() => {
        animationsByFacade.delete(facade.id);
        facade.floorStack.floors.forEach((floor) => {
          mapView.updateState(floor, { visible: false });
        });
      });
    }

    async function waitForContainer(el: HTMLDivElement, maxWaitMs = 5000): Promise<boolean> {
      const start = Date.now();
      while (Date.now() - start < maxWaitMs) {
        if (isCancelled) return false;
        const rect = el.getBoundingClientRect();
        const w = el.clientWidth || rect.width;
        const h = el.clientHeight || rect.height;
        if (w > 0 && h > 0) return true;
        await new Promise((res) => setTimeout(res, 50));
      }
      const rect = el.getBoundingClientRect();
      const w = el.clientWidth || rect.width;
      const h = el.clientHeight || rect.height;
      return w > 0 && h > 0;
    }

    async function initMap() {
      try {
        setLoading(true);
        setError(null);

        if (!containerRef.current || isCancelled) return;

        const hasSize = await waitForContainer(containerRef.current);
        if (isCancelled) return;
        if (!hasSize && containerRef.current) {
          containerRef.current.style.width = '100%';
          containerRef.current.style.height = '100%';
          containerRef.current.style.minHeight = '300px';
          containerRef.current.style.position = 'relative';
        }

        const data = await loadCampusMapData();
        if (isCancelled || !containerRef.current) return;

        const allFloors = data.getByType('floor') as Floor[];
        const initialGroundFloor = allFloors.find(
          (f) => f.name?.toLowerCase().includes('ground') || f.elevation === 0
        );
        const isMobileViewport =
          typeof window !== 'undefined' && window.innerWidth < 768;

        const view = await show3dMap(containerRef.current, data, {
          pitch: 0,
          bearing: 0,
          initialFloor: initialGroundFloor,
          outdoorView: {
            enabled: true,
            lowDpi: isMobileViewport,
          },
          style: {
            wallTopColor: '#475569',
            outlines: true,
            shading: true,
          },
        });
        if (isCancelled) {
          try {
            view.destroy();
          } catch (e) { }
          return;
        }
        mapViewInstance = view;

        // Lock camera to strict 2D top-down pan & zoom view
        view.Camera.setMinPitch(0);
        view.Camera.setMaxPitch(0);
        view.Camera.set({ pitch: 0, bearing: 0 });
        view.Camera.interactions.set({
          pan: true,
          zoom: true,
          bearingAndPitch: false,
        });

        // 1. Activate and style spaces using predefined COLOR_GROUPS
        applySpaceColors(view, data);

        // 2. Keep all facades open (opacity 0) so dedicated building colors stay visible at all times
        data.getByType('floor-stack').forEach((fs) => {
          showFloors(fs, view);
          if (fs.facade) {
            view.updateState(fs.facade, { opacity: 0 });
          }
        });

        // 3. Initialize Building-First Labels & Progressive Detail Zoom (< 18.5 vs >= 18.5)
        progressiveController = initProgressiveLabeling(
          view,
          data,
          (buildingId) => {
            useMapStore.getState().setBuilding(buildingId);
          },
          Coordinate
        );

        // Sync initial zoom & bearing state
        setZoomLevel(view.Camera.zoomLevel);
        let lastZoom = view.Camera.zoomLevel;
        let lastBearing = view.Camera.bearing ?? 0;

        view.on('camera-change', (transform) => {
          if (isCancelled) return;
          const zoom = transform?.zoomLevel ?? view.Camera.zoomLevel;
          if (Math.abs(zoom - lastZoom) >= 0.25) {
            lastZoom = zoom;
            setZoomLevel(zoom);
          }
          const bearing = transform?.bearing ?? view.Camera.bearing ?? 0;
          if (Math.abs(bearing - lastBearing) >= 2) {
            lastBearing = bearing;
            useMapStore.getState().setCameraBearing(bearing);
          }
        });

        // Set manual floor visibility
        view.manualFloorVisibility = true;

        setMapData(data);
        setMapView(view);

        updateFloorsToShow(data);

        // Facades in view listener
        const facadesInView = new Set<string>();
        view.on('facades-in-view-change', (event) => {
          if (isCancelled) return;
          // Do NOT auto-switch floor during directions navigation or setup
          if (useMapStore.getState().directionsMode !== 'none') return;

          const { facades } = event;
          facadesInView.clear();

          if (facades.length > 0) {
            for (const facade of facades) {
              facadesInView.add(facade.id);
            }
            const primaryFacade = facades[0];
            const primaryFloor =
              floorToShowByBuilding.get(primaryFacade.floorStack.id) ??
              primaryFacade.floorStack.defaultFloor;
            if (primaryFloor && primaryFloor.id !== view.currentFloor?.id) {
              view.setFloor(primaryFloor);
            }
          }
        });

        // Floor change listener
        view.on('floor-change', (event) => {
          if (isCancelled) return;
          const { floor: newFloor } = event;
          elevation = newFloor.elevation;
          updateFloorsToShow(data);

          const { activeDirections, activeRouteSummary, activeStepIndex, directionsMode } =
            useMapStore.getState();

          if (directionsMode !== 'none' && activeDirections) {
            try {
              syncNavigationFloorAndPathVisibility(view, data, newFloor, activeDirections);
              if (activeRouteSummary?.steps?.length) {
                renderRouteWaypointMarkers(
                  view,
                  activeRouteSummary.steps,
                  activeStepIndex,
                  newFloor.id,
                  (pickedIdx) => {
                    const st = useMapStore.getState();
                    if (st.directionsMode === 'setup') {
                      st.setDirectionsMode('navigating');
                    }
                    st.setActiveStepIndex(pickedIdx);
                  }
                );
              }
            } catch (e) {
              console.warn('Failed to sync navigation floor visibility:', e);
            }
          } else {
            // Keep all facades open so building space colors remain permanent during zoom/pan
            data.getByType('floor-stack').forEach((fs) => {
              showFloors(fs, view);
              if (fs.facade) {
                openFacade(fs.facade, view);
              }
            });
          }

          syncFromMapView(newFloor);
        });

        // Sync active navigation step when user clicks a stairs/elevator connection marker on the map
        view.on('navigation-connection-click', (payload) => {
          if (isCancelled) return;
          const state = useMapStore.getState();
          const parsedSteps = state.activeRouteSummary?.steps || [];
          const rawInstructions: any[] = state.activeDirections?.instructions || [];
          if (parsedSteps.length === 0) return;

          const targetFloorId = payload?.toFloor?.id;
          const rawIdx = rawInstructions.findIndex((inst) => inst === payload?.instruction);

          let matchedStepIdx = -1;
          if (rawIdx !== -1) {
            const connStepIdx = parsedSteps.findIndex((s) =>
              s.rawInstructionIndexes.includes(rawIdx)
            );
            if (connStepIdx !== -1) {
              const connStep = parsedSteps[connStepIdx];
              matchedStepIdx =
                connStep?.isFloorChange && connStepIdx + 1 < parsedSteps.length
                  ? connStepIdx + 1
                  : connStepIdx;
            }
          }
          if (matchedStepIdx === -1 && targetFloorId) {
            matchedStepIdx = parsedSteps.findIndex((s) => s.floorId === targetFloorId);
          }

          if (matchedStepIdx !== -1) {
            if (state.directionsMode === 'setup') {
              state.setDirectionsMode('navigating');
            }
            state.setActiveStepIndex(matchedStepIdx);
          }
        });

        // Click listener to select indoor room/space or pick origin/destination on map
        view.on('click', (event) => {
          if (isCancelled) return;
          const storeState = useMapStore.getState();
          // Do not abort active turn-by-turn navigation on stray map room clicks
          if (storeState.directionsMode === 'navigating' && !storeState.mapPickTarget) return;
          const indoorSpaces = (event.spaces || []).filter((s) => {
            const stackName = (
              s.floor?.floorStack?.name ||
              s.floor?.name ||
              s.name ||
              ''
            ).toLowerCase();
            return !stackName.includes('outdoor') && !stackName.includes('grounds');
          });
          if (indoorSpaces.length === 0) return;

          const clickedSpace =
            indoorSpaces.find((s) => s.name || (s as any).locations?.length) ||
            indoorSpaces[0];
          const linkedLocation = (clickedSpace as any).locations?.[0];
          const labelText = event.labels?.[0]?.text;
          const targetItem =
            !clickedSpace.name && linkedLocation?.name ? linkedLocation : clickedSpace;
          const labelOverride =
            !targetItem.name && labelText ? labelText : undefined;

          if (storeState.mapPickTarget) {
            storeState.handleMapRoomPick(targetItem);
            return;
          }

          storeState.selectSearchResult(targetItem, event.coordinate, labelOverride);
        });

        if (!isCancelled) {
          isInitialized.current = true;
        }
      } catch (err: any) {
        if (isCancelled) return;
        console.error('Failed to initialize Mappedin Map:', err);
        setError(err.message || 'Error loading map');
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    initMap();

    return () => {
      isCancelled = true;
      isInitialized.current = false;
      if (progressiveController) {
        try {
          progressiveController.destroy();
        } catch (e) { }
      }
      if (mapViewInstance) {
        try {
          mapViewInstance.destroy();
        } catch (e) { }
      }
    };
  }, [setMapData, setMapView, setLoading, setError, syncFromMapView, setZoomLevel]);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      {isLoading && (
        <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm z-30 flex items-center justify-center">
          <div className="bg-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
            <div className="w-5 h-5 border-3 border-teal-500 border-t-transparent rounded-full animate-spin" />
            <span className="font-semibold text-gray-700">Loading Campus Map...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 bg-red-950/40 backdrop-blur-sm z-30 flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-2xl shadow-2xl max-w-md text-center">
            <h3 className="text-lg font-bold text-red-600 mb-2">Error Loading Map</h3>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-teal-600 text-white font-semibold rounded-xl hover:bg-teal-700 transition"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full"
        style={{ width: '100%', height: '100%', minHeight: '300px' }}
      />
      <ZoomControls />

      {/* Desktop Floating Floor Switcher */}
      {floors.length > 0 && (
        <div className="hidden md:flex absolute top-4 right-4 z-20 max-w-[calc(100vw-430px)] overflow-x-auto no-scrollbar pointer-events-auto bg-white/95 backdrop-blur-md px-2 py-1.5 rounded-2xl shadow-lg border border-gray-200/80 items-center gap-1 animate-fadeIn">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2 select-none flex-shrink-0">
            Floor
          </span>
          {floors.map((floor) => {
            const isSelected = floor.id === selectedFloorId;
            return (
              <button
                key={floor.id}
                onClick={() => setFloor(floor.id)}
                title={`Switch to ${floor.name}`}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${isSelected
                  ? 'bg-[#d9232e] text-white shadow-sm'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`}
              >
                {floor.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};


