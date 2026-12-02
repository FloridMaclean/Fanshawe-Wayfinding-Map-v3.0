import React, { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore, computeApproxDistanceMeters } from '../../store/useMapStore';
import { extractFloorFromItem } from '../../utils/routeUtils';
import {
  WashroomIcon,
  WheelchairIcon,
  ElevatorIcon,
  StairsIcon,
  UtensilsIcon,
  WaterIcon,
  RoomIcon,
  ParkingIcon,
  BusStopIcon,
  BikeParkingIcon,
  StudentServicesIcon,
  LocationPinIcon,
  ClearIcon,
  SearchIcon,
} from './Icons';

export function getItemCategoryInfo(item: any): {
  icon: React.FC<{ className?: string }>;
  label: string;
  colorClass: string;
} {
  const name = (item?.name || item?.displayName || item?.title || '').toLowerCase();
  const type = (item?.type || '').toLowerCase();

  if (
    name.includes('accessible') &&
    (name.includes('washroom') || name.includes('restroom') || name.includes('shower'))
  ) {
    return {
      icon: WheelchairIcon,
      label: 'Accessible Washroom',
      colorClass: 'bg-sky-100 text-sky-900 border-sky-300',
    };
  }
  if (
    name.includes('washroom') ||
    name.includes('restroom') ||
    name.includes('toilet') ||
    name.includes('bathroom')
  ) {
    return {
      icon: WashroomIcon,
      label: 'Washroom',
      colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    };
  }
  if (name.includes('elevator') || name.includes('lift')) {
    return {
      icon: ElevatorIcon,
      label: 'Elevator',
      colorClass: 'bg-blue-100 text-blue-900 border-blue-300',
    };
  }
  if (name.includes('stairs') || name.includes('stairwell')) {
    return {
      icon: StairsIcon,
      label: 'Stairs',
      colorClass: 'bg-amber-100 text-amber-900 border-amber-300',
    };
  }
  if (
    name.includes('cafe') ||
    name.includes('food') ||
    name.includes('dining') ||
    name.includes('tim hortons') ||
    name.includes('starbucks') ||
    name.includes('subway') ||
    name.includes('oasis')
  ) {
    return {
      icon: UtensilsIcon,
      label: 'Dining & Cafe',
      colorClass: 'bg-orange-100 text-orange-900 border-orange-300',
    };
  }
  if (name.includes('bus') || name.includes('transit') || name.includes('ltc')) {
    return {
      icon: BusStopIcon,
      label: 'Bus Stop',
      colorClass: 'bg-red-100 text-red-900 border-red-300',
    };
  }
  if (name.includes('bike') || name.includes('bicycle')) {
    return {
      icon: BikeParkingIcon,
      label: 'Bike Parking',
      colorClass: 'bg-lime-100 text-lime-900 border-lime-300',
    };
  }
  if (name.includes('parking') || name.includes('lot ')) {
    return {
      icon: ParkingIcon,
      label: 'Parking',
      colorClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    };
  }
  if (name.includes('water') || name.includes('fountain') || name.includes('refill')) {
    return {
      icon: WaterIcon,
      label: 'Water Station',
      colorClass: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    };
  }
  if (
    name.includes('service') ||
    name.includes('registrar') ||
    name.includes('advising') ||
    name.includes('security') ||
    name.includes('information') ||
    name.includes('career')
  ) {
    return {
      icon: StudentServicesIcon,
      label: 'Student Services',
      colorClass: 'bg-purple-100 text-purple-900 border-purple-300',
    };
  }
  if (
    name.match(/\b[a-z]{1,2}\d{3,4}[a-z]?\b/) ||
    name.includes('room') ||
    name.includes('lab') ||
    name.includes('office') ||
    name.includes('classroom') ||
    type === 'room'
  ) {
    return {
      icon: RoomIcon,
      label: 'Room / Lab',
      colorClass: 'bg-slate-100 text-slate-800 border-slate-300',
    };
  }
  return {
    icon: LocationPinIcon,
    label: 'Campus Space',
    colorClass: 'bg-gray-100 text-gray-800 border-gray-300',
  };
}

interface SearchResultsProps {
  highlightedIndex?: number;
}

