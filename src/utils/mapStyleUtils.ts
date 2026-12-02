import type {
  MapData,
  MapView,
  Space,
  FloorStack,
  Label,
  Marker,
} from '@mappedin/mappedin-js';

export interface ColorGroup {
  name: string;
  prefixes: string[];
  color: string;
  corridorColor: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

/**
 * Official Fanshawe College Wayfinding Zone Palette
 * Aligned with `Wayfinding Colours_Pictograms.pdf` (PMS 123 C, 715 C, 2300 C, 631 C)
 * and tested for Protanopia / Deuteranopia contrast.
 */
export const COLOR_GROUPS: Record<string, ColorGroup> = {
  gold: {
    name: 'G / J / SC / R1–R3 Zone',
    prefixes: ['G', 'J', 'SC', 'R1', 'R2', 'R3', 'R'],
    color: '#fde68a', // Soft PMS 123 C Gold
    corridorColor: '#fefce8',
    accentColor: '#eab308',
    badgeBg: 'rgba(234, 179, 8, 0.2)',
    badgeText: '#ca8a04',
    badgeBorder: '#facc15',
  },
  orange: {
    name: 'B / C / T Zone',
    prefixes: ['B', 'C', 'T'],
    color: '#fed7aa', // Soft PMS 715 C Orange
    corridorColor: '#fff7ed',
    accentColor: '#f97316',
    badgeBg: 'rgba(249, 115, 22, 0.2)',
    badgeText: '#ea580c',
    badgeBorder: '#fb923c',
  },
  olive: {
    name: 'A / D / E / F Zone',
    prefixes: ['A', 'D', 'E', 'F'],
    color: '#d9f99d', // Soft PMS 2300 C Olive/Lime Green
    corridorColor: '#f7fee7',
    accentColor: '#65a30d',
    badgeBg: 'rgba(132, 204, 22, 0.2)',
    badgeText: '#4d7c0f',
    badgeBorder: '#84cc16',
  },
  cyan: {
    name: 'H / K / L / M / N / W / Z Zone',
    prefixes: ['H', 'K', 'L', 'M', 'N', 'W', 'Z'],
    color: '#a5f3fc', // Soft PMS 631 C Cyan/Aqua
    corridorColor: '#ecfeff',
    accentColor: '#0891b2',
    badgeBg: 'rgba(6, 182, 212, 0.2)',
    badgeText: '#0e7490',
    badgeBorder: '#22d3ee',
  },
  outdoor: {
    name: 'Outdoor & Grounds',
    prefixes: ['OUTDOOR', 'GROUNDS', 'CAMPUS'],
    color: '#dcfce7',
    corridorColor: '#f0fdf4',
    accentColor: '#10b981',
    badgeBg: 'rgba(16, 185, 129, 0.2)',
    badgeText: '#059669',
    badgeBorder: '#34d399',
  },
};

/**
 * Determines the Fanshawe zone key based on space or building name/code.
 */
export function getBuildingGroupKey(name: string): string {
  if (!name) return 'cyan';
  const upper = name.toUpperCase();

  if (
    upper.includes('OUTDOOR') ||
    upper.includes('GROUNDS') ||
    upper.includes('EXTERIOR')
  ) {
    return 'outdoor';
  }
  if (upper.includes('STUDENT CENTRE') || upper.includes('STUDENT CENTER') || /\bSC\b/.test(upper)) {
    return 'gold';
  }
  if (/\bR[123]\b/.test(upper) || upper.includes('RESIDENCE')) {
    return 'gold';
  }

  // Exact building code token (e.g. "B Building", "Building E", "M")
  const match = upper.match(/\b([A-Z]{1,2}\d?)\b/);
  if (match) {
    const code = match[1];
    if (['G', 'J', 'SC', 'R1', 'R2', 'R3', 'R'].includes(code)) return 'gold';
    if (['B', 'C', 'T'].includes(code)) return 'orange';
    if (['A', 'D', 'E', 'F'].includes(code)) return 'olive';
    if (['H', 'K', 'L', 'M', 'N', 'W', 'Z'].includes(code)) return 'cyan';
  }

  // Room prefix fallback (e.g. "G1002", "A2010", "N1001")
  const roomMatch = upper.match(/^([A-Z]{1,2})\d/);
  if (roomMatch) {
    const code = roomMatch[1];
    if (['G', 'J', 'SC', 'R'].includes(code)) return 'gold';
    if (['B', 'C', 'T'].includes(code)) return 'orange';
    if (['A', 'D', 'E', 'F'].includes(code)) return 'olive';
    if (['H', 'K', 'L', 'M', 'N', 'W', 'Z'].includes(code)) return 'cyan';
  }

  return 'cyan';
}

/**
 * Extracts a concise 1-3 character building code for badges.
 */
export function getBuildingCode(name: string): string {
  if (!name) return 'BD';
  const upper = name.toUpperCase();
  if (upper.includes('STUDENT CENTRE') || upper.includes('STUDENT CENTER')) return 'SC';
  if (upper.includes('OUTDOOR') || upper.includes('GROUNDS')) return 'OUT';

  const resMatch = upper.match(/\b(R[123])\b/);
  if (resMatch) return resMatch[1];

  const match = upper.match(/\b([A-Z]{1,2})\b/);
  if (match && match[1] !== 'BD' && match[1] !== 'FL') return match[1];

  return name.trim().slice(0, 2).toUpperCase();
}

interface SpaceComputedStyle {
  color: string;
  hoverColor: string;
  interactive: boolean;
}

const baseStyleBySpaceId = new Map<string, SpaceComputedStyle>();
let highlightedSelectionSpace: Space | null = null;
let highlightedCategorySpaces: Space[] = [];

function computeSpaceStyle(space: Space, group: ColorGroup, isOutdoor: boolean): SpaceComputedStyle {
  if (isOutdoor) {
    return {
      color: group.color,
      hoverColor: group.color,
      interactive: false,
    };
  }

  const rawName = (space.name || '').trim();
  const lower = rawName.toLowerCase();

  // Corridors, hallways, concourses, and unnamed circulation geometry get crisp light floor styling
  const isCorridor =
    !rawName ||
    lower.includes('corridor') ||
    lower.includes('hallway') ||
    lower.includes('walkway') ||
    lower.includes('concourse') ||
    lower.includes('vestibule') ||
    lower.includes('lobby');

  if (isCorridor && !lower.match(/\b[a-z]{1,2}\d{3,4}\b/)) {
    return {
      color: group.corridorColor,
      hoverColor: rawName ? '#e2e8f0' : group.corridorColor,
      interactive: Boolean(rawName),
    };
  }

  if (lower.includes('washroom') || lower.includes('restroom') || lower.includes('toilet')) {
    return {
      color: '#ccfbf1',
      hoverColor: '#99f6e4',
      interactive: true,
    };
  }

  if (lower.includes('elevator') || lower.includes('lift')) {
    return {
      color: '#dbeafe',
      hoverColor: '#93c5fd',
      interactive: true,
    };
  }

  if (lower.includes('stair')) {
    return {
      color: '#fef3c7',
      hoverColor: '#fde68a',
      interactive: true,
    };
  }

  if (
    lower.includes('cafe') ||
    lower.includes('tim hortons') ||
    lower.includes('starbucks') ||
    lower.includes('subway') ||
    lower.includes('dining') ||
    lower.includes('food') ||
    lower.includes('oasis')
  ) {
    return {
      color: '#ffedd5',
      hoverColor: '#fed7aa',
      interactive: true,
    };
  }

  return {
    color: group.color,
    hoverColor: '#fecdd3',
    interactive: true,
  };
}

export function getSpaceColor(space: Space): string {
  const cached = baseStyleBySpaceId.get(space.id);
  if (cached) return cached.color;
  const buildingName = space.floor?.floorStack?.name || space.floor?.name || space.name || '';
  const groupKey = getBuildingGroupKey(buildingName);
  return COLOR_GROUPS[groupKey]?.color || '#a5f3fc';
}

/**
 * Styles all spaces once on initialization with Fanshawe zone colors and architectural hierarchy
 * (light circulation corridors vs. zone-colored rooms vs. semantic amenities).
 */
export function applySpaceColors(view: MapView, data: MapData): void {
  baseStyleBySpaceId.clear();
  const floorStacks = data.getByType('floor-stack') as FloorStack[];
  const spaces = data.getByType('space');
  const styledSpaceIds = new Set<string>();

  const spacesByFloorId = new Map<string, Space[]>();
  spaces.forEach((s) => {
    if (s.floor?.id) {
      const list = spacesByFloorId.get(s.floor.id) || [];
      list.push(s);
      spacesByFloorId.set(s.floor.id, list);
    }
  });

  floorStacks.forEach((building) => {
    const groupKey = getBuildingGroupKey(building.name);
    const group = COLOR_GROUPS[groupKey] || COLOR_GROUPS.cyan;
    const isOutdoor = groupKey === 'outdoor';

    building.floors?.forEach((floor) => {
      const spacesOnFloor = spacesByFloorId.get(floor.id) || [];
      spacesOnFloor.forEach((space) => {
        const style = computeSpaceStyle(space, group, isOutdoor);
        baseStyleBySpaceId.set(space.id, style);
        try {
          view.updateState(space, style);
          styledSpaceIds.add(space.id);
        } catch (e) { }
      });
    });
  });

  spaces.forEach((space) => {
    if (!styledSpaceIds.has(space.id)) {
      const buildingName = space.floor?.floorStack?.name || space.floor?.name || space.name || '';
      const groupKey = getBuildingGroupKey(buildingName);
      const group = COLOR_GROUPS[groupKey] || COLOR_GROUPS.cyan;
      const isOutdoor = groupKey === 'outdoor';
      const style = computeSpaceStyle(space, group, isOutdoor);
      baseStyleBySpaceId.set(space.id, style);
      try {
        view.updateState(space, style);
      } catch (e) { }
    }
  });
}

function resolvePrimarySpace(item: any): Space | null {
  if (!item) return null;
  if (item.__type === 'space' || (item.id && item.floor && !item.spaces && !item.locations)) {
    return item as Space;
  }
  if (item.space) return item.space as Space;
  if (Array.isArray(item.spaces) && item.spaces.length > 0) return item.spaces[0] as Space;
  if (Array.isArray(item.locations) && item.locations[0]?.spaces?.[0]) {
    return item.locations[0].spaces[0] as Space;
  }
  return null;
}

/**
 * Highlights a selected space polygon in Fanshawe Crimson Rose and restores previous selection.
 */
export function highlightSelectedSpace(view: MapView | null, item: any | null): void {
  if (!view) return;

  if (highlightedSelectionSpace) {
    const prevBase = baseStyleBySpaceId.get(highlightedSelectionSpace.id);
    if (prevBase) {
      try {
        view.updateState(highlightedSelectionSpace, prevBase);
      } catch (e) { }
    }
    highlightedSelectionSpace = null;
  }

  const nextSpace = resolvePrimarySpace(item);
  if (nextSpace && baseStyleBySpaceId.has(nextSpace.id)) {
    highlightedSelectionSpace = nextSpace;
    try {
      view.updateState(nextSpace, {
        color: '#fda4af',
        hoverColor: '#fb7185',
      });
    } catch (e) { }
  }
}

/**
 * Highlights all spaces matching an active quick-filter category on the map, or clears when empty.
 */
export function highlightCategorySpaces(
  view: MapView | null,
  spaces: Space[]
): void {
  if (!view) return;

  if (highlightedCategorySpaces.length > 0) {
    highlightedCategorySpaces.forEach((sp) => {
      if (highlightedSelectionSpace?.id === sp.id) return;
      const base = baseStyleBySpaceId.get(sp.id);
      if (base) {
        try {
          view.updateState(sp, base);
        } catch (e) { }
      }
    });
    highlightedCategorySpaces = [];
  }

  if (spaces.length === 0) return;

  highlightedCategorySpaces = spaces;
  spaces.forEach((sp) => {
    if (highlightedSelectionSpace?.id === sp.id) return;
    try {
      view.updateState(sp, {
        color: '#93c5fd',
        hoverColor: '#60a5fa',
      });
    } catch (e) { }
  });
}

export const ZOOM_DETAIL_THRESHOLD = 18.4;

export interface ProgressiveLabelingController {
  updateZoom: (zoomLevel: number) => void;
  destroy: () => void;
}

/**
 * Initializes building-first labels, geometric centroid badges, and official Fanshawe POI pictograms.
 * - At zoom < 18.4: displays crisp building badges at each building's centroid; room labels hidden.
 * - At zoom >= 18.4: room labels & Fanshawe POI icons fade in; building badges compact & soften so rooms aren't occluded.
 */
export function initProgressiveLabeling(
  view: MapView,
  data: MapData,
  onBuildingSelect?: (buildingId: string) => void,
  CoordinateCtor?: new (lat: number, lon: number, floorId?: string) => any
): ProgressiveLabelingController {
  const roomLabelsByFloor = new Map<string, Label[]>();
  const allRoomLabels: Label[] = [];
  const buildingMarkers: { marker: Marker; elementId: string; buildingId: string }[] = [];
  const poiMarkers: { marker: Marker; elementId: string; floorId: string }[] = [];

  const getPoiBadgeConfig = (name: string): { bg: string; svg: string } | null => {
    const lower = name.toLowerCase();
    if (lower.includes('accessible') && (lower.includes('washroom') || lower.includes('restroom'))) {
      return {
        bg: '#0284c7',
        svg: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2"/><path d="M12 7v5l3.5 2M12 10H8v3.5"/><circle cx="10" cy="17.5" r="3.5"/></svg>`,
      };
    }
    if (lower.includes('washroom') || lower.includes('restroom') || lower.includes('toilet')) {
      return {
        bg: '#0d9488',
        svg: `<svg width="12" height="12" viewBox="6 6 36.6 36.6" fill="white"><path d="M33.15,10.74H15.34c-.27,0-.49.22-.49.49v10.44c0,.27.22.49.49.49h17.81c.27,0,.48-.22.48-.49v-10.44c0-.27-.22-.49-.48-.49Z"/><path d="M31.97,26.52c-1.55.93-4.42,1.56-7.71,1.56h-.04c-3.29,0-6.17-.63-7.71-1.56-.59-.36-1.21-.54-1.21-.21,0,.22,0,.44.03.66.38,4.06,4.21,7.24,8.89,7.24h.04c4.68,0,8.51-3.19,8.89-7.24.02-.22.03-.44.03-.66,0-.33-.62-.15-1.21.21Z"/><path d="M29.05,34.08c-1.37.76-2.98,1.2-4.71,1.2-1.73,0-3.34-.44-4.71-1.2l-.68,5.85h10.78l-.68-5.85Z"/></svg>`,
      };
    }
    if (lower.includes('elevator') || lower.includes('lift')) {
      return {
        bg: '#1d4ed8',
        svg: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15l5 5 5-5M7 9l5-5 5 5"/></svg>`,
      };
    }
    if (lower.includes('stair')) {
      return {
        bg: '#d97706',
        svg: `<svg width="11" height="11" viewBox="7 8 35 33" fill="white"><path d="M40.5,11.21v3.2h-6.08v6.08h-6.08v6.08h-6.08v6.08h-6.08v6.08h-7.87v-3.2h6.08v-6.08h6.08v-6.08h6.08v-6.08h6.08v-6.08h7.88Z"/></svg>`,
      };
    }
    if (
      lower.includes('cafe') ||
      lower.includes('tim hortons') ||
      lower.includes('starbucks') ||
      lower.includes('subway') ||
      lower.includes('dining') ||
      lower.includes('food') ||
      lower.includes('oasis')
    ) {
      return {
        bg: '#ea580c',
        svg: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg>`,
      };
    }
    if (lower.includes('bus')) {
      return {
        bg: '#b91c1c',
        svg: `<svg width="12" height="12" viewBox="8 6 33 37" fill="white"><path d="M32.13,37.09v2.26c0,1.04.85,1.89,1.89,1.89s1.89-.84,1.89-1.89v-2.26h2.49v-13.37l-.97-9.46c-.32-3-1.01-3.87-3.12-4.87-3.03-1.43-6.41-2.02-9.98-2.02s-6.95.59-9.98,2.02c-2.11.99-2.8,1.87-3.11,4.87l-.97,9.46v13.37h2.49v2.26c0,1.04.84,1.89,1.89,1.89s1.89-.84,1.89-1.89v-2.26h15.65Z"/></svg>`,
      };
    }
    if (lower.includes('parking')) {
      return {
        bg: '#4338ca',
        svg: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 16V8h4a2.5 2.5 0 0 1 0 5H9"/></svg>`,
      };
    }
    return null;
  };

  // 1. Create Room Labels (starting disabled at campus zoom) and POI badges
  const spaces = data.getByType('space');
  const initiallyDetailed = view.Camera.zoomLevel >= ZOOM_DETAIL_THRESHOLD;

  spaces.forEach((space) => {
    const trimmedName = space.name?.trim();
    if (!trimmedName) return;
    const lowerName = trimmedName.toLowerCase();
    // Skip generic corridor labels to keep floor plans uncluttered
    if (lowerName === 'corridor' || lowerName === 'hallway') return;

    const floorId = space.floor?.id || '';

    try {
      const label = view.Labels.add(space, trimmedName, {
        enabled: initiallyDetailed,
        interactive: false,
      });
      if (label) {
        allRoomLabels.push(label);
        if (floorId) {
          const list = roomLabelsByFloor.get(floorId) || [];
          list.push(label);
          roomLabelsByFloor.set(floorId, list);
        }
      }
    } catch (e) { }

    const poiConfig = getPoiBadgeConfig(trimmedName);
    if (poiConfig) {
      const poiElementId = `poi-badge-${space.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const poiHtml = `
        <div id="${poiElementId}" title="${trimmedName.replace(/"/g, '&quot;')}" style="
          width: 21px;
          height: 21px;
          border-radius: 50%;
          background: ${poiConfig.bg};
          border: 1.5px solid #ffffff;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          opacity: ${initiallyDetailed ? '1' : '0'};
          transform: ${initiallyDetailed ? 'scale(1)' : 'scale(0.75)'};
          transition: opacity 0.2s ease, transform 0.2s ease;
        ">${poiConfig.svg}</div>
      `;
      try {
        const targetObj = (space as any)?.center || space;
        const poiMarker = view.Markers.add(targetObj, poiHtml, {
          rank: 'medium',
          placement: 'center',
        });
        if (poiMarker) {
          poiMarkers.push({ marker: poiMarker, elementId: poiElementId, floorId });
        }
      } catch (e) { }
    }
  });

  // 2. Create Building Markers anchored at each building's true geometric centroid
  const floorStacks = data.getByType('floor-stack') as FloorStack[];
  floorStacks.forEach((building) => {
    if (!building.name || building.name.toLowerCase().includes('outdoor') || building.name.toLowerCase().includes('grounds')) {
      return;
    }

    const defaultFloor =
      building.floors.find((f) => f.elevation === 0 || f.name?.toLowerCase().includes('ground')) ||
      building.defaultFloor ||
      building.floors[0];

    const buildingSpaces = spaces.filter(
      (s) => s.floor?.id === defaultFloor?.id || s.floor?.floorStack?.id === building.id
    );
    if (buildingSpaces.length === 0) return;

    // Compute geometric centroid across all space centers on this building's default floor
    const floorSpaces = buildingSpaces.filter((s) => s.floor?.id === defaultFloor?.id);
    const sampleSpaces = floorSpaces.length > 0 ? floorSpaces : buildingSpaces;

    let sumLat = 0;
    let sumLon = 0;
    let coordCount = 0;
    sampleSpaces.forEach((s) => {
      const c = (s as any)?.center;
      if (c && typeof c.latitude === 'number' && typeof c.longitude === 'number') {
        sumLat += c.latitude;
        sumLon += c.longitude;
        coordCount++;
      }
    });

    let anchorTarget: any = sampleSpaces[Math.floor(sampleSpaces.length / 2)];
    if (coordCount > 0 && defaultFloor) {
      const avgLat = sumLat / coordCount;
      const avgLon = sumLon / coordCount;
      try {
        if (CoordinateCtor) {
          anchorTarget = new CoordinateCtor(avgLat, avgLon, defaultFloor.id);
        } else {
          throw new Error('No Coordinate ctor');
        }
      } catch (e) {
        // Fallback to space closest to centroid
        let bestDist = Infinity;
        sampleSpaces.forEach((s) => {
          const c = (s as any)?.center;
          if (c) {
            const d = (c.latitude - avgLat) ** 2 + (c.longitude - avgLon) ** 2;
            if (d < bestDist) {
              bestDist = d;
              anchorTarget = c;
            }
          }
        });
      }
    }

    const groupKey = getBuildingGroupKey(building.name);
    const group = COLOR_GROUPS[groupKey] || COLOR_GROUPS.cyan;
    const code = getBuildingCode(building.name);
    const elementId = `building-marker-${building.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

    const htmlContent = `
      <div id="${elementId}" class="building-marker-badge" data-building-id="${building.id}" style="
        background: rgba(15, 23, 42, 0.92);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1.5px solid ${group.badgeBorder};
        border-radius: 9999px;
        padding: 4px 11px 4px 5px;
        color: white;
        font-family: system-ui, -apple-system, sans-serif;
        box-shadow: 0 6px 16px rgba(15, 23, 42, 0.26);
        display: flex;
        align-items: center;
        gap: 7px;
        cursor: pointer;
        transition: opacity 0.22s ease, transform 0.22s ease;
        pointer-events: auto;
        white-space: nowrap;
        user-select: none;
      ">
        <span style="
          background: ${group.accentColor};
          color: #ffffff;
          font-weight: 800;
          font-size: 11px;
          padding: 2px 7px;
          border-radius: 9999px;
          letter-spacing: 0.4px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.22);
        ">${code}</span>
        <span class="building-marker-label" style="
          font-size: 12px;
          font-weight: 600;
          color: #ffffff;
          letter-spacing: 0.15px;
        ">${building.name}</span>
      </div>
    `;

    try {
      const marker = view.Markers.add(anchorTarget, htmlContent, {
        rank: 'always-visible',
        placement: 'center',
      });
      if (marker) {
        buildingMarkers.push({ marker, elementId, buildingId: building.id });
      }
    } catch (e) {
      console.warn('Failed to add building marker:', building.name, e);
    }
  });

  const handleMarkerClick = (e: MouseEvent) => {
    const target = (e.target as HTMLElement)?.closest('.building-marker-badge') as HTMLElement;
    if (target) {
      const bId = target.getAttribute('data-building-id');
      if (bId && onBuildingSelect) {
        onBuildingSelect(bId);
      }
    }
  };
  document.addEventListener('click', handleMarkerClick);

  let isDetailState: boolean | null = null;

  const updateZoom = (zoomLevel: number) => {
    const shouldShowDetails = zoomLevel >= ZOOM_DETAIL_THRESHOLD;
    if (shouldShowDetails === isDetailState) return;
    isDetailState = shouldShowDetails;

    // Toggle Room Labels cleanly on threshold change
    allRoomLabels.forEach((label) => {
      try {
        view.updateState(label, { enabled: shouldShowDetails });
      } catch (e) { }
    });

    // At room-detail zoom (>= 18.4), soften and make building pills click-through so rooms underneath are clickable and readable
    buildingMarkers.forEach(({ elementId }) => {
      const el = document.getElementById(elementId);
      if (el) {
        el.style.opacity = shouldShowDetails ? '0.28' : '1';
        el.style.transform = shouldShowDetails ? 'scale(0.86)' : 'scale(1)';
        el.style.pointerEvents = shouldShowDetails ? 'none' : 'auto';
      }
    });

    poiMarkers.forEach(({ elementId }) => {
      const el = document.getElementById(elementId);
      if (el) {
        el.style.opacity = shouldShowDetails ? '1' : '0';
        el.style.transform = shouldShowDetails ? 'scale(1)' : 'scale(0.75)';
      }
    });
  };

  updateZoom(view.Camera.zoomLevel);

  const cameraListener = (transform: any) => {
    const zoom = transform?.zoomLevel ?? view.Camera.zoomLevel;
    updateZoom(zoom);
  };

  view.on('camera-change', cameraListener);

  return {
    updateZoom,
    destroy: () => {
      document.removeEventListener('click', handleMarkerClick);
      try {
        view.off?.('camera-change', cameraListener);
      } catch (e) { }
    },
  };
}
