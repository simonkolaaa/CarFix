/**
 * Storage IndexedDB con TTL e LRU per cache API (Wikipedia, NHTSA, Sketchfab)
 * e foto utente compresse WebP: evita QuotaExceededError su localStorage.
 */

const DB_NAME = 'carfix_local_db_v1';
const DB_VERSION = 1;
const CACHE_STORE = 'api_cache';
const PHOTO_STORE = 'garage_photos';
const MAX_CACHE_ENTRIES = 120;

interface CacheRecord<T = unknown> {
  key: string;
  value: T;
  expiresAt: number;
  lastAccessed: number;
}

interface PhotoRecord {
  id: string;
  dataUrl: string;
  createdAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openCarFixDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CACHE_STORE)) {
          const store = db.createObjectStore(CACHE_STORE, { keyPath: 'key' });
          store.createIndex('lastAccessed', 'lastAccessed');
        }
        if (!db.objectStoreNames.contains(PHOTO_STORE)) {
          db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbCacheGet<T>(key: string): Promise<T | null> {
  const db = await openCarFixDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE, 'readwrite');
      const store = tx.objectStore(CACHE_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const rec = req.result as CacheRecord<T> | undefined;
        if (!rec) {
          resolve(null);
          return;
        }
        if (Date.now() > rec.expiresAt) {
          store.delete(key);
          resolve(null);
          return;
        }
        // Aggiorna LRU timestamp
        store.put({ ...rec, lastAccessed: Date.now() });
        resolve(rec.value);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbCacheSet<T>(key: string, value: T, ttlMs: number): Promise<void> {
  const db = await openCarFixDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE, 'readwrite');
      const store = tx.objectStore(CACHE_STORE);
      const now = Date.now();
      store.put({
        key,
        value,
        expiresAt: now + ttlMs,
        lastAccessed: now,
      } satisfies CacheRecord<T>);

      // Eviction LRU se superiamo MAX_CACHE_ENTRIES
      const countReq = store.count();
      countReq.onsuccess = () => {
        const excess = countReq.result - MAX_CACHE_ENTRIES;
        if (excess > 0) {
          const idx = store.index('lastAccessed');
          let removed = 0;
          const cursorReq = idx.openCursor();
          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (cursor && removed < excess) {
              cursor.delete();
              removed++;
              cursor.continue();
            }
          };
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbSavePhoto(id: string, dataUrl: string): Promise<void> {
  const db = await openCarFixDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).put({
        id,
        dataUrl,
        createdAt: Date.now(),
      } satisfies PhotoRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbGetPhoto(id: string): Promise<string | null> {
  const db = await openCarFixDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const req = tx.objectStore(PHOTO_STORE).get(id);
      req.onsuccess = () => resolve((req.result as PhotoRecord | undefined)?.dataUrl ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbDeletePhoto(id: string): Promise<void> {
  const db = await openCarFixDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbClearAll(): Promise<void> {
  const db = await openCarFixDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([CACHE_STORE, PHOTO_STORE], 'readwrite');
        tx.objectStore(CACHE_STORE).clear();
        tx.objectStore(PHOTO_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}
