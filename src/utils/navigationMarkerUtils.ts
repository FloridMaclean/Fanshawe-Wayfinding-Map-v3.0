import type { MapView, Marker, Path } from '@mappedin/mappedin-js';
import { getMarkerTarget } from './searchMarkerUtils';
import type { ConnectionKind, ParsedRouteStep, VerticalDirection } from './routeUtils';

let activeStepMarker: Marker | null = null;
let activeSegmentOverlayPath: Path | null = null;
let waypointMarkers: Marker[] = [];
let waypointClickHandler: ((e: MouseEvent) => void) | null = null;

/**
 * Base full-route path styling: softer sky-blue overview line so the active step's
 * bold royal-blue animated overlay stands out unmistakably on top of it.
 */
export function getNavigationDrawOptions(animatePathDrawing: boolean) {
  return {
    setMapToDeparture: animatePathDrawing,
    setMapOnConnectionClick: true,
    animatePathDrawing,
    pathOptions: {
      color: '#60a5fa',
      accentColor: '#ffffff',
      displayArrowsOnPath: true,
      animateArrowsOnPath: false,
      flattenPath: true,
      showPulse: false,
      drawDuration: 650,
      width: 1.35,
      __EXPERIMENTAL__CONNECTION_COLOR: '#f59e0b',
      __EXPERIMENTAL__CONNECTION_DASHED: true,
    },
    markerOptions: {
      departureColor: '#1d4ed8',
      destinationColor: '#d9232e',
      animated: true,
    },
  };
}

/**
 * Removes the highlighted active-step path overlay from the map.
 */
export function clearHighlightedStepOnPath(mapView: MapView | null): void {
  if (!mapView) return;
  if (activeSegmentOverlayPath) {
    try {
      mapView.Paths.remove(activeSegmentOverlayPath);
    } catch (e) { }
    activeSegmentOverlayPath = null;
  }
  try {
    mapView.Navigation.clearHighlightedPathSection();
  } catch (e) { }
}

/**
 * Draws a high-contrast animated directional path overlay specifically for the
 * user's current step so they can immediately trace this exact stretch on the map.
 */
export function drawActiveStepSegmentOverlay(
  mapView: MapView | null,
  step: ParsedRouteStep | undefined,
  activeDirections?: any
): void {
  if (!mapView) return;
  clearHighlightedStepOnPath(mapView);

  if (!step) return;

  const coords = Array.isArray(step.pathCoordinates) ? step.pathCoordinates : [];
  if (coords.length >= 2) {
    try {
      const overlayColor = step.isFloorChange
        ? '#d97706'
        : step.isBuildingChange
          ? '#0d9488'
          : '#1d4ed8';

      activeSegmentOverlayPath = mapView.Paths.add(coords, {
        color: overlayColor,
        accentColor: '#ffffff',
        width: 2.35,
        flattenPath: true,
        displayArrowsOnPath: true,
        animateArrowsOnPath: true,
        animateDrawing: false,
        showPulse: true,
        pulseIterations: 99,
        pulsePauseDuration: 650,
      });
      return;
    } catch (e) {
      // Fall back to highlightPathSection if Paths.add fails on edge coordinates
    }
  }

  // Fallback for 2-point highlight
  if (activeDirections && step.coordinate && step.endCoordinate) {
    try {
      mapView.Navigation.highlightPathSection(step.coordinate, step.endCoordinate, {
        color: '#1d4ed8',
        widthMultiplier: 1.6,
        animationDuration: 500,
        displayArrowsOnPath: true,
      });
    } catch (e) { }
  }
}

/**
 * Clears all numbered turn waypoint dots along the map route line.
 */
export function clearRouteWaypointMarkers(mapView: MapView | null): void {
  if (waypointMarkers.length > 0 && mapView) {
    for (const m of waypointMarkers) {
      try {
        mapView.Markers.remove(m);
      } catch (e) { }
    }
  }
  waypointMarkers = [];
  if (waypointClickHandler && typeof document !== 'undefined') {
    document.removeEventListener('click', waypointClickHandler);
    waypointClickHandler = null;
  }
}

/**
 * Places clickable numbered waypoint dots (1, 2, 3...) along the map route line
 * for every step on the currently visible floor, visually linking the sidebar list
 * directly to each turn on the map!
 */
