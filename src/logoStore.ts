/**
 * Historic team logos imported from a zip, kept in IndexedDB (a full history is
 * ~130 images, too much for localStorage). Keys look like
 * "seattle-supersonics@1996-2001"; values are small PNG data URLs.
 */
const DB_NAME = 'hoops-era-logos';
/** The same logos at the size of the header of your team, read one at a time. */
const BIG_DB_NAME = 'hoops-era-logos-big';
const STORE = 'logos';

function openDb(name = DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('indexedDB'));
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadHistoricLogos(): Promise<Record<string, string>> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const out: Record<string, string> = {};
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (!cur) return;
        out[String(cur.key)] = cur.value as string;
        cur.continue();
      };
      tx.oncomplete = () => {
        db.close();
        resolve(out);
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return {};
  }
}

/** Writes (or, with `replaceAll`, replaces every stored logo with) the given ones. */
export async function saveHistoricLogos(logos: Record<string, string>, replaceAll = false): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      if (replaceAll) store.clear();
      for (const [k, v] of Object.entries(logos)) store.put(v, k);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

/** The big logo with that key, or null when it is not on this device (imported before the app kept them). */
export async function loadBigLogo(key: string): Promise<string | null> {
  try {
    const db = await openDb(BIG_DB_NAME);
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      tx.oncomplete = () => {
        db.close();
        resolve((req.result as string | undefined) ?? null);
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return null;
  }
}

/** Keeps these big logos in place of the ones their teams had. Without room for them, the header uses the small ones. */
export async function saveBigLogos(logos: Record<string, string>): Promise<void> {
  const slugs = new Set(Object.keys(logos).map((k) => k.split('@')[0]));
  try {
    const db = await openDb(BIG_DB_NAME);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const keys = store.getAllKeys();
      keys.onsuccess = () => {
        for (const k of keys.result) if (slugs.has(String(k).split('@')[0])) store.delete(k);
        for (const [k, v] of Object.entries(logos)) store.put(v, k);
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  } catch {
    // An old big logo must not stay over the new small one.
    await clearBigLogos();
  }
}

export async function clearBigLogos(): Promise<void> {
  try {
    const db = await openDb(BIG_DB_NAME);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* nothing stored */
  }
}
