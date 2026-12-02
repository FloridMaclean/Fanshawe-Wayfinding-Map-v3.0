import React, { useRef, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore } from '../../store/useMapStore';
import { BuildingFloorSelect } from './BuildingFloorSelect';
import { SearchResults } from './SearchResults';
import { LocationDetailsPanel } from './LocationDetailsPanel';
import { DirectionsSetupPanel } from './DirectionsSetupPanel';
import { NavigationStepsPanel } from './NavigationStepsPanel';
import { MobileFloorSwitcher } from './MobileFloorSwitcher';
import {
  SearchIcon,
  WashroomIcon,
  ParkingIcon,
  UtensilsIcon,
  ElevatorIcon,
  StudentServicesIcon,
  BusStopIcon,
  BuildingIcon,
  ClearIcon,
} from './Icons';

export const SearchPanel: React.FC = () => {
  const {
    isCollapsed,
    toggleCollapsed,
    searchQuery,
    activeCategoryFilter,
    searchResults,
    isSearchFocused,
    setSearchQuery,
    toggleCategoryFilter,
    setSearchFocused,
    selectSearchResult,
    directionsMode,
    selectedBuildingId,
    mapPickTarget,
  } = useMapStore(
    useShallow((s) => ({
      isCollapsed: s.isCollapsed,
      toggleCollapsed: s.toggleCollapsed,
      searchQuery: s.searchQuery,
      activeCategoryFilter: s.activeCategoryFilter,
      searchResults: s.searchResults,
      isSearchFocused: s.isSearchFocused,
      setSearchQuery: s.setSearchQuery,
      toggleCategoryFilter: s.toggleCategoryFilter,
      setSearchFocused: s.setSearchFocused,
      selectSearchResult: s.selectSearchResult,
      directionsMode: s.directionsMode,
      selectedBuildingId: s.selectedBuildingId,
      mapPickTarget: s.mapPickTarget,
    }))
  );

  const panelRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [showMobileSelectors, setShowMobileSelectors] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [searchQuery, isSearchFocused]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [setSearchFocused]);

  const quickFilters = [
    { label: 'Washrooms', query: 'Washroom', icon: WashroomIcon },
    { label: 'Dining', query: 'Cafe', icon: UtensilsIcon },
    { label: 'Elevators', query: 'Elevator', icon: ElevatorIcon },
    { label: 'Parking', query: 'Parking', icon: ParkingIcon },
    { label: 'Transit', query: 'Bus', icon: BusStopIcon },
    { label: 'Services', query: 'Service', icon: StudentServicesIcon },
  ];

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const visibleResults = searchResults.slice(0, 50);
    if (!isSearchFocused || visibleResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < visibleResults.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : visibleResults.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = visibleResults[highlightedIndex >= 0 ? highlightedIndex : 0];
      if (chosen) {
        selectSearchResult(chosen);
        (e.target as HTMLInputElement).blur();
      }
    }
  };

  const isNavigating = directionsMode === 'navigating';

  // 1. Mobile Navigation: single dedicated mount
  if (isNavigating && isMobile) {
    return <NavigationStepsPanel />;
  }

  // 2. Mobile Bottom Sheet for Location Details & Route Setup
  if (isMobile && (directionsMode === 'details' || directionsMode === 'setup')) {
    return (
      <>
        <MobileFloorSwitcher
          className={`fixed right-3 z-20 ${mapPickTarget ? 'top-16' : 'top-4'}`}
        />
        <div
          ref={panelRef}
          className="fixed bottom-3 left-3 right-3 z-30 max-h-[70vh] overflow-y-auto bg-white/98 backdrop-blur-md rounded-[28px] p-4 shadow-2xl border border-gray-200/80 pointer-events-auto animate-scaleUp"
        >
          <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
          {directionsMode === 'details' ? <LocationDetailsPanel /> : <DirectionsSetupPanel />}
        </div>
      </>
    );
  }

  // 3. Mobile Compact Top Bar + Expandable Filters for Default Browse Mode
  if (isMobile) {
    return (
      <div className="fixed top-3 left-3 right-3 z-30 pointer-events-none flex flex-col gap-2.5">
        <div
          ref={panelRef}
          className="pointer-events-auto bg-white/96 backdrop-blur-md rounded-3xl p-3 shadow-xl border border-gray-200/80 flex flex-col gap-2.5 relative"
        >
          {/* Compact Brand + Search Row */}
          <div className="flex flex-col gap-2">
            <div className="w-full flex justify-center pt-0.5">
              <img
                src="https://www.fanshawec.ca/themes/custom/de_theme/logo.png"
                alt="Fanshawe College Logo"
                className="h-6 object-contain select-none"
              />
            </div>
            <div className="flex items-center gap-2">
            <div className="relative flex items-center flex-1 bg-[#f0f0f2] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#d9232e]/25 focus-within:border-[#d9232e] border border-transparent rounded-full transition-all">
              <SearchIcon className="w-4 h-4 text-gray-500 ml-3 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search rooms, food, washrooms..."
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={handleInputKeyDown}
                onChange={(e) => {
                  setSearchFocused(true);
                  setSearchQuery(e.target.value);
                }}
                className="w-full py-2 pl-2 pr-7 text-[13px] font-medium text-gray-800 placeholder-gray-500 bg-transparent border-none outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSearchFocused(false);
                  }}
                  className="absolute right-2.5 text-gray-400 hover:text-gray-700 cursor-pointer p-1"
                  title="Clear search"
                >
                  <ClearIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowMobileSelectors((v) => !v)}
              title="Select Building & Floor"
              className={`p-2 rounded-full border transition cursor-pointer flex-shrink-0 ${
                showMobileSelectors || selectedBuildingId
                  ? 'bg-red-50 border-red-200 text-[#d9232e]'
                  : 'bg-gray-100 border-gray-200 text-gray-600'
              }`}
            >
              <BuildingIcon className="w-4 h-4" />
            </button>
            </div>
          </div>

          {/* Horizontal Quick-Filter Strip on Mobile */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {quickFilters.map((filter) => {
              const IconComp = filter.icon;
              const isActive =
                activeCategoryFilter?.toLowerCase() === filter.query.toLowerCase();
              return (
                <button
                  key={filter.query}
                  onClick={() => toggleCategoryFilter(filter.query)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-full transition-all border cursor-pointer flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
                    isActive
                      ? 'bg-[#d9232e] text-white border-[#d9232e] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <IconComp className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-gray-500'}`} />
                  <span>{filter.label}</span>
                </button>
              );
            })}
          </div>

          {/* Collapsible Building & Floor Selectors on Mobile */}
          {showMobileSelectors && (
            <div className="pt-1 border-t border-gray-100 animate-fadeIn">
              <BuildingFloorSelect />
            </div>
          )}

          <SearchResults highlightedIndex={highlightedIndex} />
        </div>

        {/* Floor Switcher flows directly below the top bar so they never overlap */}
        {!isSearchFocused && <MobileFloorSwitcher className="self-end" />}
      </div>
    );
  }

  // 4. Desktop Floating Sidebar Card with External Collapse Tab
  return (
    <div className="absolute top-4 left-4 z-30 pointer-events-none block">
      <div
        ref={panelRef}
        className={`pointer-events-auto relative transition-all duration-300 ease-in-out ${
          isCollapsed
            ? 'bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-gray-200/90 p-1.5 flex items-center gap-2'
            : 'w-[360px] p-4 bg-white/96 backdrop-blur-md rounded-3xl shadow-xl border border-gray-200/80 flex flex-col gap-3.5 overflow-visible'
        }`}
      >
        {isCollapsed ? (
          <button
            onClick={toggleCollapsed}
            title="Expand wayfinding sidebar"
            className="px-3 py-2 rounded-xl hover:bg-gray-100 flex items-center gap-2.5 text-xs font-bold text-gray-800 cursor-pointer transition"
          >
            <img
              src="https://www.fanshawec.ca/themes/custom/de_theme/logo.png"
              alt="Fanshawe College Logo"
              className="h-5 object-contain select-none"
            />
            {isNavigating && <span>Route Active</span>}
            <span className="text-gray-400 font-extrabold text-sm">»</span>
          </button>
        ) : (
          <>
            {/* External Side-Tab Collapse Button (zero overlap with inner panel headers) */}
            <button
              onClick={toggleCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="absolute -right-7 top-6 w-7 h-12 rounded-r-xl bg-white/95 hover:bg-gray-50 border border-l-0 border-gray-200/90 shadow-md flex items-center justify-center text-gray-500 hover:text-gray-900 font-extrabold text-sm cursor-pointer transition z-20"
            >
              «
            </button>

            {directionsMode === 'details' ? (
              <LocationDetailsPanel />
            ) : directionsMode === 'setup' ? (
              <DirectionsSetupPanel />
            ) : directionsMode === 'navigating' ? (
              <NavigationStepsPanel />
            ) : (
              <>
                {/* Official Fanshawe College Logo Header */}
                <div className="w-full flex justify-center pt-0.5 pb-1">
                  <img
                    src="https://www.fanshawec.ca/themes/custom/de_theme/logo.png"
                    alt="Fanshawe Logo"
                    className="h-8 object-contain select-none"
                  />
                </div>

                {/* Building & Floor Selection */}
                <BuildingFloorSelect />

                {/* Search Input & Quick Category Chips */}
                <div className="relative w-full flex flex-col gap-3 pt-0.5">
                  <div className="relative flex items-center w-full bg-[#f0f0f2] hover:bg-[#eaeaea] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#d9232e]/25 focus-within:border-[#d9232e] border border-transparent rounded-full transition-all">
                    <SearchIcon className="w-4 h-4 text-gray-500 ml-4 flex-shrink-0" />
                    <input
                      type="text"
                      placeholder="Search rooms, washrooms, cafes..."
                      value={searchQuery}
                      onFocus={() => setSearchFocused(true)}
                      onKeyDown={handleInputKeyDown}
                      onChange={(e) => {
                        setSearchFocused(true);
                        setSearchQuery(e.target.value);
                      }}
                      className="w-full py-2.5 pl-2.5 pr-8 text-[13px] font-medium text-gray-800 placeholder-gray-500 bg-transparent border-none outline-none"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setSearchFocused(false);
                        }}
                        className="absolute right-3 text-gray-400 hover:text-gray-700 cursor-pointer p-1"
                        title="Clear search"
                      >
                        <ClearIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* 2-Column Clean Category Filter Chips */}
                  <div className="grid grid-cols-2 gap-2 w-full">
                    {quickFilters.map((filter) => {
                      const IconComp = filter.icon;
                      const isActive =
                        activeCategoryFilter?.toLowerCase() === filter.query.toLowerCase();
                      return (
                        <button
                          key={filter.query}
                          onClick={() => toggleCategoryFilter(filter.query)}
                          className={`px-3 py-2 text-[13px] font-semibold rounded-2xl transition-all border cursor-pointer flex items-center gap-2 text-left w-full shadow-2xs ${
                            isActive
                              ? 'bg-red-50 text-[#b91c1c] border-[#d9232e]/60 shadow-xs'
                              : 'bg-white text-gray-700 border-gray-200/90 hover:bg-gray-50 hover:border-gray-300'
                          }`}
                        >
                          <IconComp
                            className={`w-4 h-4 flex-shrink-0 ${
                              isActive ? 'text-[#d9232e]' : 'text-gray-500'
                            }`}
                          />
                          <span className="truncate">{filter.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <SearchResults highlightedIndex={highlightedIndex} />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