export function renderRouteWaypointMarkers(
  mapView: MapView | null,
  steps: ParsedRouteStep[],
  activeStepIndex: number,
  visibleFloorId: string | undefined,
  onSelectStep?: (stepIndex: number) => void
): void {
  clearRouteWaypointMarkers(mapView);
  if (!mapView || !steps || steps.length === 0) return;

  if (onSelectStep && typeof document !== 'undefined') {
    waypointClickHandler = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement)?.closest('.route-waypoint-dot') as HTMLElement | null;
      if (!btn) return;
      const idxAttr = btn.getAttribute('data-step-index');
      if (idxAttr !== null) {
        const parsed = Number(idxAttr);
        if (!Number.isNaN(parsed)) {
          e.stopPropagation();
          onSelectStep(parsed);
        }
      }
    };
    document.addEventListener('click', waypointClickHandler);
  }

  steps.forEach((step) => {
    // Active step gets the full callout badge via showStepMarker; skip duplicate small dot
    if (step.index === activeStepIndex) return;
    // Only render dots for the floor currently being viewed so off-floor dots don't float
    if (visibleFloorId && step.floorId && step.floorId !== visibleFloorId) return;
    if (!step.coordinate) return;

    const isCompleted = step.index < activeStepIndex;
    const bg = isCompleted
      ? '#64748b'
      : step.isFloorChange
        ? '#d97706'
        : step.isBuildingChange
          ? '#0d9488'
          : '#1e40af';

    const innerLabel = isCompleted ? '✓' : `${step.index + 1}`;
    const safeTitle = step.instruction
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const dotHtml = `
      <button
        type="button"
        class="route-waypoint-dot"
        data-step-index="${step.index}"
        title="Step ${step.index + 1}: ${safeTitle}"
        style="
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: ${bg};
          color: #ffffff;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.32);
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 11px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          pointer-events: auto;
          padding: 0;
          opacity: ${isCompleted ? '0.78' : '0.96'};
          transition: transform 0.15s ease;
        "
      >${innerLabel}</button>
    `;

    try {
      const marker = mapView.Markers.add(getMarkerTarget(step.coordinate), dotHtml, {
        rank: 'high',
        placement: 'center',
      });
      if (marker) waypointMarkers.push(marker);
    } catch (e) { }
  });
}

/**
 * Removes any active step indicator marker from the map.
 */
export function clearStepMarker(mapView: MapView | null): void {
  if (activeStepMarker && mapView) {
    try {
      mapView.Markers.remove(activeStepMarker);
    } catch (e) {
      console.warn('Failed to remove step marker:', e);
    }
    activeStepMarker = null;
  }
}

export interface StepMarkerOptions {
  isFloorChange?: boolean;
  isBuildingChange?: boolean;
  verticalDirection?: VerticalDirection;
  connectionKind?: ConnectionKind;
  floorName?: string;
  subtitle?: string;
}

/**
 * Adds the active step callout pill on the map anchored right at the current step's turn point,
 * with a matching step number badge (`1`, `2`, `3`...) so it pairs 1:1 with the sidebar card.
 */
export function showStepMarker(
  mapView: MapView | null,
  target: any,
  stepIndex: number,
  instructionText: string,
  options?: StepMarkerOptions
): Marker | null {
  if (!mapView || !target) return null;

  clearStepMarker(mapView);

  const isFloorChange = options?.isFloorChange;
  const isBuildingChange = options?.isBuildingChange;
  const subLabel = options?.subtitle || options?.floorName;

  const safeText = (instructionText || `Step ${stepIndex + 1}`)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const safeSubLabel = subLabel
    ? subLabel
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
    : '';

  const badgeBg = isFloorChange
    ? '#d97706'
    : isBuildingChange
      ? '#0d9488'
      : '#1d4ed8';

  const subColor = isFloorChange
    ? '#fef3c7'
    : isBuildingChange
      ? '#ccfbf1'
      : '#dbeafe';

  const htmlContent = `
    <div class="navigation-step-marker" style="
      position: relative;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
      user-select: none;
      z-index: 9999;
      filter: drop-shadow(0 6px 16px rgba(15, 23, 42, 0.32));
    ">
      <div style="
        display: flex;
        align-items: center;
        gap: 8px;
        background-color: ${badgeBg};
        color: #ffffff;
        padding: 6px 13px 6px 7px;
        border-radius: 9999px;
        border: 2px solid #ffffff;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-weight: 700;
        font-size: 12.5px;
        line-height: 1.2;
        white-space: nowrap;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      ">
        <span style="
          background-color: #ffffff;
          color: ${badgeBg};
          min-width: 22px;
          height: 22px;
          padding: 0 5px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11.5px;
          font-weight: 900;
          flex-shrink: 0;
          box-shadow: 0 1px 2px rgba(0,0,0,0.18);
        ">${stepIndex + 1}</span>
        <div style="display: flex; flex-direction: column;">
          <span style="max-width: 245px; overflow: hidden; text-overflow: ellipsis;">${safeText}</span>
          ${safeSubLabel ? `<span style="font-size: 10px; opacity: 0.96; font-weight: 700; color: ${subColor}; max-width: 245px; overflow: hidden; text-overflow: ellipsis;">${safeSubLabel}</span>` : ''}
        </div>
      </div>

      <div style="
        width: 0;
        height: 0;
        border-left: 6px solid transparent;
        border-right: 6px solid transparent;
        border-top: 7px solid ${badgeBg};
        margin-top: -1px;
      "></div>
    </div>
  `;

  const targetObj = getMarkerTarget(target);

  try {
    const marker = mapView.Markers.add(targetObj, htmlContent, {
      rank: 'always-visible',
      placement: 'bottom',
    });
    activeStepMarker = marker;
    return marker;
  } catch (e) {
    console.warn('Failed to add navigation step marker to map:', e);
    return null;
  }
}
