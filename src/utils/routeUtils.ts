import type { Floor, FloorStack, MapData, MapView } from '@mappedin/mappedin-js';
import { getBuildingCode } from './mapStyleUtils';
import { getReadableLocationName } from './searchMarkerUtils';

export type VerticalDirection = 'up' | 'down' | null;
export type ConnectionKind = 'elevator' | 'stairs' | 'escalator' | 'ramp' | 'bridge' | 'door' | null;

export type StepManeuverType =
  | 'depart'
  | 'arrive'
  | 'turn-left'
  | 'turn-right'
  | 'slight-left'
  | 'slight-right'
  | 'straight'
  | 'elevator'
  | 'stairs'
  | 'building-enter'
  | 'outdoor-exit';

export interface ParsedRouteStep {
  index: number;
  rawInstructionIndexes: number[];
  instruction: string;
  subtext?: string;
  landmarkName?: string;
  distanceMeters: number;
  pacesCount: number;
  distanceText: string;
  durationText: string;
  coordinate: any;
  endCoordinate?: any;
  pathCoordinates: any[];
  headingDegrees: number | null;
  floor?: Floor;
  fromFloor?: Floor;
  toFloor?: Floor;
  floorId: string;
  floorName: string;
  buildingId: string;
  buildingName: string;
  buildingCode: string;
  isOutdoor: boolean;
  isFloorChange: boolean;
  verticalDirection: VerticalDirection;
  connectionKind: ConnectionKind;
  isBuildingChange: boolean;
  fromBuildingName?: string;
  toBuildingName?: string;
  maneuverType: StepManeuverType;
}

export interface RouteLeg {
  legIndex: number;
  buildingId: string;
  buildingName: string;
  buildingCode: string;
  floorId: string;
  floorName: string;
  isOutdoor: boolean;
  startStepIndex: number;
  endStepIndex: number;
  distanceMeters: number;
  steps: ParsedRouteStep[];
  transitionSummary?: string;
  transitionKind?: 'elevator' | 'stairs' | 'building' | 'outdoor';
  transitionDirection?: VerticalDirection;
}

export interface RouteSummary {
  totalDistanceMeters: number;
  formattedDistance: string;
  estimatedMinutes: number;
  buildingCount: number;
  buildingsVisited: string[];
  floorChangeCount: number;
  usesStairs: boolean;
  usesElevator: boolean;
  goesOutdoors: boolean;
  legs: RouteLeg[];
  steps: ParsedRouteStep[];
}

export function extractFloorFromItem(loc: any): Floor | undefined {
  if (!loc) return undefined;
  return (
    loc?.floor ||
    loc?.location?.floor ||
    (Array.isArray(loc?.locations) && loc.locations[0]?.floor) ||
    loc?.space?.floor ||
    (Array.isArray(loc?.spaces) && loc.spaces[0]?.floor)
  );
}

function isOutdoorStackName(name?: string): boolean {
  if (!name) return false;
  const lower = name.toLowerCase();
  return lower.includes('outdoor') || lower.includes('grounds') || lower.includes('exterior');
}

function formatShortBuildingName(raw?: string): string {
  if (!raw) return 'Campus';
  const trimmed = raw.trim();
  if (isOutdoorStackName(trimmed)) return 'Outdoor Walkway';
  if (/^[A-Z0-9]{1,3}$/i.test(trimmed)) return `Building ${trimmed.toUpperCase()}`;
  return trimmed;
}

function formatFloorLabel(floor?: Floor): string {
  if (!floor?.name) return 'Ground';
  const trimmed = floor.name.trim();
  if (/^\d+$/.test(trimmed)) return `Floor ${trimmed}`;
  return trimmed;
}

function detectConnectionKind(inst: any): ConnectionKind {
  const rawConn = String(
    inst?.action?.connection?.type ||
    inst?.action?.connectionType ||
    inst?.action?.connection?.name ||
    ''
  ).toLowerCase();

  if (rawConn.includes('elevator') || rawConn.includes('lift')) return 'elevator';
  if (rawConn.includes('escalator')) return 'escalator';
  if (rawConn.includes('ramp')) return 'ramp';
  if (rawConn.includes('stair') || rawConn.includes('ladder') || rawConn.includes('slide')) {
    return 'stairs';
  }
  if (rawConn.includes('bridge') || rawConn.includes('link') || rawConn.includes('tunnel')) {
    return 'bridge';
  }
  if (
    rawConn.includes('door') ||
    rawConn.includes('vortex') ||
    rawConn.includes('portal') ||
    rawConn.includes('security')
  ) {
    return 'door';
  }
  return null;
}

function detectVerticalDirection(
  inst: any,
  fromFloor?: Floor,
  toFloor?: Floor
): VerticalDirection {
  const explicit = String(inst?.action?.direction || '').toLowerCase();
  if (explicit === 'up') return 'up';
  if (explicit === 'down') return 'down';
  if (
    fromFloor &&
    toFloor &&
    typeof fromFloor.elevation === 'number' &&
    typeof toFloor.elevation === 'number'
  ) {
    if (toFloor.elevation > fromFloor.elevation) return 'up';
    if (toFloor.elevation < fromFloor.elevation) return 'down';
  }
  return null;
}

function planarDistanceMeters(a: any, b: any): number {
  if (
    !a ||
    !b ||
    typeof a.latitude !== 'number' ||
    typeof a.longitude !== 'number' ||
    typeof b.latitude !== 'number' ||
    typeof b.longitude !== 'number'
  ) {
    return Infinity;
  }
  const R = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const cosLat = Math.cos(((a.latitude + b.latitude) * 0.5 * Math.PI) / 180);
  return Math.sqrt((dLon * cosLat * R) ** 2 + (dLat * R) ** 2);
}

