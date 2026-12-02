import { create } from 'zustand';
import type { MapData, MapView, FloorStack, Floor } from '@mappedin/mappedin-js';
import {
  showSearchLocationMarker,
  clearSearchLocationMarker,
  showYouAreHereMarker,
  getMarkerTarget,
} from '../utils/searchMarkerUtils';
import {
  highlightSelectedSpace,
  highlightCategorySpaces,
} from '../utils/mapStyleUtils';
import {
  showStepMarker,
  clearStepMarker,
  getNavigationDrawOptions,
  drawActiveStepSegmentOverlay,
  clearHighlightedStepOnPath,
  renderRouteWaypointMarkers,
  clearRouteWaypointMarkers,
} from '../utils/navigationMarkerUtils';
import {
  analyzeRoute,
  extractFloorFromItem,
  syncNavigationFloorAndPathVisibility,
  type RouteSummary,
} from '../utils/routeUtils';

export function cleanString(str: string): string {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Sort buildings: alphabetical, excluding Outdoor/Grounds stacks, ignoring space and special characters
export function sortBuildings(buildings: FloorStack[]): FloorStack[] {
  return [...buildings]
    .filter((b) => {
      const name = (b.name || '').toLowerCase();
      return !name.includes('outdoor') && !name.includes('grounds');
    })
    .sort((a, b) => {
      const cleanA = cleanString(a.name || '');
      const cleanB = cleanString(b.name || '');
      return cleanA.localeCompare(cleanB, undefined, { numeric: true, sensitivity: 'base' });
    });
}

export interface SearchEntry {
  item: any;
  searchText: string;
  searchTokens: string[];
  roomName: string;
  buildingName: string;
  buildingId?: string;
  floorName?: string;
  floorId?: string;
  lat?: number;
  lon?: number;
  catNames?: string;
  cleanRoom: string;
  cleanBuilding: string;
  cleanFloor: string;
  cleanCombined: string;
}

export function extractLatLon(item: any): { lat: number; lon: number } | null {
  const target = getMarkerTarget(item);
  if (target && typeof target.latitude === 'number' && typeof target.longitude === 'number') {
    return { lat: target.latitude, lon: target.longitude };
  }
  const c = item?.center || item?.space?.center || item?.spaces?.[0]?.center;
  if (c && typeof c.latitude === 'number' && typeof c.longitude === 'number') {
    return { lat: c.latitude, lon: c.longitude };
  }
  return null;
}

/**
 * Fast planar Haversine approximation in meters between two campus items.
 */
export function computeApproxDistanceMeters(itemA: any, itemB: any): number | null {
  if (!itemA || !itemB) return null;
  const a = extractLatLon(itemA);
  const b = extractLatLon(itemB);
  if (!a || !b) return null;

  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const cosLat = Math.cos(((a.lat + b.lat) * 0.5 * Math.PI) / 180);
  const x = dLon * cosLat * R;
  const y = dLat * R;
  return Math.round(Math.sqrt(x * x + y * y));
}

/**
 * Bounded 1-edit-distance check for typo tolerance on tokens >= 4 characters
 * (e.g. "washrom" -> "washroom", "libary" -> "library", "elevater" -> "elevator").
 */
function isWithinOneEdit(a: string, b: string): boolean {
  const lenA = a.length;
  const lenB = b.length;
  if (lenA < 4 || lenB < 4 || Math.abs(lenA - lenB) > 1) return false;
  if (a[0] !== b[0]) return false; // Same leading letter keeps matches fast and accurate

  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < lenA && j < lenB) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (lenA > lenB) i++;
      else if (lenB > lenA) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < lenA || j < lenB) edits++;
  return edits <= 1;
}

const SYNONYM_MAP: Record<string, string[]> = {
  washroom: ['washroom', 'restroom', 'bathroom', 'toilet', 'wc', 'mens', 'womens'],
  restroom: ['washroom', 'restroom', 'bathroom', 'toilet', 'wc'],
  bathroom: ['washroom', 'restroom', 'bathroom', 'toilet', 'wc'],
  toilet: ['washroom', 'restroom', 'bathroom', 'toilet', 'wc'],
  accessible: ['accessible', 'wheelchair', 'elevator', 'barrierfree'],
  elevator: ['elevator', 'lift'],
  stairs: ['stairs', 'stairwell', 'steps'],
  food: ['cafe', 'dining', 'cafeteria', 'food', 'restaurant', 'timhortons', 'subway', 'oasis', 'starbucks'],
  cafe: ['cafe', 'dining', 'cafeteria', 'food', 'coffee', 'timhortons', 'subway', 'oasis', 'starbucks'],
  coffee: ['cafe', 'coffee', 'timhortons', 'starbucks'],
  transit: ['bus', 'ltc', 'transit', 'stop', 'bike', 'bicycle'],
  bus: ['bus', 'ltc', 'transit', 'stop'],
  bike: ['bike', 'bicycle', 'rack'],
  parking: ['parking', 'lot'],
  service: ['service', 'registrar', 'advising', 'admissions', 'financial', 'security', 'information', 'counseling', 'career'],
  library: ['library', 'learning', 'commons', 'study', 'l1003'],
  gym: ['wellness', 'fitness', 'gym', 'recreation'],
  sub: ['studentcentre', 'sc', 'sub', 'forwell', 'oasis', 'fsu'],
};

function expandQueryToken(cleanTok: string): string[] {
  if (!cleanTok) return [];
  const expanded = new Set<string>([cleanTok]);
  for (const [key, list] of Object.entries(SYNONYM_MAP)) {
    if (key === cleanTok || list.includes(cleanTok)) {
      list.forEach((item) => expanded.add(item));
    }
  }
  return Array.from(expanded);
}