export const SearchResults: React.FC<SearchResultsProps> = ({ highlightedIndex = -1 }) => {
  const {
    searchResults,
    isSearchFocused,
    searchQuery,
    recentSearches,
    kioskLocation,
    selectedLocation,
    originLocation,
    selectedFloorId,
    selectSearchResult,
    setSearchQuery,
    clearRecentSearches,
    setSearchFocused,
  } = useMapStore(
    useShallow((s) => ({
      searchResults: s.searchResults,
      isSearchFocused: s.isSearchFocused,
      searchQuery: s.searchQuery,
      recentSearches: s.recentSearches,
      kioskLocation: s.kioskLocation,
      selectedLocation: s.selectedLocation,
      originLocation: s.originLocation,
      selectedFloorId: s.selectedFloorId,
      selectSearchResult: s.selectSearchResult,
      setSearchQuery: s.setSearchQuery,
      clearRecentSearches: s.clearRecentSearches,
      setSearchFocused: s.setSearchFocused,
    }))
  );

  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (highlightedIndex >= 0) {
      rowRefs.current[highlightedIndex]?.scrollIntoView({
        block: 'nearest',
      });
    }
  }, [highlightedIndex]);

  if (!isSearchFocused) return null;

  const refItem = kioskLocation || selectedLocation || originLocation;
  const refFloorId = extractFloorFromItem(refItem)?.id || selectedFloorId;

  return (
    <div
      onMouseDown={(e) => e.preventDefault()}
      className="absolute top-full -left-1 -right-1 mt-2 max-h-[62vh] overflow-y-auto bg-white border border-gray-200 rounded-3xl shadow-2xl z-50 divide-y divide-gray-100 flex flex-col ring-1 ring-black/10 animate-fadeIn"
    >
      {/* Recent Searches Strip when input is empty */}
      {!searchQuery.trim() && recentSearches.length > 0 && (
        <div className="px-4 py-2.5 bg-slate-50/90 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
            <span>Recent Searches</span>
            <button
              onClick={clearRecentSearches}
              className="text-gray-400 hover:text-gray-700 cursor-pointer font-bold"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentSearches.map((term) => (
              <button
                key={term}
                onClick={() => setSearchQuery(term)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gray-200 hover:border-[#d9232e]/50 text-xs font-semibold text-gray-800 cursor-pointer transition shadow-2xs"
              >
                <SearchIcon className="w-3 h-3 text-gray-400" />
                <span className="truncate max-w-[140px]">{term}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sticky Header bar */}
      <div className="sticky top-0 bg-gray-100/95 backdrop-blur-sm px-4 py-2 border-b border-gray-200 flex items-center justify-between text-[11px] font-extrabold text-gray-700 uppercase tracking-wider z-10">
        <span>
          {searchQuery.trim()
            ? `Found ${searchResults.length} location${searchResults.length === 1 ? '' : 's'}`
            : `Campus Directory (${searchResults.length})`}
        </span>
        <button
          onClick={() => setSearchFocused(false)}
          className="p-1 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors cursor-pointer flex items-center justify-center"
          title="Close list"
          aria-label="Close location list"
        >
          <ClearIcon className="w-4 h-4" />
        </button>
      </div>

      {searchResults.length === 0 ? (
        <div className="p-6 text-center flex flex-col items-center gap-1">
          <span className="text-xs font-bold text-gray-700">No matching locations found</span>
          <span className="text-[11px] text-gray-500">
            Try a room code (e.g. B2010), building letter, or amenity like Washroom
          </span>
        </div>
      ) : (
        searchResults.slice(0, 50).map((item, index) => {
          const title =
            item.name || item.displayName || item.title || item.externalId || 'Unnamed Location';
          const floor = extractFloorFromItem(item);
          const buildingName = floor?.floorStack?.name;
          const floorName = floor?.name;
          const category = getItemCategoryInfo(item);
          const CategoryIcon = category.icon;
          const isKeyboardSelected = index === highlightedIndex;

          const approxMeters = refItem ? computeApproxDistanceMeters(refItem, item) : null;
          const isSameFloor = Boolean(refFloorId && floor?.id === refFloorId);

          return (
            <button
              key={item.id || index}
              ref={(el) => {
                rowRefs.current[index] = el;
              }}
              onClick={() => selectSearchResult(item)}
              className={`w-full text-left px-4 py-2.5 transition-colors flex items-center gap-3 group cursor-pointer ${
                isKeyboardSelected
                  ? 'bg-red-50/90'
                  : 'hover:bg-red-50/60 active:bg-red-100/60'
              }`}
            >
              <span
                className={`p-2 rounded-xl transition-colors flex-shrink-0 ${
                  isKeyboardSelected
                    ? 'bg-[#d9232e] text-white'
                    : 'bg-gray-100 text-gray-700 group-hover:bg-[#d9232e] group-hover:text-white'
                }`}
              >
                <CategoryIcon className="w-4 h-4" />
              </span>
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs sm:text-[13px] text-gray-900 truncate">
                    {title}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${category.colorClass} flex-shrink-0`}
                  >
                    {category.label}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <span className="text-[11px] text-gray-600 font-semibold truncate">
                    {[buildingName, floorName ? `${floorName}` : null]
                      .filter(Boolean)
                      .join(' • ')}
                  </span>
                  {approxMeters !== null && approxMeters > 0 && approxMeters < 2000 && (
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded flex-shrink-0">
                      ~{approxMeters} m{isSameFloor ? ' • Same floor' : ''}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};
