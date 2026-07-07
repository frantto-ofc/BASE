import { LocalStorageAdapter } from './localAdapter';
import { IndexedDBFileStore } from './fileStore';
import type { StorageAdapter, FileStorageAdapter } from './adapter';

/**
 * Single place where the persistence backend is chosen. Swapping to a
 * remote/synced backend means returning different implementations here.
 */
export const storage: StorageAdapter = new LocalStorageAdapter();
export const fileStore: FileStorageAdapter = new IndexedDBFileStore();

export type { StorageAdapter, FileStorageAdapter };
export { migrate } from './localAdapter';