export function filterAndSortSearchEntries(
  entries: SearchEntry[],
  query: string,
  selectedBuildingId?: string,
  options?: {
    referenceItem?: any;
    selectedFloorId?: string;
  }
): SearchEntry[] {
  const rawQuery = (query || '').trim().toLowerCase();
  const cleanQuery = cleanString(rawQuery);

  if (!cleanQuery) {
    const sorted = [...entries];
    if (selectedBuildingId) {
      const inBuilding = sorted.filter((entry) => entry.buildingId === selectedBuildingId);
      const other = sorted.filter((entry) => entry.buildingId !== selectedBuildingId);
      return [...inBuilding, ...other];
    }
    sorted.sort((a, b) => {
      const comp = a.cleanRoom.localeCompare(b.cleanRoom, undefined, { numeric: true, sensitivity: 'base' });
      if (comp !== 0) return comp;
      return a.cleanBuilding.localeCompare(b.cleanBuilding, undefined, { numeric: true, sensitivity: 'base' });
    });
    return sorted;
  }

  // Split multi-word queries ("c washroom", "b floor 2") into cleaned tokens
  const rawTokens = rawQuery
    .split(/\s+/)
    .map((t) => cleanString(t))
    .filter(Boolean);
  const expandedTokenGroups = rawTokens.map((tok) => expandQueryToken(tok));

  const refCoords = options?.referenceItem ? extractLatLon(options.referenceItem) : null;
  const refFloorId =
    extractFloorFromItem(options?.referenceItem)?.id || options?.selectedFloorId || '';
  const refBuildingId =
    extractFloorFromItem(options?.referenceItem)?.floorStack?.id || selectedBuildingId || '';

  const isAmenityQuery = rawTokens.some((tok) =>
    ['washroom', 'restroom', 'bathroom', 'toilet', 'elevator', 'stairs', 'cafe', 'food', 'coffee', 'parking', 'bus', 'bike', 'transit', 'water'].includes(tok)
  );

  const scoredEntries: {
    entry: SearchEntry;
    rank: number;
    sameFloor: number;
    sameBuilding: number;
    distMeters: number;
  }[] = [];

  for (const entry of entries) {
    const cleanRoom = entry.cleanRoom;
    const cleanBuilding = entry.cleanBuilding;
    const cleanCombined = entry.cleanCombined;
    const entryTokens = entry.searchTokens || [];

    // Multi-token check: EVERY token group must match somewhere in this entry (exact, substring, or 1-edit typo)
    let allTokensMatch = true;
    for (const synGroup of expandedTokenGroups) {
      const groupMatched = synGroup.some((variant) => {
        if (
          cleanCombined.includes(variant) ||
          entry.searchText.includes(variant)
        ) {
          return true;
        }
        if (variant.length >= 4) {
          return entryTokens.some((et) => isWithinOneEdit(variant, et));
        }
        return false;
      });

      if (!groupMatched) {
        allTokensMatch = false;
        break;
      }
    }

    if (!allTokensMatch) continue;

    // Assign relevance rank (lower = better)
    let rank = 5;
    const primaryVariants = expandedTokenGroups[0] || [cleanQuery];

    if (cleanRoom === cleanQuery) {
      rank = 0;
    } else if (cleanRoom.startsWith(cleanQuery)) {
      rank = 1;
    } else if (primaryVariants.some((v) => cleanRoom.startsWith(v))) {
      rank = 1;
    } else if (cleanRoom.includes(cleanQuery) || primaryVariants.some((v) => cleanRoom.includes(v))) {
      rank = 2;
    } else if (cleanBuilding === cleanQuery || cleanBuilding.startsWith(cleanQuery)) {
      rank = 3;
    } else if (cleanCombined.includes(cleanQuery)) {
      rank = 4;
    } else {
      rank = 5;
    }

    const sameFloor = refFloorId && entry.floorId === refFloorId ? 0 : 1;
    const sameBuilding = refBuildingId && entry.buildingId === refBuildingId ? 0 : 1;

    let distMeters = 999999;
    if (refCoords && typeof entry.lat === 'number' && typeof entry.lon === 'number') {
      const R = 6371000;
      const dLat = ((entry.lat - refCoords.lat) * Math.PI) / 180;
      const dLon = ((entry.lon - refCoords.lon) * Math.PI) / 180;
      const cosLat = Math.cos(((entry.lat + refCoords.lat) * 0.5 * Math.PI) / 180);
      const x = dLon * cosLat * R;
      const y = dLat * R;
      distMeters = Math.round(Math.sqrt(x * x + y * y));
    }

    scoredEntries.push({
      entry,
      rank,
      sameFloor,
      sameBuilding,
      distMeters,
    });
  }

  scoredEntries.sort((a, b) => {
    // For generic amenity queries ("Washroom", "Elevator"), prioritize same floor/building & physical closeness!
    if (isAmenityQuery) {
      if (a.sameBuilding !== b.sameBuilding) return a.sameBuilding - b.sameBuilding;
      if (a.sameFloor !== b.sameFloor) return a.sameFloor - b.sameFloor;
      if (a.distMeters !== b.distMeters) return a.distMeters - b.distMeters;
    }

    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.sameBuilding !== b.sameBuilding) return a.sameBuilding - b.sameBuilding;
    if (a.distMeters !== b.distMeters && (a.distMeters < 999999 || b.distMeters < 999999)) {
      return a.distMeters - b.distMeters;
    }

    const roomComp = a.entry.cleanRoom.localeCompare(b.entry.cleanRoom, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
    if (roomComp !== 0) return roomComp;

    return a.entry.cleanBuilding.localeCompare(b.entry.cleanBuilding, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  });

  return scoredEntries.map((s) => s.entry);
}

let currentDirectionsRequestId = 0;

function getLocationIdentifier(item: any): string {
  if (!item) return '';
  return String(
    item.name || item.displayName || item.title || item.externalId || item.id || ''
  ).trim();
}

function getRouteCacheKey(origin: any, dest: any, accessible: boolean): string {
  const oId = origin?.id || getLocationIdentifier(origin);
  const dId = dest?.id || getLocationIdentifier(dest);
  return `${oId}::${dId}::${accessible ? '1' : '0'}`;
}

function syncBrowserUrl(params: {
  mode: 'none' | 'details' | 'setup' | 'navigating';
  selectedLocation?: any;
  originLocation?: any;
  destinationLocation?: any;
  isAccessiblePath?: boolean;
}) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    ['location', 'from', 'to', 'origin', 'destination', 'accessible'].forEach((k) =>
      url.searchParams.delete(k)
    );

    if (params.mode === 'details' && params.selectedLocation) {
      const locId = getLocationIdentifier(params.selectedLocation);
      if (locId) url.searchParams.set('location', locId);
    } else if (
      (params.mode === 'setup' || params.mode === 'navigating') &&
      params.originLocation &&
      params.destinationLocation
    ) {
      const fromId = getLocationIdentifier(params.originLocation);
      const toId = getLocationIdentifier(params.destinationLocation);
      if (fromId && toId) {
        url.searchParams.set('from', fromId);
        url.searchParams.set('to', toId);
        if (params.isAccessiblePath) {
          url.searchParams.set('accessible', '1');
        }
      }
    }

    window.history.replaceState({}, '', url.toString());
  } catch (e) { }
}

export function resolveDirectionCandidates(item: any): any[] {
  if (!item) return [];
  const candidates: any[] = [];
  const add = (candidate: any) => {
    if (candidate && !candidates.includes(candidate)) {
      candidates.push(candidate);
    }
  };

  const target = item?.item ? item.item : item;
  add(target);

  if (target?.space) add(target.space);
  if (target?.location) add(target.location);

  if (Array.isArray(target?.spaces)) {
    target.spaces.forEach((s: any) => add(s));
  }
  if (Array.isArray(target?.locations)) {
    target.locations.forEach((l: any) => {
      add(l);
      if (l.space) add(l.space);
      if (Array.isArray(l.spaces)) l.spaces.forEach((s: any) => add(s));
    });
  }

  if (target?.center && typeof target.center.latitude === 'number') {
    add(target.center);
  }
  const markerTarget = getMarkerTarget(target);
  if (markerTarget) add(markerTarget);

  return candidates;
}

const RECENT_SEARCHES_KEY = 'fanshawe_recent_searches_v1';

function loadRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentSearches(list: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list.slice(0, 5)));
  } catch { }
}

