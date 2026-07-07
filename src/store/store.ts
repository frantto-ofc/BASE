import { useSyncExternalStore } from 'react';
import type {
  AppData,
  Client,
  Expense,
  Installment,
  Payment,
  Project,
  ProjectDocument,
  Revenue,
  Settings,
} from '../types';
import { emptyData } from '../types';
import { storage, fileStore, migrate } from '../storage';
import { uid } from '../utils/id';

type Listener = () => void;

function now(): string {
  return new Date().toISOString();
}

/**
 * Single application store. Holds the whole dataset in memory, notifies
 * React through `useSyncExternalStore`, and persists every commit through
 * the storage adapter. All mutations are immutable replaces so component
 * memoization stays correct.
 */
class AppStore {
  private data: AppData = emptyData();
  private listeners = new Set<Listener>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  ready = false;

  async init(): Promise<void> {
    const loaded = await storage.load();
    if (loaded) this.data = loaded;
    this.ready = true;
    this.emit();
  }

  subscribe = (fn: Listener): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): AppData => this.data;

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  private commit(next: AppData): void {
    this.data = next;
    this.emit();
    // Debounced persist: rapid successive edits collapse into one write.
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      void storage.save(this.data);
    }, 150);
  }

  /** Immediately flushes any pending persist (used before export). */
  async flush(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await storage.save(this.data);
  }

  // ---- Clients -------------------------------------------------------

  saveClient(input: Omit<Client, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Client {
    const d = this.data;
    if (input.id) {
      const client = d.clients.find((c) => c.id === input.id);
      if (!client) throw new Error('Client not found');
      const updated: Client = { ...client, ...input, id: client.id, updatedAt: now() };
      this.commit({ ...d, clients: d.clients.map((c) => (c.id === updated.id ? updated : c)) });
      return updated;
    }
    const created: Client = { ...input, id: uid(), createdAt: now(), updatedAt: now() };
    this.commit({ ...d, clients: [...d.clients, created] });
    return created;
  }

  deleteClient(id: string): void {
    const d = this.data;
    this.commit({
      ...d,
      clients: d.clients.filter((c) => c.id !== id),
      // Projects and revenues keep existing but lose the reference.
      projects: d.projects.map((p) => (p.clientId === id ? { ...p, clientId: null } : p)),
      revenues: d.revenues.map((r) => (r.clientId === id ? { ...r, clientId: null } : r)),
    });
  }

  // ---- Projects ------------------------------------------------------

  saveProject(input: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Project {
    const d = this.data;
    if (input.id) {
      const project = d.projects.find((p) => p.id === input.id);
      if (!project) throw new Error('Project not found');
      const updated: Project = { ...project, ...input, id: project.id, updatedAt: now() };
      this.commit({ ...d, projects: d.projects.map((p) => (p.id === updated.id ? updated : p)) });
      return updated;
    }
    const created: Project = { ...input, id: uid(), createdAt: now(), updatedAt: now() };
    this.commit({ ...d, projects: [...d.projects, created] });
    return created;
  }

  deleteProject(id: string): void {
    const d = this.data;
    // Cascade: installments, project expenses, documents (and their blobs).
    const docs = d.documents.filter((doc) => doc.projectId === id);
    const expenseReceipts = d.expenses
      .filter((e) => e.projectId === id && e.receiptFileId)
      .map((e) => e.receiptFileId as string);
    for (const fileId of [...docs.map((doc) => doc.fileId), ...expenseReceipts]) {
      void fileStore.delete(fileId);
    }
    this.commit({
      ...d,
      projects: d.projects.filter((p) => p.id !== id),
      installments: d.installments.filter((i) => i.projectId !== id),
      expenses: d.expenses.filter((e) => e.projectId !== id),
      documents: d.documents.filter((doc) => doc.projectId !== id),
      revenues: d.revenues.map((r) => (r.projectId === id ? { ...r, projectId: null } : r)),
    });
  }

  // ---- Installments & payments ----------------------------------------

  saveInstallment(
    input: Omit<Installment, 'id' | 'createdAt' | 'updatedAt' | 'payments'> & {
      id?: string;
    },
  ): Installment {
    const d = this.data;
    if (input.id) {
      const inst = d.installments.find((i) => i.id === input.id);
      if (!inst) throw new Error('Installment not found');
      const updated: Installment = { ...inst, ...input, id: inst.id, updatedAt: now() };
      this.commit({
        ...d,
        installments: d.installments.map((i) => (i.id === updated.id ? updated : i)),
      });
      return updated;
    }
    const created: Installment = {
      ...input,
      id: uid(),
      payments: [],
      createdAt: now(),
      updatedAt: now(),
    };
    this.commit({ ...d, installments: [...d.installments, created] });
    return created;
  }

  /** Creates N equal installments for a project, one month apart. */
  generateInstallments(
    projectId: string,
    count: number,
    total: number,
    firstDueDate: string,
    addMonthsFn: (iso: string, m: number) => string,
    label: string,
  ): void {
    const cents = Math.round(total * 100);
    const base = Math.floor(cents / count);
    const created: Installment[] = Array.from({ length: count }, (_, i) => {
      // Distribute rounding leftovers on the first installment.
      const amountCents = i === 0 ? cents - base * (count - 1) : base;
      return {
        id: uid(),
        projectId,
        description: `${label} ${i + 1}/${count}`,
        amount: amountCents / 100,
        dueDate: addMonthsFn(firstDueDate, i),
        payments: [],
        createdAt: now(),
        updatedAt: now(),
      };
    });
    this.commit({ ...this.data, installments: [...this.data.installments, ...created] });
  }

  deleteInstallment(id: string): void {
    const d = this.data;
    this.commit({ ...d, installments: d.installments.filter((i) => i.id !== id) });
  }

  addPayment(installmentId: string, payment: Omit<Payment, 'id'>): void {
    const d = this.data;
    this.commit({
      ...d,
      installments: d.installments.map((i) =>
        i.id === installmentId
          ? { ...i, payments: [...i.payments, { ...payment, id: uid() }], updatedAt: now() }
          : i,
      ),
    });
  }

  deletePayment(installmentId: string, paymentId: string): void {
    const d = this.data;
    this.commit({
      ...d,
      installments: d.installments.map((i) =>
        i.id === installmentId
          ? { ...i, payments: i.payments.filter((p) => p.id !== paymentId), updatedAt: now() }
          : i,
      ),
    });
  }

  // ---- Expenses --------------------------------------------------------

  saveExpense(input: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Expense {
    const d = this.data;
    if (input.id) {
      const expense = d.expenses.find((e) => e.id === input.id);
      if (!expense) throw new Error('Expense not found');
      // Replacing a receipt deletes the previous blob.
      if (expense.receiptFileId && expense.receiptFileId !== input.receiptFileId) {
        void fileStore.delete(expense.receiptFileId);
      }
      const updated: Expense = { ...expense, ...input, id: expense.id, updatedAt: now() };
      this.commit({ ...d, expenses: d.expenses.map((e) => (e.id === updated.id ? updated : e)) });
      return updated;
    }
    const created: Expense = { ...input, id: uid(), createdAt: now(), updatedAt: now() };
    this.commit({ ...d, expenses: [...d.expenses, created] });
    return created;
  }

  deleteExpense(id: string): void {
    const d = this.data;
    const expense = d.expenses.find((e) => e.id === id);
    if (expense?.receiptFileId) void fileStore.delete(expense.receiptFileId);
    this.commit({ ...d, expenses: d.expenses.filter((e) => e.id !== id) });
  }

  // ---- Revenues ---------------------------------------------------------

  saveRevenue(input: Omit<Revenue, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Revenue {
    const d = this.data;
    if (input.id) {
      const revenue = d.revenues.find((r) => r.id === input.id);
      if (!revenue) throw new Error('Revenue not found');
      const updated: Revenue = { ...revenue, ...input, id: revenue.id, updatedAt: now() };
      this.commit({ ...d, revenues: d.revenues.map((r) => (r.id === updated.id ? updated : r)) });
      return updated;
    }
    const created: Revenue = { ...input, id: uid(), createdAt: now(), updatedAt: now() };
    this.commit({ ...d, revenues: [...d.revenues, created] });
    return created;
  }

  deleteRevenue(id: string): void {
    const d = this.data;
    this.commit({ ...d, revenues: d.revenues.filter((r) => r.id !== id) });
  }

  // ---- Documents ---------------------------------------------------------

  async addDocument(
    meta: Omit<ProjectDocument, 'id' | 'fileId' | 'createdAt'>,
    file: Blob,
  ): Promise<ProjectDocument> {
    const fileId = uid();
    await fileStore.put(fileId, file);
    const doc: ProjectDocument = { ...meta, id: uid(), fileId, createdAt: now() };
    this.commit({ ...this.data, documents: [...this.data.documents, doc] });
    return doc;
  }

  async deleteDocument(id: string): Promise<void> {
    const d = this.data;
    const doc = d.documents.find((x) => x.id === id);
    if (doc) await fileStore.delete(doc.fileId);
    this.commit({ ...d, documents: d.documents.filter((x) => x.id !== id) });
  }

  // ---- Settings & notifications -------------------------------------------

  updateSettings(patch: Partial<Settings>): void {
    const d = this.data;
    this.commit({ ...d, settings: { ...d.settings, ...patch } });
  }

  dismissNotification(key: string): void {
    const d = this.data;
    if (d.dismissedNotifications.includes(key)) return;
    this.commit({ ...d, dismissedNotifications: [...d.dismissedNotifications, key] });
  }

  dismissNotifications(keys: string[]): void {
    const d = this.data;
    const merged = new Set([...d.dismissedNotifications, ...keys]);
    this.commit({ ...d, dismissedNotifications: [...merged] });
  }

  // ---- Bulk (backup import / reset) ----------------------------------------

  replaceAll(data: unknown): void {
    this.commit(migrate(data));
  }

  async resetAll(): Promise<void> {
    await fileStore.clear();
    await storage.clear();
    this.commit(emptyData());
  }
}

export const store = new AppStore();

/** React hook: subscribes the component to the whole dataset. */
export function useApp(): AppData {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
