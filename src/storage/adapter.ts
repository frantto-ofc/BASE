import type { AppData } from '../types';

/**
 * Persistence boundary of the app.
 *
 * The whole UI talks to the store, and the store talks only to this
 * interface. Today it is backed by localStorage (entities) + IndexedDB
 * (binary files). To move to a server, implement this same interface over
 * an HTTP/cloud API and swap it in `src/storage/index.ts` — no UI changes.
 */
export interface StorageAdapter {
  /** Loads the whole dataset, or null when nothing was ever saved. */
  load(): Promise<AppData | null>;
  /** Persists the whole dataset atomically. */
  save(data: AppData): Promise<void>;
  /** Removes every persisted byte (used by "erase all data"). */
  clear(): Promise<void>;
}

/**
 * Binary file storage (documents, receipts). Kept separate from entity
 * storage because blobs don't fit in localStorage and, on a server, would
 * live in object storage rather than the relational database.
 */
export interface FileStorageAdapter {
  put(id: string, blob: Blob): Promise<void>;
  get(id: string): Promise<Blob | null>;
  delete(id: string): Promise<void>;
  /** All stored file ids (used by backup export). */
  keys(): Promise<string[]>;
  clear(): Promise<void>;
}