interface MapState {
  mapData: MapData | null;
  mapView: MapView | null;
  floorStacks: FloorStack[];
  floors: Floor[];
  selectedBuildingId: string;
  selectedFloorId: string;
  searchQuery: string;
  activeCategoryFilter: string | null;
  recentSearches: string[];
  searchItems: SearchEntry[];
  searchResults: any[];
  isSearchFocused: boolean;
  isCollapsed: boolean;
  isLoading: boolean;
  error: string | null;
  zoomLevel: number;
  isDetailZoom: boolean;
  cameraBearing: number;

  // Selected location & Directions state
  selectedLocation: any | null;
  originLocation: any | null;
  destinationLocation: any | null;
  kioskLocation: any | null;
  mapPickTarget: 'origin' | 'destination' | null;
  toastMessage: string | null;
  directionsMode: 'none' | 'details' | 'setup' | 'navigating';
  isAccessiblePath: boolean;
  isHeadingAligned: boolean;
  isCalculatingDirections: boolean;
  lastCalculatedRouteKey: string | null;
  activeDirections: any | null;
  activeRouteSummary: RouteSummary | null;
  activeStepIndex: number;

  // QR Code Modal State
  qrModalUrl: string | null;

  // Actions
  setMapData: (mapData: MapData) => void;
  setMapView: (mapView: MapView) => void;
  setBuilding: (buildingId: string) => void;
  setFloor: (floorId: string) => void;
  setSearchQuery: (query: string) => void;
  toggleCategoryFilter: (query: string) => void;
  clearRecentSearches: () => void;
  setSearchFocused: (focused: boolean) => void;
  selectSearchResult: (item: any, clickCoordinate?: any, labelOverride?: string) => void;
  toggleCollapsed: () => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  syncFromMapView: (currentFloor: Floor) => void;
  setZoomLevel: (zoom: number) => void;
  setCameraBearing: (bearing: number) => void;
  resetNorth: () => void;

  setSelectedLocation: (item: any | null) => void;
  setOriginLocation: (item: any | null) => void;
  setDestinationLocation: (item: any | null) => void;
  setStartFromHere: (item: any) => void;
  findNearestAmenity: (keyword: string) => void;
  setMapPickTarget: (target: 'origin' | 'destination' | null) => void;
  handleMapRoomPick: (item: any) => void;
  locateUserOnCampus: () => void;
  resetToKioskHome: () => void;
  showToast: (msg: string | null) => void;
  setDirectionsMode: (mode: 'none' | 'details' | 'setup' | 'navigating') => void;
  setIsAccessiblePath: (accessible: boolean) => void;
  toggleHeadingAligned: () => void;
  setActiveStepIndex: (index: number) => void;
  swapOriginAndDestination: () => void;
  calculateDirections: () => Promise<void>;
  clearDirections: () => void;
  closeLocationPanel: () => void;
  openQrModal: (url: string) => void;
  closeQrModal: () => void;
}

