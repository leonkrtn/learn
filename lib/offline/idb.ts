// Minimal IndexedDB access for the offline copy of subjects and the queue of answers to upload.
// Browser only; every call opens the same database once and reuses the connection.

const NAME = 'learn-offline';
const VERSION = 1;
export type StoreName = 'bundles' | 'outbox';

let opening: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('bundles')) d.createObjectStore('bundles');
        if (!d.objectStoreNames.contains('outbox')) d.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { opening = null; reject(req.error); };
    });
  }
  return opening;
}

const done = <T>(req: IDBRequest<T>) => new Promise<T>((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

async function store(name: StoreName, mode: IDBTransactionMode) {
  return (await db()).transaction(name, mode).objectStore(name);
}

export const idbAvailable = () => typeof indexedDB !== 'undefined';
export const idbGet = async <T>(name: StoreName, key: IDBValidKey) => (await done((await store(name, 'readonly')).get(key))) as T | undefined;
export const idbAll = async <T>(name: StoreName) => (await done((await store(name, 'readonly')).getAll())) as T[];
export const idbPut = async (name: StoreName, value: unknown, key?: IDBValidKey) => { await done((await store(name, 'readwrite')).put(value, key)); };
export const idbAdd = async (name: StoreName, value: unknown) => { await done((await store(name, 'readwrite')).add(value)); };
export const idbDel = async (name: StoreName, key: IDBValidKey) => { await done((await store(name, 'readwrite')).delete(key)); };
