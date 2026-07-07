import type { FileStorageAdapter } from './adapter';

const DB_NAME = 'studio-finance-files';
const STORE = 'files';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        t.oncomplete = () => db.close();
      }),
  );
}

/** IndexedDB-backed blob storage for documents and receipts. */
export class IndexedDBFileStore implements FileStorageAdapter {
  put(id: string, blob: Blob): Promise<void> {
    return tx('readwrite', (s) => s.put(blob, id)).then(() => undefined);
  }

  get(id: string): Promise<Blob | null> {
    return tx<Blob | undefined>('readonly', (s) => s.get(id)).then((b) => b ?? null);
  }

  delete(id: string): Promise<void> {
    return tx('readwrite', (s) => s.delete(id)).then(() => undefined);
  }

  keys(): Promise<string[]> {
    return tx<IDBValidKey[]>('readonly', (s) => s.getAllKeys()).then((ks) => ks.map(String));
  }

  clear(): Promise<void> {
    return tx('readwrite', (s) => s.clear()).then(() => undefined);
  }
}