export const useMapStore = create<MapState>((set, get) => ({
  mapData: null,
  mapView: null,
  floorStacks: [],
  floors: [],
  selectedBuildingId: '',
  selectedFloorId: '',
  searchQuery: '',
  activeCategoryFilter: null,
  recentSearches: loadRecentSearches(),
  searchItems: [],
  searchResults: [],
  isSearchFocused: false,
  isCollapsed: false,
  isLoading: true,
  error: null,
  zoomLevel: 17,
  isDetailZoom: false,
  cameraBearing: 0,

  selectedLocation: null,
  originLocation: null,
  destinationLocation: null,
  kioskLocation: null,
  mapPickTarget: null,
  toastMessage: null,
  directionsMode: 'none',
  isAccessiblePath: false,
  isHeadingAligned: true,
  isCalculatingDirections: false,
  lastCalculatedRouteKey: null,
  activeDirections: null,
  activeRouteSummary: null,
  activeStepIndex: 0,

  qrModalUrl: null,

  setMapData: (mapData: MapData) => {
    const rawStacks = mapData.getByType('floor-stack') as FloorStack[];
    const sortedStacks = sortBuildings(rawStacks);

    const types = ['space', 'poi', 'point-of-interest', 'room', 'amenity', 'location'];
    const itemsMap = new Map<string, any>();

    types.forEach((t) => {
      try {
        const items = mapData.getByType(t as any);
        if (Array.isArray(items)) {
          items.forEach((item: any) => {
            const name = item.name || item.displayName || item.title || item.externalId;
            if (name && typeof name === 'string' && name.trim() && !itemsMap.has(item.id)) {
              itemsMap.set(item.id, item);
            }
          });
        }
      } catch (e) {
        // Ignore unsupported type error if any
      }
    });

    const searchEntries: SearchEntry[] = Array.from(itemsMap.values()).map((item) => {
      const roomName = (item.name || item.displayName || item.title || item.externalId || '').trim();
      const desc = (item.description || item.type || '').toLowerCase();
      const floor =
        item.floor ||
        item.location?.floor ||
        (Array.isArray(item.locations) && item.locations[0]?.floor);
      const floorName = floor?.name || '';
      const floorId = floor?.id || '';
      const buildingName = floor?.floorStack?.name || '';
      const buildingId = floor?.floorStack?.id || '';
      const coords = extractLatLon(item);
      const catNames = Array.isArray(item.categories)
        ? item.categories
          .map((c: any) => (typeof c === 'string' ? c : c.name || '').toLowerCase())
          .join(' ')
        : (item.category?.name || item.category || '').toString().toLowerCase();

      // Add helpful campus-specific aliases for well-known Fanshawe hubs
      let campusAliases = '';
      const upperBldg = buildingName.toUpperCase();
      if (upperBldg.includes('STUDENT') || /\bSC\b/.test(upperBldg)) {
        campusAliases += ' sub student centre union forwell oasis fsu';
      } else if (/\bL\b/.test(upperBldg)) {
        campusAliases += ' library learning commons media';
      } else if (/\bJ\b/.test(upperBldg)) {
        campusAliases += ' wellness fitness gym recreation';
      } else if (/\bE\b/.test(upperBldg)) {
        campusAliases += ' registrar admissions advising fees';
      }

      const cleanRoom = cleanString(roomName);
      const cleanBuilding = cleanString(buildingName);
      const cleanFloor = cleanString(floorName);
      const cleanCombined = cleanString(`${roomName} ${buildingName} ${floorName}`);
      const fullSearchText = `${roomName} ${desc} ${catNames} ${floorName} ${buildingName} ${campusAliases}`.toLowerCase();
      const searchTokens = Array.from(
        new Set(
          fullSearchText
            .split(/[^a-z0-9]+/)
            .filter((tok) => tok.length >= 2)
        )
      );

      return {
        item,
        roomName,
        buildingName,
        buildingId,
        floorName,
        floorId,
        lat: coords?.lat,
        lon: coords?.lon,
        catNames,
        cleanRoom,
        cleanBuilding,
        cleanFloor,
        cleanCombined,
        searchText: fullSearchText,
        searchTokens,
      };
    });

    // Sort room entries by building name then room name naturally (ignoring space and other characters)
    searchEntries.sort((a, b) => {
      const bComp = a.cleanBuilding.localeCompare(b.cleanBuilding, undefined, { numeric: true, sensitivity: 'base' });
      if (bComp !== 0) return bComp;

      return a.cleanRoom.localeCompare(b.cleanRoom, undefined, { numeric: true, sensitivity: 'base' });
    });

    const initialResults = filterAndSortSearchEntries(searchEntries, get().searchQuery, get().selectedBuildingId);

    set({
      mapData,
      floorStacks: sortedStacks,
      searchItems: searchEntries,
      searchResults: initialResults.map((e) => e.item),
    });
  },

  setMapView: (mapView: MapView) => {
    const mapData = get().mapData;
    const floorStacks = get().floorStacks;

    // Find Ground floor (elevation === 0 or name contains 'ground')
    let groundFloor: Floor | undefined;
    if (mapData) {
      const allFloors = mapData.getByType('floor') as Floor[];
      groundFloor =
        allFloors.find(
          (f) => f.name?.toLowerCase().includes('ground') || f.elevation === 0
        ) || mapView.currentFloor || undefined;
    }

    if (!groundFloor && mapView.currentFloor) {
      groundFloor = mapView.currentFloor;
    }

    if (groundFloor && mapView.currentFloor?.id !== groundFloor.id) {
      try {
        mapView.setFloor(groundFloor);
      } catch (e) {
        console.warn('Failed to set initial ground floor view:', e);
      }
    }

    const currentFloor = groundFloor || mapView.currentFloor;
    const currentStack = currentFloor?.floorStack;
    const isBuildingInList =
      currentStack && floorStacks.some((fs) => fs.id === currentStack.id);

    let floors: Floor[] = [];
    if (isBuildingInList && currentStack) {
      floors = [...currentStack.floors].sort((a, b) => b.elevation - a.elevation);
    }

    set({
      mapView,
      selectedBuildingId: isBuildingInList ? currentStack.id : '',
      selectedFloorId: currentFloor?.id || '',
      floors,
      isLoading: false,
    });

    // Auto-select location or directions from URL parameters if present
    if (typeof window !== 'undefined') {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const fromParam = urlParams.get('from') || urlParams.get('origin');
        const toParam = urlParams.get('to') || urlParams.get('destination');
        const targetParam = urlParams.get('location');
        const kioskParam = urlParams.get('kiosk');
        const accessibleParam = urlParams.get('accessible');
        const initialAccessible =
          accessibleParam === '1' || accessibleParam?.toLowerCase() === 'true';

        const searchItems = get().searchItems;
        const findMatchingItem = (param: string) => {
          const cleanTarget = param.trim().toLowerCase();
          const cleanAlphaNum = cleanString(cleanTarget);
          // Prefer exact match first, then substring match
          const exactEntry = searchItems.find((e) => {
            const item = e.item;
            return (
              (item.name && String(item.name).toLowerCase() === cleanTarget) ||
              (item.displayName && String(item.displayName).toLowerCase() === cleanTarget) ||
              (item.externalId && String(item.externalId).toLowerCase() === cleanTarget) ||
              (item.id && String(item.id).toLowerCase() === cleanTarget) ||
              (e.roomName && String(e.roomName).toLowerCase() === cleanTarget) ||
              (cleanAlphaNum && e.cleanRoom === cleanAlphaNum)
            );
          });
          if (exactEntry) return exactEntry.item;

          const fallbackEntry = searchItems.find((e) => e.searchText.includes(cleanTarget));
          return fallbackEntry ? fallbackEntry.item : null;
        };

        if (kioskParam) {
          const kioskItem = findMatchingItem(kioskParam);
          if (kioskItem) {
            set({ kioskLocation: kioskItem, originLocation: kioskItem });
            showYouAreHereMarker(mapView, kioskItem, 'You Are Here');
          }
        }

        if (initialAccessible) {
          set({ isAccessiblePath: true });
        }

        if (fromParam && toParam) {
          const originItem = findMatchingItem(fromParam);
          const destItem = findMatchingItem(toParam);
          if (originItem && destItem) {
            setTimeout(() => {
              set({
                originLocation: originItem,
                destinationLocation: destItem,
                selectedLocation: destItem,
                isAccessiblePath: initialAccessible,
                directionsMode: 'navigating',
              });
              get().calculateDirections();
            }, 200);
          }
        } else if (targetParam) {
          const matchedItem = findMatchingItem(targetParam);
          if (matchedItem) {
            setTimeout(() => {
              get().selectSearchResult(matchedItem);
            }, 200);
          }
        }
      } catch (e) { }
    }
  },

  setBuilding: (buildingId: string) => {
    const { mapView, mapData } = get();
    if (!mapView || !mapData) return;

    const floorStack = mapData.getById('floor-stack', buildingId) as FloorStack;
    if (!floorStack) return;

    const floors = [...floorStack.floors].sort((a, b) => b.elevation - a.elevation);

    // Find Ground floor (elevation === 0 or name contains 'ground')
    const targetFloor =
      floors.find(
        (f) => f.name?.toLowerCase().includes('ground') || f.elevation === 0
      ) ||
      floorStack.defaultFloor ||
      floors[0];

    if (targetFloor) {
      mapView.setFloor(targetFloor);
    } else {
      mapView.setFloorStack(buildingId);
    }

    // Get all spaces associated with this building to center on the building itself
    const spaces = mapData.getByType('space');
    const buildingSpaces = spaces.filter(
      (s) =>
        s.floor?.floorStack?.id === buildingId ||
        floorStack.floors.some((f) => f.id === s.floor?.id)
    );

    const focusTarget =
      buildingSpaces.length > 0
        ? buildingSpaces
        : targetFloor || mapView.currentFloor;

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
    if (focusTarget) {
      try {
        mapView.Camera.focusOn(focusTarget, {
          minZoomLevel: 16.5,
          maxZoomLevel: 17.2,
          pitch: 0,
          padding: { top: 90, right: 90, bottom: 90, left: isDesktop ? 480 : 50 },
          duration: 500,
        } as any);
      } catch (e) {
        console.warn('Failed to focus camera on building center:', e);
      }
    }

    set({
      selectedBuildingId: buildingId,
      selectedFloorId: targetFloor?.id || mapView.currentFloor?.id || (floors[0]?.id ?? ''),
      floors,
    });
  },

  setFloor: (floorId: string) => {
    const { mapView, mapData } = get();
    if (!mapView || !mapData) return;

    const selectedFloor = mapData.getById('floor', floorId) as Floor;
    if (selectedFloor) {
      mapView.setFloor(selectedFloor);
      set({ selectedFloorId: floorId });
    }
  },

  setSearchFocused: (focused: boolean) => {
    set({ isSearchFocused: focused });
  },

  setSearchQuery: (query: string) => {
    const {
      searchItems,
      selectedBuildingId,
      selectedFloorId,
      kioskLocation,
      originLocation,
      selectedLocation,
      mapView,
    } = get();
    if (!query.trim()) {
      clearSearchLocationMarker(mapView);
      highlightCategorySpaces(mapView, []);
    }
    const refItem = kioskLocation || selectedLocation || originLocation;
    const filteredEntries = filterAndSortSearchEntries(searchItems, query, selectedBuildingId, {
      referenceItem: refItem,
      selectedFloorId,
    });
    set({
      searchQuery: query,
      activeCategoryFilter: query.trim() ? get().activeCategoryFilter : null,
      searchResults: filteredEntries.map((e) => e.item),
    });
  },

  toggleCategoryFilter: (categoryQuery: string) => {
    const {
      activeCategoryFilter,
      searchItems,
      selectedBuildingId,
      selectedFloorId,
      kioskLocation,
      originLocation,
      selectedLocation,
      mapView,
    } = get();
    const isDeactivating =
      activeCategoryFilter?.toLowerCase() === categoryQuery.toLowerCase();

    if (isDeactivating) {
      highlightCategorySpaces(mapView, []);
      const resetEntries = filterAndSortSearchEntries(searchItems, '', selectedBuildingId);
      set({
        activeCategoryFilter: null,
        searchQuery: '',
        isSearchFocused: false,
        searchResults: resetEntries.map((e) => e.item),
      });
      return;
    }

    const refItem = kioskLocation || selectedLocation || originLocation;
    const matchedEntries = filterAndSortSearchEntries(
      searchItems,
      categoryQuery,
      selectedBuildingId,
      { referenceItem: refItem, selectedFloorId }
    );

    // Highlight matching spaces on the map for immediate visual wayfinding
    const matchedSpaces = matchedEntries
      .map((e) => e.item?.space || e.item?.spaces?.[0] || e.item)
      .filter((sp) => sp && sp.id && sp.floor);
    highlightCategorySpaces(mapView, matchedSpaces);

    set({
      activeCategoryFilter: categoryQuery,
      searchQuery: categoryQuery,
      isSearchFocused: true,
      searchResults: matchedEntries.map((e) => e.item),
    });
  },

  clearRecentSearches: () => {
    saveRecentSearches([]);
    set({ recentSearches: [] });
  },

  selectSearchResult: (item: any, clickCoordinate?: any, labelOverride?: string) => {
    const { mapView, floorStacks, setBuilding, setFloor, searchItems } = get();
    if (!mapView) return;

    const floor =
      item.floor ||
      item.location?.floor ||
      (Array.isArray(item.locations) && item.locations[0]?.floor);

    if (floor) {
      const building = floorStacks.find((b) =>
        b.floors.some((f) => f.id === floor.id)
      );

      if (building) {
        setBuilding(building.id);
      }
      setFloor(floor.id);
    }

    // Highlight space polygon and show popup marker on exact clicked coordinate (or location center)
    highlightCategorySpaces(mapView, []);
    highlightSelectedSpace(mapView, item);
    showSearchLocationMarker(mapView, item, clickCoordinate, labelOverride);

    try {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
      const focusOptions = {
        minZoomLevel: 17.2,
        maxZoomLevel: 18.8,
        pitch: 0,
        padding: { top: 90, right: 90, bottom: 90, left: isDesktop ? 480 : 50 },
        duration: 500,
      };
      const focusTarget = clickCoordinate || getMarkerTarget(item);
      mapView.Camera.focusOn(focusTarget || item, focusOptions as any);
    } catch (e) {
      console.warn('Could not focus camera on selected search result:', e);
    }

    // Keep starting point empty (unless in Kiosk mode) so Directions prompts the user for their starting location
    const { kioskLocation } = get();
    const initialOrigin =
      kioskLocation && kioskLocation.id !== item.id ? kioskLocation : null;

    // Clear any previously drawn route when inspecting a newly searched location
    try {
      clearStepMarker(mapView);
      clearRouteWaypointMarkers(mapView);
      clearHighlightedStepOnPath(mapView);
      mapView.Navigation.clear();
    } catch (e) { }

    syncBrowserUrl({
      mode: 'details',
      selectedLocation: item,
    });

    const displayTitle =
      (labelOverride && labelOverride.trim()) ||
      item.name ||
      item.displayName ||
      item.title ||
      item.externalId ||
      '';
    let nextRecents = get().recentSearches;
    if (displayTitle) {
      nextRecents = [
        displayTitle,
        ...nextRecents.filter((r) => r.toLowerCase() !== displayTitle.toLowerCase()),
      ].slice(0, 5);
      saveRecentSearches(nextRecents);
    }

    set({
      searchQuery: displayTitle,
      activeCategoryFilter: null,
      recentSearches: nextRecents,
      isSearchFocused: false,
      selectedLocation: item,
      destinationLocation: item,
      originLocation: initialOrigin,
      activeDirections: null,
      activeRouteSummary: null,
      lastCalculatedRouteKey: null,
      directionsMode: 'details',
    });
  },

  toggleCollapsed: () => {
    set((state) => ({ isCollapsed: !state.isCollapsed }));
  },

  setLoading: (isLoading: boolean) => set({ isLoading }),
  setError: (error: string | null) => set({ error }),

  syncFromMapView: (currentFloor: Floor) => {
    const { mapData, floorStacks } = get();
    if (!currentFloor || !mapData) return;

    const currentStack = currentFloor.floorStack;
    const isBuildingInList =
      currentStack && floorStacks.some((fs) => fs.id === currentStack.id);
    const floors =
      isBuildingInList && currentStack
        ? [...currentStack.floors].sort((a, b) => b.elevation - a.elevation)
        : [];

    set({
      selectedBuildingId: isBuildingInList ? currentStack.id : '',
      selectedFloorId: currentFloor.id,
      floors,
    });
  },

  setZoomLevel: (zoom: number) => {
    const currentZoom = get().zoomLevel;
    if (Math.abs(currentZoom - zoom) < 0.25) return;
    set({
      zoomLevel: zoom,
      isDetailZoom: zoom >= 18.4,
    });
  },

  setCameraBearing: (bearing: number) => {
    const prev = get().cameraBearing;
    if (Math.abs(prev - bearing) < 2) return;
    set({ cameraBearing: bearing });
  },

  resetNorth: () => {
    const { mapView } = get();
    if (!mapView) return;
    try {
      mapView.Camera.animateTo(
        { bearing: 0, pitch: 0 },
        { duration: 350 }
      );
      set({ cameraBearing: 0 });
    } catch (e) { }
  },

  setSelectedLocation: (item: any | null) => set({ selectedLocation: item }),
  showToast: (msg: string | null) => {
    set({ toastMessage: msg });
    if (msg) {
      setTimeout(() => {
        if (get().toastMessage === msg) {
          set({ toastMessage: null });
        }
      }, 3800);
    }
  },
  setStartFromHere: (item: any) => {
    if (!item) return;
    const { mapView } = get();
    if (mapView) {
      try {
        clearStepMarker(mapView);
        clearHighlightedStepOnPath(mapView);
        mapView.Navigation.clear();
      } catch (e) { }
    }
    set({
      originLocation: item,
      destinationLocation: null,
      activeDirections: null,
      activeRouteSummary: null,
      directionsMode: 'setup',
      lastCalculatedRouteKey: null,
    });
    syncBrowserUrl({
      mode: 'setup',
      originLocation: item,
      destinationLocation: null,
      isAccessiblePath: get().isAccessiblePath,
    });
  },
  findNearestAmenity: (keyword: string) => {
    const {
      searchItems,
      selectedLocation,
      kioskLocation,
      originLocation,
      selectedBuildingId,
      selectedFloorId,
    } = get();
    const refItem = selectedLocation || kioskLocation || originLocation;
    const matches = filterAndSortSearchEntries(searchItems, keyword, selectedBuildingId, {
      referenceItem: refItem,
      selectedFloorId,
    });
    const nearest = matches.find((m) => !refItem || m.item.id !== refItem.id) || matches[0];
    if (!nearest) {
      get().showToast(`No nearby ${keyword.toLowerCase()} found`);
      return;
    }
    if (refItem) {
      set({
        originLocation: refItem,
        destinationLocation: nearest.item,
        selectedLocation: nearest.item,
        directionsMode: 'setup',
        lastCalculatedRouteKey: null,
      });
      syncBrowserUrl({
        mode: 'setup',
        originLocation: refItem,
        destinationLocation: nearest.item,
        isAccessiblePath: get().isAccessiblePath,
      });
      get().calculateDirections();
    } else {
      get().selectSearchResult(nearest.item);
    }
  },
  setMapPickTarget: (target: 'origin' | 'destination' | null) => {
    set({ mapPickTarget: target });
  },
  handleMapRoomPick: (item: any) => {
    const { mapPickTarget } = get();
    if (!mapPickTarget || !item) return;
    set({ mapPickTarget: null });
    if (mapPickTarget === 'origin') {
      get().setOriginLocation(item);
      get().showToast(`Start set to ${item.name || 'selected room'}`);
    } else {
      get().setDestinationLocation(item);
      get().showToast(`Destination set to ${item.name || 'selected room'}`);
    }
  },
  locateUserOnCampus: () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      get().showToast('Geolocation is not supported by your browser');
      return;
    }
    get().showToast('Locating you on campus...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const { searchItems, mapView } = get();
        let closestEntry: SearchEntry | null = null;
        let minDist = Infinity;

        for (const entry of searchItems) {
          if (typeof entry.lat === 'number' && typeof entry.lon === 'number') {
            const R = 6371000;
            const dLat = ((entry.lat - latitude) * Math.PI) / 180;
            const dLon = ((entry.lon - longitude) * Math.PI) / 180;
            const cosLat = Math.cos(((entry.lat + latitude) * 0.5 * Math.PI) / 180);
            const dist = Math.sqrt((dLon * cosLat * R) ** 2 + (dLat * R) ** 2);
            if (dist < minDist) {
              minDist = dist;
              closestEntry = entry;
            }
          }
        }

        if (!closestEntry || minDist > 1800) {
          get().showToast('You appear to be outside Fanshawe Campus (~1.8 km radius)');
          return;
        }

        showYouAreHereMarker(mapView, closestEntry.item, 'You Are Here');
        if (closestEntry.buildingId) {
          get().setBuilding(closestEntry.buildingId);
        }
        if (closestEntry.floorId) {
          get().setFloor(closestEntry.floorId);
        }
        set({ originLocation: closestEntry.item, lastCalculatedRouteKey: null });
        get().showToast(`Set starting point near ${closestEntry.roomName}`);
        if (get().destinationLocation && get().directionsMode !== 'none') {
          get().calculateDirections();
        }
      },
      () => {
        get().showToast('Location access denied — select a starting room manually');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  },
  resetToKioskHome: () => {
    const { kioskLocation, mapView } = get();
    get().closeLocationPanel();
    set({
      searchQuery: '',
      activeCategoryFilter: null,
      isSearchFocused: false,
      isCollapsed: false,
      mapPickTarget: null,
      qrModalUrl: null,
    });
    if (kioskLocation && mapView) {
      showYouAreHereMarker(mapView, kioskLocation, 'You Are Here');
      const floor = extractFloorFromItem(kioskLocation);
      if (floor?.floorStack?.id) {
        get().setBuilding(floor.floorStack.id);
      }
      if (floor?.id) {
        get().setFloor(floor.id);
      }
    }
  },
  setOriginLocation: (item: any | null) => {
    const { destinationLocation, isAccessiblePath, directionsMode } = get();
    set({ originLocation: item, lastCalculatedRouteKey: null });
    syncBrowserUrl({
      mode: directionsMode,
      originLocation: item,
      destinationLocation,
      isAccessiblePath,
    });
    get().calculateDirections();
  },
  setDestinationLocation: (item: any | null) => {
    const { originLocation, isAccessiblePath, directionsMode } = get();
    set({ destinationLocation: item, selectedLocation: item, lastCalculatedRouteKey: null });
    syncBrowserUrl({
      mode: directionsMode,
      originLocation,
      destinationLocation: item,
      isAccessiblePath,
    });
    get().calculateDirections();
  },
  setDirectionsMode: (mode: 'none' | 'details' | 'setup' | 'navigating') => {
    const {
      originLocation,
      destinationLocation,
      selectedLocation,
      isAccessiblePath,
      activeDirections,
      lastCalculatedRouteKey,
    } = get();
    set({ directionsMode: mode });
    syncBrowserUrl({
      mode,
      selectedLocation,
      originLocation,
      destinationLocation,
      isAccessiblePath,
    });
    if (mode === 'setup' || mode === 'navigating') {
      const currentKey =
        originLocation && destinationLocation
          ? getRouteCacheKey(originLocation, destinationLocation, isAccessiblePath)
          : null;
      if (mode === 'navigating' && activeDirections && currentKey && currentKey === lastCalculatedRouteKey) {
        // Already calculated for this exact origin/destination/accessibility; focus step 0 directly!
        get().setActiveStepIndex(0);
        return;
      }
      get().calculateDirections();
    }
  },
  setIsAccessiblePath: (accessible: boolean) => {
    const { originLocation, destinationLocation, directionsMode } = get();
    set({ isAccessiblePath: accessible, lastCalculatedRouteKey: null });
    syncBrowserUrl({
      mode: directionsMode,
      originLocation,
      destinationLocation,
      isAccessiblePath: accessible,
    });
    get().calculateDirections();
  },
  toggleHeadingAligned: () => {
    const { isHeadingAligned, directionsMode, activeStepIndex, mapView } = get();
    const nextAligned = !isHeadingAligned;
    set({ isHeadingAligned: nextAligned });
    if (directionsMode === 'navigating') {
      if (nextAligned) {
        get().setActiveStepIndex(activeStepIndex);
      } else if (mapView) {
        try {
          mapView.Camera.animateTo(
            { bearing: 0, pitch: 0 },
            { duration: 350 }
          );
          set({ cameraBearing: 0 });
        } catch (e) { }
      }
    }
  },
  setActiveStepIndex: (index: number) => {
    const {
      mapView,
      mapData,
      activeDirections,
      activeRouteSummary,
      originLocation,
      destinationLocation,
      floorStacks,
      directionsMode,
      isHeadingAligned,
    } = get();

    const allSteps = activeRouteSummary?.steps || [];
    const clampedIndex =
      allSteps.length > 0 ? Math.max(0, Math.min(allSteps.length - 1, index)) : index;
    set({ activeStepIndex: clampedIndex });

    if (!mapView) return;

    clearStepMarker(mapView);

    const parsedStep = allSteps[clampedIndex];
    const isFirstStep = clampedIndex === 0;
    const isLastStep = allSteps.length > 0 ? clampedIndex === allSteps.length - 1 : false;

    const targetFloor: Floor | undefined =
      parsedStep?.floor ||
      (isFirstStep
        ? extractFloorFromItem(originLocation)
        : isLastStep
          ? extractFloorFromItem(destinationLocation)
          : undefined);

    if (targetFloor && targetFloor.id) {
      try {
        if (mapView.currentFloor?.id !== targetFloor.id) {
          mapView.setFloor(targetFloor);
        }
        if (mapData) {
          syncNavigationFloorAndPathVisibility(mapView, mapData, targetFloor, activeDirections);
        }

        const currentStack = targetFloor.floorStack;
        const isBuildingInList =
          currentStack && floorStacks.some((fs) => fs.id === currentStack.id);
        const floors =
          isBuildingInList && currentStack
            ? [...currentStack.floors].sort((a, b) => b.elevation - a.elevation)
            : [];

        set({
          selectedBuildingId: isBuildingInList ? currentStack.id : get().selectedBuildingId,
          selectedFloorId: targetFloor.id,
          floors: floors.length > 0 ? floors : get().floors,
        });
      } catch (e) {
        console.warn('Failed to switch floor for step navigation:', e);
      }
    }

    // 1. Draw bold animated overlay along the exact corridor stretch of this step
    drawActiveStepSegmentOverlay(mapView, parsedStep, activeDirections);

    // 2. Render numbered waypoint circles (1, 2, 3...) along the map line on this floor
    renderRouteWaypointMarkers(
      mapView,
      allSteps,
      clampedIndex,
      targetFloor?.id || mapView.currentFloor?.id,
      (pickedStepIdx) => get().setActiveStepIndex(pickedStepIdx)
    );

    // 3. Frame the full corridor segment of this step & optionally align bearing with walking direction
    const coord =
      parsedStep?.coordinate ||
      (isFirstStep ? getMarkerTarget(originLocation) : getMarkerTarget(destinationLocation));

    if (coord) {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
      const isMobileNav = !isDesktop && directionsMode === 'navigating';
      const stepPadding = isMobileNav
        ? { top: 155, right: 36, bottom: 260, left: 36 }
        : { top: 96, right: 90, bottom: 96, left: isDesktop ? 420 : 40 };

      const desiredBearing =
        isHeadingAligned &&
          directionsMode === 'navigating' &&
          typeof parsedStep?.headingDegrees === 'number'
          ? parsedStep.headingDegrees
          : 0;

      const focusTargets =
        parsedStep?.pathCoordinates && parsedStep.pathCoordinates.length > 1
          ? parsedStep.pathCoordinates
          : coord;

      try {
        mapView.Camera.focusOn(focusTargets, {
          minZoomLevel: 17.5,
          maxZoomLevel: 19.3,
          pitch: 0,
          bearing: desiredBearing,
          padding: stepPadding,
          duration: 480,
        } as any);
        if (typeof desiredBearing === 'number') {
          set({ cameraBearing: desiredBearing });
        }
      } catch (e) {
        try {
          mapView.Camera.focusOn(coord, {
            padding: stepPadding,
            duration: 400,
          } as any);
        } catch (err) { }
      }

      const stepText =
        parsedStep?.instruction ||
        (isFirstStep
          ? `Start at ${originLocation?.name || 'Origin'}`
          : `Arrive at ${destinationLocation?.name || 'Destination'}`);

      showStepMarker(mapView, coord, clampedIndex, stepText, {
        isFloorChange: parsedStep?.isFloorChange,
        isBuildingChange: parsedStep?.isBuildingChange,
        verticalDirection: parsedStep?.verticalDirection,
        connectionKind: parsedStep?.connectionKind,
        floorName: parsedStep?.floorName || targetFloor?.name,
        subtitle: parsedStep?.subtext,
      });
    }
  },

  swapOriginAndDestination: () => {
    const { originLocation, destinationLocation, isAccessiblePath, directionsMode, calculateDirections } = get();
    const newOrigin = destinationLocation;
    const newDest = originLocation;
    set({
      originLocation: newOrigin,
      destinationLocation: newDest,
      selectedLocation: newDest,
      lastCalculatedRouteKey: null,
    });
    syncBrowserUrl({
      mode: directionsMode,
      originLocation: newOrigin,
      destinationLocation: newDest,
      isAccessiblePath,
    });
    calculateDirections();
  },

  calculateDirections: async () => {
    const {
      mapView,
      originLocation,
      destinationLocation,
      isAccessiblePath,
      floorStacks,
      activeDirections,
      lastCalculatedRouteKey,
    } = get();
    if (!mapView || !originLocation || !destinationLocation) return;

    const routeKey = getRouteCacheKey(originLocation, destinationLocation, isAccessiblePath);
    if (activeDirections && lastCalculatedRouteKey === routeKey) {
      return;
    }

    currentDirectionsRequestId++;
    const requestId = currentDirectionsRequestId;
    set({ isCalculatingDirections: true });

    try {
      try {
        clearStepMarker(mapView);
      } catch (e) { }

      // Helper to find floor object from location item
      const getFloorObj = (loc: any) =>
        loc?.floor ||
        loc?.location?.floor ||
        (Array.isArray(loc?.locations) && loc?.locations[0]?.floor) ||
        loc?.space?.floor;

      const originFloor = getFloorObj(originLocation);
      if (originFloor && originFloor.id && mapView.currentFloor?.id !== originFloor.id) {
        try {
          mapView.setFloor(originFloor);
          const currentStack = originFloor.floorStack;
          const isBuildingInList = currentStack && floorStacks.some((fs) => fs.id === currentStack.id);
          const floors = isBuildingInList && currentStack
            ? [...currentStack.floors].sort((a, b) => b.elevation - a.elevation)
            : [];
          set({
            selectedBuildingId: isBuildingInList ? currentStack.id : get().selectedBuildingId,
            selectedFloorId: originFloor.id,
            floors: floors.length > 0 ? floors : get().floors,
          });
        } catch (e) { }
      }

      // Resolve all candidate targets to find the route with absolute minimum physical distance
      const originCandidates = resolveDirectionCandidates(originLocation);
      const destCandidates = resolveDirectionCandidates(destinationLocation);

      let bestDirections: any = null;

      // 1. Try primary origin and destination locations first
      try {
        const d = await mapView.getDirections(originLocation, destinationLocation, { accessible: isAccessiblePath });
        if (d && typeof d.distance === 'number') {
          bestDirections = d;
        }
      } catch (e) { }

      // 2. Evaluate candidate target pairs concurrently if primary call returned no route
      if (!bestDirections && (originCandidates.length > 1 || destCandidates.length > 1)) {
        const maxCandidates = 3;
        const subOriginCandidates = originCandidates.slice(0, maxCandidates);
        const subDestCandidates = destCandidates.slice(0, maxCandidates);

        const candidateTasks: Promise<any>[] = [];
        for (const o of subOriginCandidates) {
          for (const dTarget of subDestCandidates) {
            candidateTasks.push(
              mapView
                .getDirections(o, dTarget, { accessible: isAccessiblePath })
                .catch(() => null)
            );
          }
        }

        const candidateResults = await Promise.all(candidateTasks);
        for (const res of candidateResults) {
          if (res && typeof res.distance === 'number') {
            if (!bestDirections || res.distance < bestDirections.distance) {
              bestDirections = res;
            }
          }
        }
      }

      // Check if a newer directions request was made while calculating
      if (requestId !== currentDirectionsRequestId) return;

      if (bestDirections) {
        const summary = analyzeRoute(
          bestDirections,
          originLocation,
          destinationLocation,
          get().mapData
        );
        set({
          activeDirections: bestDirections,
          activeRouteSummary: summary,
          activeStepIndex: 0,
          isCalculatingDirections: false,
          lastCalculatedRouteKey: routeKey,
        });
        try {
          try {
            clearRouteWaypointMarkers(mapView);
            clearHighlightedStepOnPath(mapView);
            mapView.Navigation.clear();
          } catch (e) { }

          await mapView.Navigation.draw(bestDirections, getNavigationDrawOptions(true));

          if (requestId !== currentDirectionsRequestId) return;

          const activeFloor = originFloor || mapView.currentFloor || undefined;
          const currentMapData = get().mapData;
          if (currentMapData && activeFloor) {
            syncNavigationFloorAndPathVisibility(
              mapView,
              currentMapData,
              activeFloor,
              bestDirections
            );
          }

          const isNavigatingNow = get().directionsMode === 'navigating';

          if (isNavigatingNow) {
            // Focus immediately on Step 0 when directly entering turn-by-turn navigation
            get().setActiveStepIndex(0);
          } else {
            // In setup mode, frame the entire route overview cleanly
            const routeCoords: any[] = [];
            if (bestDirections.instructions && Array.isArray(bestDirections.instructions)) {
              bestDirections.instructions.forEach((inst: any) => {
                if (inst.coordinate) routeCoords.push(inst.coordinate);
              });
            }
            const origCoord = getMarkerTarget(originLocation) || originLocation;
            const destCoord = getMarkerTarget(destinationLocation) || destinationLocation;
            if (origCoord) routeCoords.unshift(origCoord);
            if (destCoord) routeCoords.push(destCoord);

            const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
            const routePadding = isDesktop
              ? { top: 110, right: 110, bottom: 110, left: 450 }
              : { top: 280, right: 44, bottom: 80, left: 44 };

            if (routeCoords.length > 0) {
              try {
                mapView.Camera.focusOn(routeCoords, {
                  minZoomLevel: 15.8,
                  maxZoomLevel: 18.8,
                  padding: routePadding,
                  duration: 550,
                } as any);
              } catch (e) {
                try {
                  if (origCoord) {
                    mapView.Camera.focusOn(origCoord, {
                      minZoomLevel: 16.8,
                      maxZoomLevel: 17.8,
                      padding: routePadding,
                      duration: 500,
                    } as any);
                  }
                } catch (err) { }
              }
            }

            const firstStep = summary?.steps?.[0];
            const firstCoord = firstStep?.coordinate || origCoord;
            if (summary?.steps?.length) {
              renderRouteWaypointMarkers(
                mapView,
                summary.steps,
                0,
                activeFloor?.id,
                (pickedStepIdx) => {
                  get().setDirectionsMode('navigating');
                  get().setActiveStepIndex(pickedStepIdx);
                }
              );
              drawActiveStepSegmentOverlay(mapView, firstStep, bestDirections);
            }
            if (firstCoord) {
              showStepMarker(
                mapView,
                firstCoord,
                0,
                firstStep?.instruction || `Start at ${originLocation?.name || 'Origin'}`,
                {
                  floorName: firstStep?.floorName || originFloor?.name,
                  subtitle: firstStep?.subtext,
                }
              );
            }
          }
        } catch (e) {
          console.warn('Failed to draw directions:', e);
        }
      } else {
        set({
          activeDirections: null,
          activeRouteSummary: null,
          activeStepIndex: 0,
          isCalculatingDirections: false,
          lastCalculatedRouteKey: routeKey,
        });
      }
    } catch (err) {
      console.warn('Failed to calculate directions:', err);
      if (requestId === currentDirectionsRequestId) {
        set({ isCalculatingDirections: false });
      }
    }
  },


  clearDirections: () => {
    const { mapView, mapData, kioskLocation } = get();
    if (mapView) {
      try {
        clearStepMarker(mapView);
        clearRouteWaypointMarkers(mapView);
        clearHighlightedStepOnPath(mapView);
        mapView.Navigation.clear();
        mapView.Camera.animateTo({ bearing: 0, pitch: 0 }, { duration: 300 });
        if (mapData && mapView.currentFloor) {
          syncNavigationFloorAndPathVisibility(mapView, mapData, mapView.currentFloor, null);
        }
      } catch (e) { }
    }
    syncBrowserUrl({ mode: 'none' });
    set({
      activeDirections: null,
      activeRouteSummary: null,
      activeStepIndex: 0,
      cameraBearing: 0,
      isCalculatingDirections: false,
      lastCalculatedRouteKey: null,
      directionsMode: 'none',
      originLocation: kioskLocation || null,
    });
  },

  closeLocationPanel: () => {
    const { mapView, mapData, kioskLocation } = get();
    if (mapView) {
      try {
        clearStepMarker(mapView);
        clearRouteWaypointMarkers(mapView);
        clearHighlightedStepOnPath(mapView);
        clearSearchLocationMarker(mapView);
        highlightSelectedSpace(mapView, null);
        mapView.Navigation.clear();
        mapView.Camera.animateTo({ bearing: 0, pitch: 0 }, { duration: 300 });
        if (mapData && mapView.currentFloor) {
          syncNavigationFloorAndPathVisibility(mapView, mapData, mapView.currentFloor, null);
        }
      } catch (e) { }
    }

    syncBrowserUrl({ mode: 'none' });

    set({
      selectedLocation: null,
      originLocation: kioskLocation || null,
      destinationLocation: null,
      directionsMode: 'none',
      activeDirections: null,
      activeRouteSummary: null,
      activeStepIndex: 0,
      isCalculatingDirections: false,
      lastCalculatedRouteKey: null,
    });
  },

  openQrModal: (url: string) => set({ qrModalUrl: url }),
  closeQrModal: () => set({ qrModalUrl: null }),
}));



