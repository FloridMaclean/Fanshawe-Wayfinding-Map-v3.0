import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore, filterAndSortSearchEntries } from '../../store/useMapStore';
import { getReadableLocationName } from '../../utils/searchMarkerUtils';
import {
  ArrowLeftIcon,
  FrameLocationIcon,
  SwapArrowsIcon,
  WheelchairIcon,
  WalkingIcon,
  ElevatorIcon,
  StairsIcon,
  BuildingIcon,
} from './Icons';

export const DirectionsSetupPanel: React.FC = () => {
  const {
    originLocation,
    destinationLocation,
    isAccessiblePath,
    isCalculatingDirections,
    activeDirections,
    activeRouteSummary,
    searchItems,
    selectedBuildingId,
    setOriginLocation,
    setDestinationLocation,
    setDirectionsMode,
    setIsAccessiblePath,
    swapOriginAndDestination,
  } = useMapStore(
    useShallow((s) => ({
      originLocation: s.originLocation,
      destinationLocation: s.destinationLocation,
      isAccessiblePath: s.isAccessiblePath,
      isCalculatingDirections: s.isCalculatingDirections,
      activeDirections: s.activeDirections,
      activeRouteSummary: s.activeRouteSummary,
      searchItems: s.searchItems,
      selectedBuildingId: s.selectedBuildingId,
      setOriginLocation: s.setOriginLocation,
      setDestinationLocation: s.setDestinationLocation,
      setDirectionsMode: s.setDirectionsMode,
      setIsAccessiblePath: s.setIsAccessiblePath,
      swapOriginAndDestination: s.swapOriginAndDestination,
    }))
  );

  // Automatically focus the empty starting-point (or destination) input cleanly
  const [isEditingOrigin, setIsEditingOrigin] = useState(() => !originLocation);
  const [isEditingDest, setIsEditingDest] = useState(
    () => Boolean(originLocation && !destinationLocation)
  );
  const [originFilter, setOriginFilter] = useState('');
  const [destFilter, setDestFilter] = useState('');
  const [originHighlightIdx, setOriginHighlightIdx] = useState(0);
  const [destHighlightIdx, setDestHighlightIdx] = useState(0);

  const setupRef = useRef<HTMLDivElement>(null);
  const originInputRef = useRef<HTMLInputElement>(null);
  const destInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!originLocation) {
      setIsEditingDest(false);
      setIsEditingOrigin(true);
      setTimeout(() => originInputRef.current?.focus(), 40);
    } else if (!destinationLocation) {
      setIsEditingOrigin(false);
      setIsEditingDest(true);
      setTimeout(() => destInputRef.current?.focus(), 40);
    }
  }, [originLocation, destinationLocation]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (setupRef.current && !setupRef.current.contains(event.target as Node)) {
        setIsEditingOrigin(false);
        setIsEditingDest(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const originName = originLocation
    ? getReadableLocationName(originLocation, 'Starting point')
    : 'Choose starting point';

  const destName = destinationLocation
    ? getReadableLocationName(destinationLocation, 'Destination')
    : 'Choose destination';

  const distMeters = activeRouteSummary?.totalDistanceMeters ?? activeDirections?.distance;
  const formattedDist =
    activeRouteSummary?.formattedDistance ??
    (typeof distMeters === 'number'
      ? distMeters < 1000
        ? `${Math.round(distMeters)} m`
        : `${(distMeters / 1000).toFixed(1)} km`
      : null);
  const totalMinutes =
    activeRouteSummary?.estimatedMinutes ??
    (typeof distMeters === 'number' ? Math.max(1, Math.round(distMeters / 75)) : null);

  const filteredOriginItems = useMemo(
    () =>
      filterAndSortSearchEntries(searchItems, originFilter, selectedBuildingId).filter(
        (e) => !destinationLocation || e.item.id !== destinationLocation.id
      ),
    [searchItems, originFilter, selectedBuildingId, destinationLocation]
  );

  const filteredDestItems = useMemo(
    () =>
      filterAndSortSearchEntries(searchItems, destFilter, selectedBuildingId).filter(
        (e) => !originLocation || e.item.id !== originLocation.id
      ),
    [searchItems, destFilter, selectedBuildingId, originLocation]
  );

  useEffect(() => {
    setOriginHighlightIdx(0);
  }, [originFilter]);

  useEffect(() => {
    setDestHighlightIdx(0);
  }, [destFilter]);

  const needsOrigin = !originLocation;
  const needsDest = Boolean(originLocation && !destinationLocation);

  return (
    <div ref={setupRef} className="flex flex-col w-full text-gray-900 animate-fadeIn">
      {/* Top Header */}
      <div className="flex items-center justify-between w-full pb-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() =>
              setDirectionsMode(destinationLocation || originLocation ? 'details' : 'none')
            }
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-700 transition cursor-pointer"
            title="Back"
          >
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">Directions</h2>
        </div>
      </div>

      {/* Origin & Destination Inputs Container */}
      <div className="relative w-full flex flex-col gap-2.5 mt-0.5">
        {/* Origin input box */}
        <div className="relative w-full">
          <div
            className={`w-full transition-colors rounded-2xl px-3.5 py-2.5 flex items-center gap-3 border pr-12 ${
              needsOrigin
                ? 'bg-white border-blue-500 ring-2 ring-blue-500/20'
                : 'bg-[#f2f2f4] hover:bg-[#eaeaea] border-transparent focus-within:border-blue-500 focus-within:bg-white'
            }`}
          >
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-blue-100" />
              <div className="p-1 rounded-lg bg-gray-200/80 text-gray-700">
                <FrameLocationIcon className="w-4 h-4" />
              </div>
            </div>

            {isEditingOrigin ? (
              <input
                ref={originInputRef}
                type="text"
                autoFocus
                value={originFilter}
                onChange={(e) => setOriginFilter(e.target.value)}
                onKeyDown={(e) => {
                  const visible = filteredOriginItems.slice(0, 30);
                  if (e.key === 'ArrowDown' && visible.length > 0) {
                    e.preventDefault();
                    setOriginHighlightIdx((p) => (p < visible.length - 1 ? p + 1 : 0));
                  } else if (e.key === 'ArrowUp' && visible.length > 0) {
                    e.preventDefault();
                    setOriginHighlightIdx((p) => (p > 0 ? p - 1 : visible.length - 1));
                  } else if (e.key === 'Enter' && visible.length > 0) {
                    e.preventDefault();
                    const picked = visible[originHighlightIdx] || visible[0];
                    if (picked) {
                      setOriginLocation(picked.item);
                      setOriginFilter('');
                      setIsEditingOrigin(false);
                    }
                  }
                }}
                placeholder="Choose starting point..."
                className="w-full bg-transparent text-sm font-semibold text-gray-900 placeholder-gray-400 outline-none"
              />
            ) : (
              <button
                onClick={() => {
                  setOriginFilter('');
                  setIsEditingDest(false);
                  setIsEditingOrigin(true);
                }}
                className={`flex-1 text-left font-semibold text-sm truncate cursor-pointer ${
                  originLocation ? 'text-gray-900' : 'text-gray-400'
                }`}
              >
                {originName}
              </button>
            )}
          </div>

          {/* Autocomplete list for origin */}
          {isEditingOrigin && (
            <div className="absolute top-full -left-2 -right-2 mt-2 max-h-[50vh] overflow-y-auto bg-white rounded-3xl border border-gray-200 shadow-2xl z-50 divide-y divide-gray-100 ring-1 ring-black/10 animate-fadeIn">
              {filteredOriginItems.length === 0 ? (
                <div className="p-4 text-center text-xs font-semibold text-gray-500">
                  No matching locations found
                </div>
              ) : (
                filteredOriginItems.slice(0, 30).map((entry, idx) => (
                  <button
                    key={entry.item.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setOriginLocation(entry.item);
                      setOriginFilter('');
                      setIsEditingOrigin(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-bold text-gray-900 flex justify-between items-center gap-2 transition cursor-pointer ${
                      idx === originHighlightIdx ? 'bg-blue-50/90' : 'hover:bg-blue-50/70'
                    }`}
                  >
                    <span className="truncate">{entry.roomName}</span>
                    {(entry.buildingName || entry.floorName) && (
                      <span className="text-[11px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-md border border-gray-200 flex-shrink-0">
                        {[entry.buildingName, entry.floorName].filter(Boolean).join(' • ')}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Destination input box */}
        <div className="relative w-full">
          <div
            className={`w-full transition-colors rounded-2xl px-3.5 py-2.5 flex items-center gap-3 border pr-12 ${
              needsDest
                ? 'bg-white border-blue-500 ring-2 ring-blue-500/20'
                : 'bg-[#f2f2f4] hover:bg-[#eaeaea] border-transparent focus-within:border-blue-500 focus-within:bg-white'
            }`}
          >
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-red-100" />
              <div className="p-1 rounded-lg bg-gray-200/80 text-gray-700">
                <FrameLocationIcon className="w-4 h-4" />
              </div>
            </div>

            {isEditingDest ? (
              <input
                ref={destInputRef}
                type="text"
                autoFocus
                value={destFilter}
                onChange={(e) => setDestFilter(e.target.value)}
                onKeyDown={(e) => {
                  const visible = filteredDestItems.slice(0, 30);
                  if (e.key === 'ArrowDown' && visible.length > 0) {
                    e.preventDefault();
                    setDestHighlightIdx((p) => (p < visible.length - 1 ? p + 1 : 0));
                  } else if (e.key === 'ArrowUp' && visible.length > 0) {
                    e.preventDefault();
                    setDestHighlightIdx((p) => (p > 0 ? p - 1 : visible.length - 1));
                  } else if (e.key === 'Enter' && visible.length > 0) {
                    e.preventDefault();
                    const picked = visible[destHighlightIdx] || visible[0];
                    if (picked) {
                      setDestinationLocation(picked.item);
                      setDestFilter('');
                      setIsEditingDest(false);
                    }
                  }
                }}
                placeholder="Choose destination..."
                className="w-full bg-transparent text-sm font-semibold text-gray-900 placeholder-gray-400 outline-none"
              />
            ) : (
              <button
                onClick={() => {
                  setDestFilter('');
                  setIsEditingOrigin(false);
                  setIsEditingDest(true);
                }}
                className={`flex-1 text-left font-semibold text-sm truncate cursor-pointer ${
                  destinationLocation ? 'text-gray-900' : 'text-gray-400'
                }`}
              >
                {destName}
              </button>
            )}
          </div>

          {/* Autocomplete list for destination */}
          {isEditingDest && (
            <div className="absolute top-full -left-2 -right-2 mt-2 max-h-[50vh] overflow-y-auto bg-white rounded-3xl border border-gray-200 shadow-2xl z-50 divide-y divide-gray-100 ring-1 ring-black/10 animate-fadeIn">
              {filteredDestItems.length === 0 ? (
                <div className="p-4 text-center text-xs font-semibold text-gray-500">
                  No matching locations found
                </div>
              ) : (
                filteredDestItems.slice(0, 30).map((entry, idx) => (
                  <button
                    key={entry.item.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setDestinationLocation(entry.item);
                      setDestFilter('');
                      setIsEditingDest(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-bold text-gray-900 flex justify-between items-center gap-2 transition cursor-pointer ${
                      idx === destHighlightIdx ? 'bg-blue-50/90' : 'hover:bg-blue-50/70'
                    }`}
                  >
                    <span className="truncate">{entry.roomName}</span>
                    {(entry.buildingName || entry.floorName) && (
                      <span className="text-[11px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-md border border-gray-200 flex-shrink-0">
                        {[entry.buildingName, entry.floorName].filter(Boolean).join(' • ')}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Swap button floating on the right side */}
        <button
          onClick={swapOriginAndDestination}
          disabled={!originLocation && !destinationLocation}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center text-gray-600 hover:bg-gray-50 active:scale-95 disabled:opacity-40 transition cursor-pointer z-10"
          title="Swap origin and destination"
        >
          <SwapArrowsIcon className="w-4 h-4" />
        </button>
      </div>

      <hr className="border-gray-100 my-3.5" />

      {/* Route Options Section */}
      <div className="flex items-center justify-between w-full">
        <div className="flex flex-col">
          <span className="text-sm font-bold text-gray-900">Accessible Route</span>
          <span className="text-[11px] text-gray-500 font-medium">
            {isAccessiblePath ? 'Elevators & ramps only (no stairs)' : 'Fastest indoor path'}
          </span>
        </div>

        <button
          onClick={() => setIsAccessiblePath(!isAccessiblePath)}
          className={`relative inline-flex items-center h-8 rounded-full w-14 transition-colors cursor-pointer p-0.5 border flex-shrink-0 ${
            isAccessiblePath
              ? 'bg-blue-600 border-blue-600 justify-end'
              : 'bg-gray-200 border-gray-300 justify-start'
          }`}
          title={isAccessiblePath ? 'Accessible route enabled' : 'Toggle accessible route'}
          aria-pressed={isAccessiblePath}
        >
          <span className="w-7 h-7 rounded-full bg-white shadow-md flex items-center justify-center text-gray-700 transition-transform">
            <WheelchairIcon
              className={`w-4 h-4 ${isAccessiblePath ? 'text-blue-600' : 'text-gray-500'}`}
            />
          </span>
        </button>
      </div>

      {/* Route Summary Box */}
      <div className="mt-4 w-full bg-white border border-gray-200/90 rounded-3xl p-3.5 shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0">
              <WalkingIcon className="w-5 h-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight">
                {needsOrigin
                  ? 'Choose starting point'
                  : needsDest
                  ? 'Choose destination'
                  : isCalculatingDirections
                  ? 'Calculating route...'
                  : totalMinutes !== null
                  ? `${totalMinutes} ${totalMinutes === 1 ? 'min' : 'mins'}`
                  : 'No route available'}
              </span>
              <span className="text-xs text-gray-500 font-medium truncate">
                {needsOrigin
                  ? `To ${destName}`
                  : needsDest
                  ? `From ${originName}`
                  : `${formattedDist ? `${formattedDist} • ` : ''}To ${destName}`}
              </span>
            </div>
          </div>

          <button
            onClick={() => setDirectionsMode('navigating')}
            disabled={!originLocation || !destinationLocation || isCalculatingDirections || !activeDirections}
            className="px-6 py-2.5 bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-full font-bold text-sm shadow-md shadow-blue-500/20 active:scale-95 transition cursor-pointer flex-shrink-0"
          >
            Start
          </button>
        </div>

        {/* Multi-building & Multi-level Journey Preview Badges */}
        {originLocation && destinationLocation && activeRouteSummary && !isCalculatingDirections && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700">
              <BuildingIcon className="w-3 h-3 text-slate-500" />
              {activeRouteSummary.buildingsVisited.length > 1
                ? activeRouteSummary.buildingsVisited.join(' → ')
                : activeRouteSummary.buildingsVisited[0]
                ? `Bldg ${activeRouteSummary.buildingsVisited[0]}`
                : 'Campus'}
            </span>

            {activeRouteSummary.floorChangeCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/70">
                {activeRouteSummary.usesElevator ? (
                  <ElevatorIcon className="w-3 h-3 text-amber-700" />
                ) : (
                  <StairsIcon className="w-3 h-3 text-amber-700" />
                )}
                {activeRouteSummary.floorChangeCount}{' '}
                {activeRouteSummary.floorChangeCount === 1 ? 'level change' : 'level changes'}
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                Same floor
              </span>
            )}

            {activeRouteSummary.goesOutdoors && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200/70">
                Outdoor walkway
              </span>
            )}

            {activeRouteSummary.usesStairs && !isAccessiblePath && (
              <button
                onClick={() => setIsAccessiblePath(true)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 transition cursor-pointer"
                title="Recalculate using elevators instead of stairs"
              >
                <WheelchairIcon className="w-3 h-3" />
                <span>Avoid stairs</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