/**
 * Computes compass bearing in degrees [0, 360) clockwise from North between two coordinates.
 */
export function computeBearingDegrees(from: any, to: any): number | null {
  if (
    !from ||
    !to ||
    typeof from.latitude !== 'number' ||
    typeof from.longitude !== 'number' ||
    typeof to.latitude !== 'number' ||
    typeof to.longitude !== 'number'
  ) {
    return null;
  }
  const dist = planarDistanceMeters(from, to);
  if (dist < 0.8) return null;

  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const dLon = ((to.longitude - from.longitude) * Math.PI) / 180;

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

interface LandmarkCandidate {
  name: string;
  latitude: number;
  longitude: number;
}

function buildFloorLandmarksMap(
  mapData: MapData | null | undefined,
  excludeNames: Set<string>
): Map<string, LandmarkCandidate[]> {
  const byFloor = new Map<string, LandmarkCandidate[]>();
  if (!mapData) return byFloor;

  try {
    const spaces = mapData.getByType('space');
    for (const sp of spaces) {
      const rawName = (sp.name || '').trim();
      if (!rawName) continue;
      const lower = rawName.toLowerCase();
      if (
        excludeNames.has(lower) ||
        lower.includes('corridor') ||
        lower.includes('hallway') ||
        lower.includes('stair') ||
        lower.includes('elevator') ||
        lower.includes('vestibule') ||
        lower.includes('mechanical') ||
        lower.includes('janitor') ||
        lower.includes('storage') ||
        /^(s_[0-9a-f]{8,}|[0-9a-f]{24})$/i.test(rawName)
      ) {
        continue;
      }

      const center = (sp as any)?.center;
      const floorId = sp.floor?.id;
      if (
        floorId &&
        center &&
        typeof center.latitude === 'number' &&
        typeof center.longitude === 'number'
      ) {
        const list = byFloor.get(floorId) || [];
        list.push({
          name: rawName,
          latitude: center.latitude,
          longitude: center.longitude,
        });
        byFloor.set(floorId, list);
      }
    }
  } catch (e) { }

  return byFloor;
}

function findNearestLandmark(
  landmarksByFloor: Map<string, LandmarkCandidate[]>,
  floorId: string,
  coord: any,
  maxRadiusMeters = 14
): string | undefined {
  if (!floorId || !coord || typeof coord.latitude !== 'number') return undefined;
  const candidates = landmarksByFloor.get(floorId);
  if (!candidates || candidates.length === 0) return undefined;

  let bestName: string | undefined;
  let bestDist = maxRadiusMeters;

  for (const cand of candidates) {
    const d = planarDistanceMeters(coord, cand);
    if (d < bestDist) {
      bestDist = d;
      bestName = cand.name;
    }
  }
  return bestName;
}

function formatDistanceText(meters: number): string {
  if (meters <= 0) return '';
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDurationText(meters: number, isFloorChange: boolean, connKind: ConnectionKind): string {
  let seconds = meters / 1.25;
  if (isFloorChange) {
    seconds += connKind === 'elevator' ? 35 : 18;
  }
  return seconds >= 55 ? `${Math.max(1, Math.round(seconds / 60))} min` : '< 1 min';
}

function turnVerbFromBearing(bearing: string): {
  phrase: string;
  maneuver: StepManeuverType;
  isSlight: boolean;
} {
  const b = (bearing || '').toLowerCase();
  if (b.includes('slight') && b.includes('left')) {
    return { phrase: 'keep slightly left', maneuver: 'slight-left', isSlight: true };
  }
  if (b.includes('slight') && b.includes('right')) {
    return { phrase: 'keep slightly right', maneuver: 'slight-right', isSlight: true };
  }
  if (b.includes('left')) {
    return { phrase: 'turn left', maneuver: 'turn-left', isSlight: false };
  }
  if (b.includes('right')) {
    return { phrase: 'turn right', maneuver: 'turn-right', isSlight: false };
  }
  return { phrase: 'walk straight', maneuver: 'straight', isSlight: true };
}

export function analyzeRoute(
  directions: any,
  originLocation: any,
  destinationLocation: any,
  mapData?: MapData | null
): RouteSummary | null {
  if (!directions || !Array.isArray(directions.instructions) || directions.instructions.length === 0) {
    return null;
  }

  const originName = getReadableLocationName(originLocation, 'Starting Point');
  const destName = getReadableLocationName(destinationLocation, 'Destination');
  const originFloor = extractFloorFromItem(originLocation);
  const destFloor = extractFloorFromItem(destinationLocation);

  const excludeLandmarks = new Set<string>([
    originName.toLowerCase(),
    destName.toLowerCase(),
  ]);
  const landmarksByFloor = buildFloorLandmarksMap(mapData, excludeLandmarks);

  const rawInstructions: any[] = directions.instructions;
  const allRouteCoords: any[] = Array.isArray(directions.coordinates)
    ? directions.coordinates
    : [];

  // Build fast Floor lookup by ID because Mappedin v6 Coordinates carry `floorId` rather than `floor`
  const floorsById = new Map<string, Floor>();
  if (mapData) {
    try {
      for (const fl of mapData.getByType('floor') as Floor[]) {
        if (fl?.id) floorsById.set(fl.id, fl);
      }
    } catch (e) { }
  }
  if (originFloor?.id) floorsById.set(originFloor.id, originFloor);
  if (destFloor?.id) floorsById.set(destFloor.id, destFloor);
  for (const inst of rawInstructions) {
    if (inst?.action?.fromFloor?.id) floorsById.set(inst.action.fromFloor.id, inst.action.fromFloor);
    if (inst?.action?.toFloor?.id) floorsById.set(inst.action.toFloor.id, inst.action.toFloor);
    if (inst?.node?.floor?.id) floorsById.set(inst.node.floor.id, inst.node.floor);
  }

  const resolveInstructionFloor = (inst: any): Floor | undefined =>
    inst?.coordinate?.floor ||
    (inst?.coordinate?.floorId ? floorsById.get(inst.coordinate.floorId) : undefined) ||
    inst?.node?.floor;

  // Mappedin v6 stores segment (idx -> idx + 1) distance on `rawInstructions[idx + 1].distance`
  const usesTrailingDistance =
    rawInstructions.length > 1 &&
    Math.round(rawInstructions[0]?.distance || 0) === 0 &&
    rawInstructions.some((ri: any, k: number) => k > 0 && (ri?.distance || 0) > 0);

  const getSegmentMeters = (idx: number): number => {
    if (usesTrailingDistance) {
      return idx + 1 < rawInstructions.length
        ? Math.max(0, Math.round(rawInstructions[idx + 1]?.distance || 0))
        : 0;
    }
    return Math.max(0, Math.round(rawInstructions[idx]?.distance || 0));
  };

  // Map each raw instruction monotonically to its closest index in directions.coordinates
  const instCoordIndices: number[] = [];
  let searchCursor = 0;
  for (let i = 0; i < rawInstructions.length; i++) {
    const targetC = rawInstructions[i]?.coordinate;
    if (!targetC || allRouteCoords.length === 0) {
      instCoordIndices.push(searchCursor);
      continue;
    }
    const targetFloorId = targetC.floorId || targetC.floor?.id;
    let bestIdx = searchCursor;
    let bestDist = Infinity;

    for (let cIdx = searchCursor; cIdx < allRouteCoords.length; cIdx++) {
      const rc = allRouteCoords[cIdx];
      const rcFloorId = rc?.floorId || rc?.floor?.id;
      if (targetFloorId && rcFloorId && targetFloorId !== rcFloorId) {
        if (bestDist < 3) break;
        continue;
      }
      const d = planarDistanceMeters(targetC, rc);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = cIdx;
        if (d < 0.25) break;
      }
    }
    instCoordIndices.push(bestIdx);
    searchCursor = bestIdx;
  }

  // First pass: parse raw nodes into intermediate items
  interface IntermediateStep {
    rawIndexes: number[];
    coordStartIdx: number;
    coordEndIdx: number;
    coordinate: any;
    distanceMeters: number;
    bearing: string;
    isFirst: boolean;
    isLast: boolean;
    isExitConnection: boolean;
    exitedConnectionKind: ConnectionKind;
    floor?: Floor;
    fromFloor?: Floor;
    toFloor?: Floor;
    floorId: string;
    floorName: string;
    buildingId: string;
    buildingName: string;
    buildingCode: string;
    isOutdoor: boolean;
    isFloorChange: boolean;
    verticalDirection: VerticalDirection;
    connectionKind: ConnectionKind;
    isBuildingChange: boolean;
    fromBuildingName?: string;
    toBuildingName?: string;
    maneuverType: StepManeuverType;
  }

  const rawParsed: IntermediateStep[] = [];
  let prevStackId = originFloor?.floorStack?.id || '';
  let prevBuildingName = formatShortBuildingName(originFloor?.floorStack?.name);
  let prevIsOutdoor = isOutdoorStackName(originFloor?.floorStack?.name);
  let lastConnKind: ConnectionKind = null;

  let floorChangeCount = 0;
  let usesStairs = false;
  let usesElevator = false;
  let goesOutdoors = false;
  const indoorBuildingCodes = new Set<string>();

  if (originFloor?.floorStack && !isOutdoorStackName(originFloor.floorStack.name)) {
    indoorBuildingCodes.add(getBuildingCode(originFloor.floorStack.name));
  }

  for (let idx = 0; idx < rawInstructions.length; idx++) {
    const inst = rawInstructions[idx];
    const isFirst = idx === 0;
    const isLast = idx === rawInstructions.length - 1;
    const actionType = String(inst?.action?.type || '').toLowerCase();
    const bearing = String(inst?.action?.bearing || '').toLowerCase();
    const explicitDir = String(inst?.action?.direction || '').toLowerCase();

    const fromFloor: Floor | undefined = inst?.action?.fromFloor;
    const toFloor: Floor | undefined = inst?.action?.toFloor;
    const coordFloor: Floor | undefined = resolveInstructionFloor(inst);

    const connKind = detectConnectionKind(inst);
    const isTakeConnection =
      actionType.includes('takeconnection') ||
      actionType === 'connection' ||
      (!!inst?.action?.connection && !actionType.includes('exit'));
    const isExitConnection = actionType.includes('exitconnection');

    const hasDistinctFloors = !!(fromFloor && toFloor && fromFloor.id !== toFloor.id);
    const isVerticalConn =
      connKind === 'elevator' ||
      connKind === 'stairs' ||
      connKind === 'escalator' ||
      connKind === 'ramp';
    const isHorizontalConn =
      connKind === 'door' || connKind === 'bridge' || explicitDir === 'none';
    const sameStackFloors = !!(
      hasDistinctFloors &&
      fromFloor?.floorStack?.id &&
      fromFloor.floorStack.id === toFloor?.floorStack?.id
    );
    const hasElevationDelta = !!(
      hasDistinctFloors &&
      typeof fromFloor?.elevation === 'number' &&
      typeof toFloor?.elevation === 'number' &&
      fromFloor.elevation !== toFloor.elevation
    );

    const isFloorChange =
      !isExitConnection &&
      ((isTakeConnection && isVerticalConn) ||
        (!isHorizontalConn && hasDistinctFloors && (sameStackFloors || hasElevationDelta)));

    // Fold horizontal cross-building / doorway TakeConnection + ExitConnection pairs into a single building transition step
    const nextRaw = idx + 1 < rawInstructions.length ? rawInstructions[idx + 1] : undefined;
    const nextIsExitConn = String(nextRaw?.action?.type || '')
      .toLowerCase()
      .includes('exitconnection');

    if (!isFloorChange && isTakeConnection && !isExitConnection && nextRaw && nextIsExitConn) {
      const arrivalFloor: Floor | undefined =
        resolveInstructionFloor(nextRaw) || toFloor || nextRaw?.action?.fromFloor;
      const departureFloor: Floor | undefined =
        coordFloor || fromFloor || nextRaw?.action?.toFloor;

      const fromStack = departureFloor?.floorStack;
      const toStack = arrivalFloor?.floorStack;

      const arrivalStackId = toStack?.id || prevStackId || 'campus';
      const rawArrivalStackName = toStack?.name || '';
      const arrivalIsOutdoor = isOutdoorStackName(rawArrivalStackName);
      if (arrivalIsOutdoor) goesOutdoors = true;

      const arrivalBuildingName = formatShortBuildingName(rawArrivalStackName);
      const arrivalBuildingCode = arrivalIsOutdoor
        ? 'OUT'
        : getBuildingCode(rawArrivalStackName || arrivalBuildingName);
      if (!arrivalIsOutdoor && rawArrivalStackName) {
        indoorBuildingCodes.add(arrivalBuildingCode);
      }

      const srcStackId = fromStack?.id || prevStackId;
      const srcBuildingName = fromStack?.name
        ? formatShortBuildingName(fromStack.name)
        : prevBuildingName;

      const crossesBuilding = !!(
        arrivalStackId &&
        srcStackId &&
        arrivalStackId !== srcStackId
      );

      const combinedDist = getSegmentMeters(idx) + getSegmentMeters(idx + 1);
      const exitBearing = String(nextRaw?.action?.bearing || bearing || '').toLowerCase();
      const cStart = instCoordIndices[idx] ?? 0;
      const cEnd =
        idx + 2 < instCoordIndices.length
          ? instCoordIndices[idx + 2]
          : Math.max(cStart, allRouteCoords.length - 1);

      const pairIsLast = idx + 1 === rawInstructions.length - 1;
      let pairManeuver: StepManeuverType = turnVerbFromBearing(exitBearing).maneuver;
      if (pairIsLast) pairManeuver = 'arrive';
      else if (crossesBuilding) {
        pairManeuver = arrivalIsOutdoor ? 'outdoor-exit' : 'building-enter';
      }

      rawParsed.push({
        rawIndexes: [idx, idx + 1],
        coordStartIdx: cStart,
        coordEndIdx: cEnd,
        coordinate: nextRaw?.coordinate || inst?.coordinate,
        distanceMeters: combinedDist,
        bearing: exitBearing,
        isFirst: false,
        isLast: pairIsLast,
        isExitConnection: false,
        exitedConnectionKind: null,
        floor: arrivalFloor,
        fromFloor: departureFloor,
        toFloor: arrivalFloor,
        floorId: arrivalFloor?.id || '',
        floorName: arrivalIsOutdoor ? 'Campus Grounds' : formatFloorLabel(arrivalFloor),
        buildingId: arrivalStackId,
        buildingName: arrivalBuildingName,
        buildingCode: arrivalBuildingCode,
        isOutdoor: arrivalIsOutdoor,
        isFloorChange: false,
        verticalDirection: null,
        connectionKind: connKind || 'door',
        isBuildingChange: crossesBuilding,
        fromBuildingName: crossesBuilding ? srcBuildingName : undefined,
        toBuildingName: crossesBuilding ? arrivalBuildingName : undefined,
        maneuverType: pairManeuver,
      });

      prevStackId = arrivalStackId;
      prevBuildingName = arrivalBuildingName;
      prevIsOutdoor = arrivalIsOutdoor;
      lastConnKind = null;
      idx++;
      continue;
    }

    const stepFloor: Floor | undefined =
      coordFloor ||
      fromFloor ||
      toFloor ||
      (isFirst ? originFloor : isLast ? destFloor : undefined);

    const stack: FloorStack | undefined = stepFloor?.floorStack || toFloor?.floorStack;
    const stackId = stack?.id || prevStackId || 'campus';
    const rawStackName = stack?.name || '';
    const isOutdoor = isOutdoorStackName(rawStackName);
    if (isOutdoor) goesOutdoors = true;

    const buildingName = formatShortBuildingName(rawStackName);
    const buildingCode = isOutdoor ? 'OUT' : getBuildingCode(rawStackName || buildingName);
    if (!isOutdoor && rawStackName) {
      indoorBuildingCodes.add(buildingCode);
    }

    const floorId = stepFloor?.id || toFloor?.id || '';
    const floorName = isOutdoor ? 'Campus Grounds' : formatFloorLabel(stepFloor);

    const verticalDir = isFloorChange ? detectVerticalDirection(inst, fromFloor, toFloor) : null;

    if (isFloorChange) {
      floorChangeCount++;
      const effectiveVerticalKind: ConnectionKind = isVerticalConn ? connKind : 'stairs';
      lastConnKind = effectiveVerticalKind;
      if (effectiveVerticalKind === 'elevator' || effectiveVerticalKind === 'ramp') {
        usesElevator = true;
      } else {
        usesStairs = true;
      }
    } else if (!isExitConnection && isTakeConnection) {
      lastConnKind = connKind;
    }

    const exitedVerticalKind: ConnectionKind =
      isExitConnection &&
        !isHorizontalConn &&
        (isVerticalConn ||
          lastConnKind === 'elevator' ||
          lastConnKind === 'stairs' ||
          lastConnKind === 'escalator' ||
          lastConnKind === 'ramp')
        ? isVerticalConn
          ? connKind
          : lastConnKind
        : null;
    const isVerticalExitStep = isExitConnection && exitedVerticalKind !== null;

    const isBuildingChange =
      idx > 0 && !isFloorChange && !!stackId && !!prevStackId && stackId !== prevStackId;
    const fromBuildingName = isBuildingChange ? prevBuildingName : undefined;
    const toBuildingName = isBuildingChange ? buildingName : undefined;

    const dist = getSegmentMeters(idx);
    const { maneuver } = turnVerbFromBearing(bearing);

    let maneuverType: StepManeuverType = maneuver;
    if (isFirst || actionType.includes('depart')) maneuverType = 'depart';
    else if (isLast || actionType.includes('arrive')) maneuverType = 'arrive';
    else if (isFloorChange) maneuverType = connKind === 'elevator' ? 'elevator' : 'stairs';
    else if (isBuildingChange) maneuverType = isOutdoor ? 'outdoor-exit' : 'building-enter';

    const cStart = instCoordIndices[idx] ?? 0;
    const cEnd =
      idx + 1 < instCoordIndices.length
        ? instCoordIndices[idx + 1]
        : Math.max(cStart, allRouteCoords.length - 1);

    rawParsed.push({
      rawIndexes: [idx],
      coordStartIdx: cStart,
      coordEndIdx: cEnd,
      coordinate: inst?.coordinate,
      distanceMeters: dist,
      bearing,
      isFirst,
      isLast,
      isExitConnection: isVerticalExitStep,
      exitedConnectionKind: exitedVerticalKind,
      floor: stepFloor,
      fromFloor,
      toFloor,
      floorId,
      floorName,
      buildingId: stackId,
      buildingName,
      buildingCode,
      isOutdoor,
      isFloorChange,
      verticalDirection: verticalDir,
      connectionKind: connKind,
      isBuildingChange,
      fromBuildingName,
      toBuildingName,
      maneuverType,
    });

    if (isFloorChange && toFloor?.floorStack) {
      prevStackId = toFloor.floorStack.id;
      prevBuildingName = formatShortBuildingName(toFloor.floorStack.name);
      prevIsOutdoor = isOutdoorStackName(toFloor.floorStack.name);
    } else if (stack) {
      prevStackId = stackId;
      prevBuildingName = buildingName;
      prevIsOutdoor = isOutdoor;
    }
  }

  // Second pass: consolidate micro-jogs, 0m departure stubs, and 0m exit-connection stubs
  const consolidated: IntermediateStep[] = [];
  for (let i = 0; i < rawParsed.length; i++) {
    const curr = { ...rawParsed[i], rawIndexes: [...rawParsed[i].rawIndexes] };

    // 1. Merge 0–4m Departure stub with the immediate hallway walk on the same floor
    if (
      curr.isFirst &&
      curr.distanceMeters <= 4 &&
      i + 1 < rawParsed.length &&
      !rawParsed[i + 1].isLast &&
      !rawParsed[i + 1].isFloorChange &&
      !rawParsed[i + 1].isBuildingChange &&
      rawParsed[i + 1].floorId === curr.floorId
    ) {
      const next = rawParsed[i + 1];
      curr.distanceMeters += next.distanceMeters;
      curr.bearing = next.bearing || curr.bearing;
      curr.coordEndIdx = next.coordEndIdx;
      curr.rawIndexes.push(...next.rawIndexes);
      i++;
    }

    // 2. Merge 0–4m vertical ExitConnection stub with the first corridor walk on the new floor
    else if (curr.isExitConnection) {
      while (
        curr.distanceMeters <= 4 &&
        i + 1 < rawParsed.length &&
        !rawParsed[i + 1].isLast &&
        !rawParsed[i + 1].isFloorChange &&
        !rawParsed[i + 1].isBuildingChange &&
        !rawParsed[i + 1].isExitConnection &&
        rawParsed[i + 1].floorId === curr.floorId
      ) {
        const next = rawParsed[i + 1];
        curr.distanceMeters += next.distanceMeters;
        if (next.bearing) curr.bearing = next.bearing;
        curr.maneuverType = turnVerbFromBearing(curr.bearing).maneuver;
        curr.coordEndIdx = next.coordEndIdx;
        curr.rawIndexes.push(...next.rawIndexes);
        i++;
        if (next.distanceMeters > 0) break;
      }
    }

    // 3. Absorb 0m node stubs, consecutive straight segments, or tiny (< 6m) slight corridor bends on same floor
    while (
      i + 1 < rawParsed.length &&
      !curr.isLast &&
      !curr.isFloorChange &&
      !rawParsed[i + 1].isLast &&
      !rawParsed[i + 1].isFloorChange &&
      !rawParsed[i + 1].isBuildingChange &&
      !rawParsed[i + 1].isExitConnection &&
      rawParsed[i + 1].floorId === curr.floorId &&
      rawParsed[i + 1].buildingId === curr.buildingId &&
      (rawParsed[i + 1].distanceMeters === 0 ||
        rawParsed[i + 1].maneuverType === 'straight' ||
        ((rawParsed[i + 1].maneuverType === 'slight-left' ||
          rawParsed[i + 1].maneuverType === 'slight-right') &&
          rawParsed[i + 1].distanceMeters <= 6))
    ) {
      const next = rawParsed[i + 1];
      curr.distanceMeters += next.distanceMeters;
      curr.coordEndIdx = next.coordEndIdx;
      curr.rawIndexes.push(...next.rawIndexes);
      i++;
    }

    consolidated.push(curr);
  }

  // Third pass: generate clear, landmark-aware, look-ahead human instructions
  const steps: ParsedRouteStep[] = consolidated.map((item, idx) => {
    const nextItem = consolidated[idx + 1];
    const dist = item.distanceMeters;
    const pacesCount = dist > 0 ? Math.max(2, Math.round(dist * 1.32)) : 0;
    const distanceText = formatDistanceText(dist);
    const durationText = formatDurationText(dist, item.isFloorChange, item.connectionKind);

    // Slice exact path coordinates for this step on its floor
    let pathCoords: any[] = [];
    if (allRouteCoords.length > 0) {
      const slice = allRouteCoords.slice(
        Math.max(0, item.coordStartIdx),
        Math.min(allRouteCoords.length, item.coordEndIdx + 1)
      );
      pathCoords = item.floorId
        ? slice.filter((c) => {
          const fId = c?.floorId || c?.floor?.id;
          return !fId || fId === item.floorId;
        })
        : slice;
    }
    if (pathCoords.length === 0 && item.coordinate) {
      pathCoords = [item.coordinate];
    }
    if (pathCoords.length === 1 && nextItem?.coordinate && nextItem.floorId === item.floorId) {
      pathCoords = [pathCoords[0], nextItem.coordinate];
    }

    const endCoordinate = pathCoords[pathCoords.length - 1] || nextItem?.coordinate || item.coordinate;

    // Compute initial walking heading along this step's path segment
    let headingDegrees: number | null = null;
    if (pathCoords.length >= 2) {
      const startPt = pathCoords[0];
      const lookAheadPt =
        pathCoords.find((pt) => planarDistanceMeters(startPt, pt) >= 2.5) ||
        pathCoords[pathCoords.length - 1];
      headingDegrees = computeBearingDegrees(startPt, lookAheadPt);
    }

    const landmark =
      !item.isFirst && !item.isLast && !item.isFloorChange && !item.isOutdoor
        ? findNearestLandmark(landmarksByFloor, item.floorId, item.coordinate)
        : undefined;

    // Look-ahead goal phrase so the user knows WHAT they are walking towards along the map line
    let towardsPhrase = '';
    if (nextItem) {
      if (nextItem.isFloorChange) {
        const nextMethod =
          nextItem.connectionKind === 'elevator'
            ? 'Elevator'
            : nextItem.connectionKind === 'escalator'
              ? 'Escalator'
              : nextItem.connectionKind === 'ramp'
                ? 'Ramp'
                : 'Stairs';
        towardsPhrase = `towards the ${nextMethod}`;
      } else if (nextItem.isBuildingChange) {
        towardsPhrase = nextItem.isOutdoor
          ? 'to the building exit'
          : `towards ${nextItem.buildingName}`;
      } else if (nextItem.isLast) {
        towardsPhrase = `— ${destName} is ahead`;
      }
    }

    const walkMetrics =
      dist > 0 ? `Walk ${distanceText} (~${pacesCount} steps)` : '';

    let instruction = '';
    let subtext: string | undefined;

    if (item.isFirst) {
      const turnInfo = turnVerbFromBearing(item.bearing);
      if (turnInfo.maneuver === 'turn-left' || turnInfo.maneuver === 'turn-right') {
        instruction = `Exit ${originName} and ${turnInfo.phrase}`;
      } else {
        instruction = `Start from ${originName} and follow the path`;
      }
      subtext = [walkMetrics, towardsPhrase || `${item.buildingName} • ${item.floorName}`]
        .filter(Boolean)
        .join(' ');
    } else if (item.isLast || item.maneuverType === 'arrive') {
      instruction = `Arrive at ${destName}`;
      subtext = `${item.buildingName} • ${item.floorName}`;
    } else if (item.isFloorChange) {
      const methodLabel =
        item.connectionKind === 'elevator'
          ? 'Elevator'
          : item.connectionKind === 'escalator'
            ? 'Escalator'
            : item.connectionKind === 'ramp'
              ? 'Ramp'
              : 'Stairs';
      const dirWord =
        item.verticalDirection === 'up'
          ? 'UP'
          : item.verticalDirection === 'down'
            ? 'DOWN'
            : '';
      const destFloorLabel = item.toFloor ? formatFloorLabel(item.toFloor) : 'next level';
      const srcFloorLabel = item.fromFloor ? formatFloorLabel(item.fromFloor) : item.floorName;
      const toStackName = item.toFloor?.floorStack?.name
        ? formatShortBuildingName(item.toFloor.floorStack.name)
        : item.buildingName;

      instruction = `Take ${methodLabel}${dirWord ? ` ${dirWord}` : ''} to ${destFloorLabel}`;
      subtext =
        toStackName !== item.buildingName
          ? `${srcFloorLabel} (${item.buildingName}) → ${destFloorLabel} (${toStackName})`
          : `${srcFloorLabel} → ${destFloorLabel}`;
    } else if (item.isBuildingChange) {
      if (item.isOutdoor) {
        instruction = `Exit ${item.fromBuildingName || 'building'} onto outdoor walkway`;
        subtext = walkMetrics
          ? `${walkMetrics} along exterior path${towardsPhrase ? ` ${towardsPhrase}` : ''}`
          : `Follow outdoor campus path${towardsPhrase ? ` ${towardsPhrase}` : ''}`;
      } else {
        instruction =
          item.fromBuildingName === 'Outdoor Walkway'
            ? `Enter ${item.buildingName}`
            : `Continue into ${item.buildingName}`;
        subtext = walkMetrics
          ? `${walkMetrics} on ${item.floorName}${towardsPhrase ? ` ${towardsPhrase}` : ''}`
          : `Now in ${item.buildingName} • ${item.floorName}${towardsPhrase ? ` ${towardsPhrase}` : ''}`;
      }
    } else if (item.isExitConnection) {
      const exitedFrom =
        item.exitedConnectionKind === 'elevator'
          ? 'elevator'
          : item.exitedConnectionKind === 'escalator'
            ? 'escalator'
            : item.exitedConnectionKind === 'ramp'
              ? 'ramp'
              : 'stairs';
      const turnInfo = turnVerbFromBearing(item.bearing);
      instruction = `Exit ${exitedFrom} on ${item.floorName} and ${turnInfo.phrase}`;
      subtext = [walkMetrics, towardsPhrase].filter(Boolean).join(' ') || `On ${item.floorName}`;
    } else {
      const turnInfo = turnVerbFromBearing(item.bearing);
      const nearSuffix = landmark ? ` near ${landmark}` : '';

      if (turnInfo.maneuver === 'turn-left') {
        instruction = `Turn left${nearSuffix}`;
      } else if (turnInfo.maneuver === 'turn-right') {
        instruction = `Turn right${nearSuffix}`;
      } else if (turnInfo.maneuver === 'slight-left') {
        instruction = `Keep slightly left${nearSuffix}`;
      } else if (turnInfo.maneuver === 'slight-right') {
        instruction = `Keep slightly right${nearSuffix}`;
      } else {
        instruction = landmark
          ? `Continue straight past ${landmark}`
          : `Continue straight along hallway`;
      }

      subtext =
        [walkMetrics || 'Short walk ahead', towardsPhrase].filter(Boolean).join(' ') ||
        undefined;
    }

    return {
      index: idx,
      rawInstructionIndexes: item.rawIndexes,
      instruction,
      subtext,
      landmarkName: landmark,
      distanceMeters: dist,
      pacesCount,
      distanceText,
      durationText,
      coordinate: item.coordinate,
      endCoordinate,
      pathCoordinates: pathCoords,
      headingDegrees,
      floor: item.floor,
      fromFloor: item.fromFloor,
      toFloor: item.toFloor,
      floorId: item.floorId,
      floorName: item.floorName,
      buildingId: item.buildingId,
      buildingName: item.buildingName,
      buildingCode: item.buildingCode,
      isOutdoor: item.isOutdoor,
      isFloorChange: item.isFloorChange,
      verticalDirection: item.verticalDirection,
      connectionKind: item.connectionKind,
      isBuildingChange: item.isBuildingChange,
      fromBuildingName: item.fromBuildingName,
      toBuildingName: item.toBuildingName,
      maneuverType: item.maneuverType,
    };
  });

  if (destFloor?.floorStack && !isOutdoorStackName(destFloor.floorStack.name)) {
    indoorBuildingCodes.add(getBuildingCode(destFloor.floorStack.name));
  }

  // Group contiguous steps by (buildingId, floorId) into RouteLegs
  const legs: RouteLeg[] = [];
  for (const step of steps) {
    const prevLeg = legs[legs.length - 1];
    const sameLeg =
      prevLeg &&
      prevLeg.buildingId === step.buildingId &&
      prevLeg.floorId === step.floorId;

    if (sameLeg) {
      prevLeg.steps.push(step);
      prevLeg.endStepIndex = step.index;
      prevLeg.distanceMeters += step.distanceMeters;
    } else {
      legs.push({
        legIndex: legs.length,
        buildingId: step.buildingId,
        buildingName: step.buildingName,
        buildingCode: step.buildingCode,
        floorId: step.floorId,
        floorName: step.floorName,
        isOutdoor: step.isOutdoor,
        startStepIndex: step.index,
        endStepIndex: step.index,
        distanceMeters: step.distanceMeters,
        steps: [step],
      });
    }

    const currentLeg = legs[legs.length - 1];
    if (step.isFloorChange) {
      const targetName = step.toFloor ? formatFloorLabel(step.toFloor) : 'next level';
      const arrow =
        step.verticalDirection === 'up'
          ? '↑'
          : step.verticalDirection === 'down'
            ? '↓'
            : '→';
      const kindLabel =
        step.connectionKind === 'elevator'
          ? 'Elevator'
          : step.connectionKind === 'escalator'
            ? 'Escalator'
            : step.connectionKind === 'ramp'
              ? 'Ramp'
              : 'Stairs';
      currentLeg.transitionSummary = `${kindLabel} ${arrow} ${targetName}`;
      currentLeg.transitionKind =
        step.connectionKind === 'elevator' || step.connectionKind === 'ramp'
          ? 'elevator'
          : 'stairs';
      currentLeg.transitionDirection = step.verticalDirection;
    }
  }

  for (let i = 0; i < legs.length - 1; i++) {
    const curr = legs[i];
    const next = legs[i + 1];
    if (!curr.transitionSummary && curr.buildingId !== next.buildingId) {
      curr.transitionSummary = next.isOutdoor
        ? 'Exit outdoors'
        : `Enter ${next.buildingName}`;
      curr.transitionKind = next.isOutdoor ? 'outdoor' : 'building';
    }
  }

  const totalDistanceMeters =
    typeof directions.distance === 'number'
      ? Math.round(directions.distance)
      : steps.reduce((acc, s) => acc + s.distanceMeters, 0);

  const formattedDistance =
    totalDistanceMeters < 1000
      ? `${totalDistanceMeters} m`
      : `${(totalDistanceMeters / 1000).toFixed(1)} km`;

  let totalSeconds = totalDistanceMeters / 1.25;
  steps.forEach((s) => {
    if (s.isFloorChange) {
      totalSeconds += s.connectionKind === 'elevator' ? 35 : 18;
    }
  });
  const estimatedMinutes = Math.max(1, Math.round(totalSeconds / 60));

  const buildingsVisited = Array.from(indoorBuildingCodes);

  return {
    totalDistanceMeters,
    formattedDistance,
    estimatedMinutes,
    buildingCount: Math.max(1, buildingsVisited.length),
    buildingsVisited,
    floorChangeCount,
    usesStairs,
    usesElevator,
    goesOutdoors,
    legs,
    steps,
  };
}

/**
 * Synchronizes multi-building & multi-floor visibility during route preview/navigation:
 * 1. Never stacks multiple floors of the SAME building in 2D view.
 * 2. Keeps connecting floors of other buildings on the route open so cross-building bridges/links remain continuous.
 * 3. Hides path layers & markers on hidden floors of the same building so upper-level paths never bleed onto lower floors.
 */
export function syncNavigationFloorAndPathVisibility(
  mapView: MapView,
  mapData: MapData,
  activeFloor: Floor | undefined,
  activeDirections: any | null
): void {
  if (!mapView || !mapData || !activeFloor) return;

  const targetElevation = activeFloor.elevation ?? 0;

  const routeFloorIdsByStack = new Map<string, string[]>();
  if (activeDirections?.instructions && Array.isArray(activeDirections.instructions)) {
    activeDirections.instructions.forEach((inst: any) => {
      const coordFloor =
        inst?.coordinate?.floor ||
        (inst?.coordinate?.floorId
          ? (mapData.getById('floor', inst.coordinate.floorId) as Floor | undefined)
          : undefined) ||
        inst?.node?.floor;
      const candidates: (Floor | undefined)[] = [
        coordFloor,
        inst?.action?.fromFloor,
        inst?.action?.toFloor,
      ];
      candidates.forEach((fl) => {
        if (fl?.id && fl.floorStack?.id) {
          const list = routeFloorIdsByStack.get(fl.floorStack.id) || [];
          if (!list.includes(fl.id)) list.push(fl.id);
          routeFloorIdsByStack.set(fl.floorStack.id, list);
        }
      });
    });
  }

  const visibleFloorIds = new Set<string>();
  const allStacks = mapData.getByType('floor-stack') as FloorStack[];

  for (const stack of allStacks) {
    let chosenFloor: Floor | undefined;

    if (activeFloor.floorStack?.id === stack.id) {
      chosenFloor = activeFloor;
    } else {
      const routeFloorsInStack = routeFloorIdsByStack.get(stack.id);
      if (routeFloorsInStack && routeFloorsInStack.length > 0) {
        chosenFloor =
          stack.floors.find(
            (f) => routeFloorsInStack.includes(f.id) && f.elevation === targetElevation
          ) ||
          stack.floors.find((f) => f.id === routeFloorsInStack[0]);
      }
      if (!chosenFloor) {
        chosenFloor =
          stack.floors.find((f) => f.elevation === targetElevation) ||
          stack.defaultFloor ||
          stack.floors[0];
      }
    }

    for (const floor of stack.floors) {
      const isShown = !!chosenFloor && floor.id === chosenFloor.id;
      if (isShown) visibleFloorIds.add(floor.id);
      try {
        mapView.updateState(floor, {
          visible: isShown,
          altitude: 0,
          footprint: { visible: false },
          paths: { visible: isShown },
        } as any);
      } catch (e) {
        try {
          mapView.updateState(floor, { visible: isShown });
        } catch (err) { }
      }
    }

    if (stack.facade) {
      try {
        mapView.updateState(stack.facade, { opacity: 0 });
      } catch (e) { }
    }
  }

  try {
    const navPaths = (mapView.Navigation as any)?.paths || [];
    for (const path of navPaths) {
      if (!Array.isArray(path?.segments)) continue;
      for (const segment of path.segments) {
        if (!segment?.isConnectionSegment) continue;
        const touchesActive = Array.isArray(segment.coordinates)
          ? segment.coordinates.some(
            (c: any) =>
              c?.floorId === activeFloor.id || c?.floor?.id === activeFloor.id
          )
          : true;
        mapView.updateState(segment, { visible: touchesActive } as any);
      }
    }
  } catch (e) { }

  try {
    const navMarkers = mapView.Navigation?.markers || [];
    for (const entry of navMarkers) {
      const marker = entry?.marker;
      if (!marker) continue;
      const markerFloorId =
        (marker as any)?.coordinate?.floorId ||
        (marker as any)?.coordinate?.floor?.id;
      if (markerFloorId) {
        const shouldShow = visibleFloorIds.has(markerFloorId);
        mapView.updateState(marker, { enabled: shouldShow } as any);
      }
    }
  } catch (e) { }
}
