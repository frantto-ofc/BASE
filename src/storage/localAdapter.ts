import type { AppData } from '../types';
import { SCHEMA_VERSION, defaultSettings, emptyData } from '../types';
import type { StorageAdapter } from './adapter';

const STORAGE_KEY = 'studio-finance:data:v1';

/** localStorage-backed adapter — the offline-first default. */
export class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<AppData | null> {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return migrate(JSON.parse(raw));
    } catch {
      // Corrupted payload: keep it aside for manual recovery instead of
      // silently destroying the user's data.
      localStorage.setItem(`${STORAGE_KEY}:corrupted:${Date.now()}`, raw);
      return null;
    }
  }

  async save(data: AppData): Promise<void> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  async clear(): Promise<void> {
    localStorage.removeItem(STORAGE_KEY);
  }
}

/**
 * Normalizes any historical/foreign payload into the current schema.
 * Also the hook where future `schemaVersion` upgrades run.
 */
export function migrate(raw: unknown): AppData {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') return base;
  const d = raw as Partial<AppData>;
  return {
    schemaVersion: SCHEMA_VERSION,
    clients: Array.isArray(d.clients) ? d.clients : [],
    projects: Array.isArray(d.projects) ? d.projects : [],
    expenses: Array.isArray(d.expenses) ? d.expenses : [],
    installments: Array.isArray(d.installments) ? d.installments : [],
    revenues: Array.isArray(d.revenues) ? d.revenues : [],
    documents: Array.isArray(d.documents) ? d.documents : [],
    settings: { ...defaultSettings(), ...(d.settings ?? {}) },
    dismissedNotifications: Array.isArray(d.dismissedNotifications)
      ? d.dismissedNotifications
      : [],
  };
}
