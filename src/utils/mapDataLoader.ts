import type { MapData } from '@mappedin/mappedin-js';

export const MAPPEDIN_KEY =
  (import.meta as any).env?.VITE_MAPPEDIN_KEY || 'mik_XGjrdBlPX6mgvmk3g56c007c8';
export const MAPPEDIN_SECRET =
  (import.meta as any).env?.VITE_MAPPEDIN_SECRET ||
  'mis_rPnCzgBR8o48FXMnRCAtqMioa2KRtNGdZPXBwrRdCaC8c901044';
export const MAP_ID =
  (import.meta as any).env?.VITE_MAPPEDIN_MAP_ID || '68d9d5d23b59c2000bfb9e9f';

const DB_NAME = 'fanshawe-wayfinding-cache';
const STORE_NAME = 'mvf-bundles';
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours stale-while-revalidate

interface CachedMVFRecord {
  mapId: string;
  timestamp: number;
  mvf: any;
}

function openCacheDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'mapId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readCachedMVF(mapId: string): Promise<CachedMVFRecord | null> {
  const db = await openCacheDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(mapId);
      req.onsuccess = () => resolve((req.result as CachedMVFRecord) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeCachedMVF(mapId: string, mvf: any): Promise<void> {
  const db = await openCacheDB();
  if (!db || !mvf) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        mapId,
        timestamp: Date.now(),
        mvf,
      } satisfies CachedMVFRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function fetchNetworkMapData(retries = 3): Promise<MapData> {
  const { getMapData } = await import('@mappedin/mappedin-js');
  let lastError: any = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      let parsedMvfSnapshot: any = null;
      const data = await getMapData({
        key: MAPPEDIN_KEY,
        secret: MAPPEDIN_SECRET,
        mapId: MAP_ID,
        onMVFParsed: (mvf) => {
          parsedMvfSnapshot = mvf;
        },
      });
      if (parsedMvfSnapshot) {
        writeCachedMVF(MAP_ID, parsedMvfSnapshot).catch(() => {});
      }
      return data;
    } catch (err: any) {
      lastError = err;
      if (attempt === retries) break;
      const isRateLimit = String(err?.message || err).includes('429');
      const delay = isRateLimit ? attempt * 1500 : attempt * 750;
      await new Promise((res) => setTimeout(res, delay));
    }
  }
  throw lastError || new Error('Failed to fetch campus map data');
}

let inflightMapDataPromise: Promise<MapData> | null = null;

/**
 * Loads campus MapData with IndexedDB MVF hydration for near-instant repeat loads,
 * background stale-while-revalidate refresh, and shared promise deduplication.
 */
export function loadCampusMapData(): Promise<MapData> {
  if (inflightMapDataPromise) return inflightMapDataPromise;

  inflightMapDataPromise = (async () => {
    try {
      const cached = await readCachedMVF(MAP_ID);
      if (cached?.mvf) {
        try {
          const { hydrateMapData } = await import('@mappedin/mappedin-js');
          const hydrated = await hydrateMapData(cached.mvf, {
            key: MAPPEDIN_KEY,
            secret: MAPPEDIN_SECRET,
            mapId: MAP_ID,
          });
          // Revalidate silently in background if cache is older than TTL
          if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
            fetchNetworkMapData(1).catch(() => {});
          }
          return hydrated;
        } catch {
          // If hydration fails (e.g., SDK version change), fall through cleanly to network fetch
        }
      }
      return await fetchNetworkMapData(3);
    } catch (err) {
      inflightMapDataPromise = null;
      throw err;
    }
  })();

  return inflightMapDataPromise;
}
