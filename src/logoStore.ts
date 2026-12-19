/**
 * Historic team logos imported from a zip, kept in IndexedDB (a full history is
 * ~130 images, too much for localStorage). Keys look like
 * "seattle-supersonics@1996-2001"; values are small PNG data URLs.
 */
const DB_NAME = 'hoops-era-logos';
const STORE = 'logos';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('indexedDB'));
    const req = indexedDB.open(DB_NAME, 1);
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
