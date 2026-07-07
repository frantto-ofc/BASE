/**
 * Domain model for Studio Finance.
 *
 * All entities are plain serializable objects. Every entity carries
 * `createdAt`/`updatedAt` ISO timestamps so a future sync layer can do
 * last-write-wins conflict resolution without schema changes.
 */

export type ID = string;

export interface Client {
  id: ID;
  name: string;
  company: string;
  email: string;
  phone: string;
  whatsapp: string;
  taxId: string; // CPF/CNPJ
  address: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectStatus = 'briefing' | 'in_progress' | 'approval' | 'done' | 'cancelled';

export const PROJECT_STATUSES: ProjectStatus[] = [
  'briefing',
  'in_progress',
  'approval',
  'done',
  'cancelled',
];

export interface Project {
  id: ID;
  name: string;
  clientId: ID | null;
  totalValue: number;
  startDate: string; // yyyy-mm-dd
  dueDate: string; // yyyy-mm-dd
  status: ProjectStatus;
  progress: number; // 0..100
  owner: string; // responsável
  category: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseKind = 'fixed' | 'variable';

export interface Expense {
  id: ID;
  kind: ExpenseKind;
  category: string;
  amount: number;
  date: string; // yyyy-mm-dd
  description: string;
  paymentMethod: string;
  projectId: ID | null;
  notes: string;
  /** IndexedDB key of the attached receipt (comprovante), if any. */
  receiptFileId: ID | null;
  receiptName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: ID;
  amount: number;
  date: string; // yyyy-mm-dd
  method: string;
  note: string;
}

/**
 * A receivable installment (parcela) of a project. Status is always derived
 * from `payments` + `dueDate` (see selectors), never stored, so it can never
 * go stale.
 */
export interface Installment {
  id: ID;
  projectId: ID;
  description: string;
  amount: number;
  dueDate: string; // yyyy-mm-dd
  payments: Payment[];
  createdAt: string;
  updatedAt: string;
}

export type InstallmentStatus = 'paid' | 'partial' | 'pending' | 'overdue';

export type RevenueStatus = 'received' | 'pending';

/** Standalone revenue not tied to project installments (receitas avulsas). */
export interface Revenue {
  id: ID;
  clientId: ID | null;
  projectId: ID | null;
  description: string;
  amount: number;
  date: string; // yyyy-mm-dd
  status: RevenueStatus;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export type DocumentType =
  | 'contract'
  | 'briefing'
  | 'invoice'
  | 'receipt'
  | 'project_file'
  | 'pdf'
  | 'image'
  | 'other';

export const DOCUMENT_TYPES: DocumentType[] = [
  'contract',
  'briefing',
  'invoice',
  'receipt',
  'project_file',
  'pdf',
  'image',
  'other',
];

export interface ProjectDocument {
  id: ID;
  projectId: ID;
  name: string;
  docType: DocumentType;
  mimeType: string;
  size: number;
  /** IndexedDB key holding the binary content. */
  fileId: ID;
  createdAt: string;
}

export type TaxRegime = 'mei' | 'simples' | 'lucro_presumido' | 'autonomo' | 'custom';

export const TAX_REGIMES: TaxRegime[] = ['mei', 'simples', 'lucro_presumido', 'autonomo', 'custom'];

export type ThemeMode = 'light' | 'dark' | 'system';
export type CurrencyCode = 'BRL' | 'USD' | 'EUR';
export type Language = 'pt-BR' | 'en-US';

export interface Settings {
  studioName: string;
  logo: string | null; // data URL
  monthlyGoal: number;
  taxPercent: number;
  taxRegime: TaxRegime;
  theme: ThemeMode;
  currency: CurrencyCode;
  language: Language;
}

export interface AppData {
  schemaVersion: number;
  clients: Client[];
  projects: Project[];
  expenses: Expense[];
  installments: Installment[];
  revenues: Revenue[];
  documents: ProjectDocument[];
  settings: Settings;
  /** Notification keys the user dismissed (kept so they don't reappear). */
  dismissedNotifications: string[];
}

export const SCHEMA_VERSION = 1;

export function defaultSettings(): Settings {
  return {
    studioName: 'Meu Estúdio',
    logo: null,
    monthlyGoal: 10000,
    taxPercent: 6,
    taxRegime: 'mei',
    theme: 'system',
    currency: 'BRL',
    language: 'pt-BR',
  };
}

export function emptyData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    clients: [],
    projects: [],
    expenses: [],
    installments: [],
    revenues: [],
    documents: [],
    settings: defaultSettings(),
    dismissedNotifications: [],
  };
}
