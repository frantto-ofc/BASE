import type {
  AppData,
  Installment,
  InstallmentStatus,
  Payment,
  Project,
} from '../types';
import {
  daysUntil,
  isSameMonth,
  isSameYear,
  monthKey,
  monthKeyOfISO,
  monthStart,
  todayISO,
} from '../utils/dates';

// ---- Installments ----------------------------------------------------------

export function installmentPaid(inst: Installment): number {
  return inst.payments.reduce((sum, p) => sum + p.amount, 0);
}

export function installmentRemaining(inst: Installment): number {
  return Math.max(0, inst.amount - installmentPaid(inst));
}

/** Derived, never stored: paid → partial → overdue → pending. */
export function installmentStatus(inst: Installment): InstallmentStatus {
  const paid = installmentPaid(inst);
  if (paid >= inst.amount - 0.005) return 'paid';
  if (inst.dueDate && inst.dueDate < todayISO()) return 'overdue';
  return paid > 0 ? 'partial' : 'pending';
}

// ---- Project finance ---------------------------------------------------------

export interface ProjectFinance {
  total: number;
  received: number;
  pending: number;
  costs: number;
  profit: number;
  /** Profit as % of total value (0 when there is no value). */
  margin: number;
}

export function projectFinance(data: AppData, projectId: string): ProjectFinance {
  const project = data.projects.find((p) => p.id === projectId);
  const total = project?.totalValue ?? 0;
  const insts = data.installments.filter((i) => i.projectId === projectId);
  const received =
    insts.reduce((sum, i) => sum + installmentPaid(i), 0) +
    data.revenues
      .filter((r) => r.projectId === projectId && r.status === 'received')
      .reduce((sum, r) => sum + r.amount, 0);
  const costs = data.expenses
    .filter((e) => e.projectId === projectId)
    .reduce((sum, e) => sum + e.amount, 0);
  const profit = total - costs;
  return {
    total,
    received,
    pending: Math.max(0, total - received),
    costs,
    profit,
    margin: total > 0 ? (profit / total) * 100 : 0,
  };
}

export const ACTIVE_STATUSES: Project['status'][] = ['briefing', 'in_progress', 'approval'];

export function activeProjects(data: AppData): Project[] {
  return data.projects.filter((p) => ACTIVE_STATUSES.includes(p.status));
}

export interface RankedProject {
  project: Project;
  finance: ProjectFinance;
}

export function topProfitableProjects(data: AppData, count = 3): RankedProject[] {
  return data.projects
    .filter((p) => p.status !== 'cancelled')
    .map((project) => ({ project, finance: projectFinance(data, project.id) }))
    .sort((a, b) => b.finance.profit - a.finance.profit)
    .slice(0, count);
}

// ---- Month / period metrics -----------------------------------------------------

export interface PeriodMetrics {
  /** Installment payments received + standalone revenues received. */
  received: number;
  expenses: number;
  tax: number;
  /** received − expenses. */
  net: number;
  /** received − expenses − tax. */
  netProfit: number;
}

function receivedInPeriod(data: AppData, inPeriod: (iso: string) => boolean): number {
  let sum = 0;
  for (const inst of data.installments) {
    for (const p of inst.payments) if (inPeriod(p.date)) sum += p.amount;
  }
  for (const r of data.revenues) {
    if (r.status === 'received' && inPeriod(r.date)) sum += r.amount;
  }
  return sum;
}

function expensesInPeriod(data: AppData, inPeriod: (iso: string) => boolean): number {
  return data.expenses.filter((e) => inPeriod(e.date)).reduce((s, e) => s + e.amount, 0);
}

export function periodMetrics(data: AppData, inPeriod: (iso: string) => boolean): PeriodMetrics {
  const received = receivedInPeriod(data, inPeriod);
  const expenses = expensesInPeriod(data, inPeriod);
  const tax = received * (data.settings.taxPercent / 100);
  return { received, expenses, tax, net: received - expenses, netProfit: received - expenses - tax };
}

export function monthMetrics(data: AppData, ref = new Date()): PeriodMetrics {
  return periodMetrics(data, (iso) => isSameMonth(iso, ref));
}

export function yearMetrics(data: AppData, ref = new Date()): PeriodMetrics {
  return periodMetrics(data, (iso) => isSameYear(iso, ref));
}

/** Everything still owed: open installment remainders + pending revenues. */
export function totalReceivable(data: AppData): number {
  const insts = data.installments.reduce((sum, i) => sum + installmentRemaining(i), 0);
  const revs = data.revenues
    .filter((r) => r.status === 'pending')
    .reduce((sum, r) => sum + r.amount, 0);
  return insts + revs;
}

// ---- Dashboard lists -------------------------------------------------------------

export interface InstallmentWithProject {
  installment: Installment;
  project: Project | undefined;
  status: InstallmentStatus;
  remaining: number;
}

function withProject(data: AppData, inst: Installment): InstallmentWithProject {
  return {
    installment: inst,
    project: data.projects.find((p) => p.id === inst.projectId),
    status: installmentStatus(inst),
    remaining: installmentRemaining(inst),
  };
}

/** Open installments due within the next `days` days (today inclusive). */
export function upcomingInstallments(data: AppData, days = 7): InstallmentWithProject[] {
  return data.installments
    .filter((i) => {
      if (installmentStatus(i) === 'paid') return false;
      const d = daysUntil(i.dueDate);
      return d >= 0 && d <= days;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((i) => withProject(data, i));
}

export function overdueInstallments(data: AppData): InstallmentWithProject[] {
  return data.installments
    .filter((i) => installmentStatus(i) === 'overdue')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((i) => withProject(data, i));
}

// ---- Time series (charts / reports) ------------------------------------------------

export interface MonthPoint {
  key: string; // yyyy-mm
  revenue: number;
  expenses: number;
  balance: number;
}

/** Last `months` months of received revenue vs expenses, oldest first. */
export function monthlySeries(data: AppData, months = 6): MonthPoint[] {
  const points: MonthPoint[] = [];
  for (let offset = months - 1; offset >= 0; offset--) {
    const start = monthStart(-offset);
    const key = monthKey(start);
    const inPeriod = (iso: string) => monthKeyOfISO(iso) === key;
    const revenue = receivedInPeriod(data, inPeriod);
    const expenses = expensesInPeriod(data, inPeriod);
    points.push({ key, revenue, expenses, balance: revenue - expenses });
  }
  return points;
}

export interface CategoryTotal {
  category: string;
  total: number;
}

export function expensesByCategory(data: AppData, inPeriod: (iso: string) => boolean): CategoryTotal[] {
  const map = new Map<string, number>();
  for (const e of data.expenses) {
    if (!inPeriod(e.date)) continue;
    map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
  }
  return [...map.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

export interface ClientRevenue {
  clientId: string | null;
  total: number;
}

export function revenueByClient(data: AppData, inPeriod: (iso: string) => boolean): ClientRevenue[] {
  const map = new Map<string | null, number>();
  for (const inst of data.installments) {
    const project = data.projects.find((p) => p.id === inst.projectId);
    const clientId = project?.clientId ?? null;
    for (const p of inst.payments) {
      if (inPeriod(p.date)) map.set(clientId, (map.get(clientId) ?? 0) + p.amount);
    }
  }
  for (const r of data.revenues) {
    if (r.status === 'received' && inPeriod(r.date)) {
      map.set(r.clientId ?? null, (map.get(r.clientId ?? null) ?? 0) + r.amount);
    }
  }
  return [...map.entries()]
    .map(([clientId, total]) => ({ clientId, total }))
    .sort((a, b) => b.total - a.total);
}

// ---- Client financial view ------------------------------------------------------------

export interface ClientPayment {
  payment: Payment;
  installment: Installment;
  project: Project | undefined;
}

export function clientProjects(data: AppData, clientId: string): Project[] {
  return data.projects.filter((p) => p.clientId === clientId);
}

export function clientPayments(data: AppData, clientId: string): ClientPayment[] {
  const projectIds = new Set(clientProjects(data, clientId).map((p) => p.id));
  const out: ClientPayment[] = [];
  for (const inst of data.installments) {
    if (!projectIds.has(inst.projectId)) continue;
    const project = data.projects.find((p) => p.id === inst.projectId);
    for (const payment of inst.payments) out.push({ payment, installment: inst, project });
  }
  return out.sort((a, b) => b.payment.date.localeCompare(a.payment.date));
}

export function clientPendingInstallments(data: AppData, clientId: string): InstallmentWithProject[] {
  const projectIds = new Set(clientProjects(data, clientId).map((p) => p.id));
  return data.installments
    .filter((i) => projectIds.has(i.projectId) && installmentStatus(i) !== 'paid')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((i) => withProject(data, i));
}

export interface ClientTotals {
  billed: number;
  received: number;
  pending: number;
}

export function clientTotals(data: AppData, clientId: string): ClientTotals {
  const projects = clientProjects(data, clientId);
  const billed = projects.reduce((s, p) => s + p.totalValue, 0);
  const projectIds = new Set(projects.map((p) => p.id));
  let received = data.installments
    .filter((i) => projectIds.has(i.projectId))
    .reduce((s, i) => s + installmentPaid(i), 0);
  received += data.revenues
    .filter((r) => r.clientId === clientId && r.status === 'received')
    .reduce((s, r) => s + r.amount, 0);
  const pending =
    data.installments
      .filter((i) => projectIds.has(i.projectId))
      .reduce((s, i) => s + installmentRemaining(i), 0) +
    data.revenues
      .filter((r) => r.clientId === clientId && r.status === 'pending')
      .reduce((s, r) => s + r.amount, 0);
  return { billed, received, pending };
}

// ---- Notifications ---------------------------------------------------------------------

export type NotificationKind = 'due_soon' | 'overdue' | 'project_due' | 'project_late' | 'goal' | 'tax';

export interface AppNotification {
  /** Stable key — dismissal is persisted against it. */
  key: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Route the notification links to. */
  to: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
}

/**
 * Notifications are pure derivations of the dataset — nothing is scheduled
 * or stored except the user's dismissals.
 */
export function buildNotifications(
  data: AppData,
  t: (key: string, params?: Record<string, string | number>) => string,
  formatMoneyFn: (v: number) => string,
  formatDateFn: (iso: string) => string,
): AppNotification[] {
  const out: AppNotification[] = [];
  const nowKey = monthKey(new Date());

  for (const item of overdueInstallments(data)) {
    out.push({
      key: `overdue:${item.installment.id}:${item.installment.dueDate}`,
      kind: 'overdue',
      title: t('notif.overdue'),
      body: `${item.project?.name ?? ''} — ${item.installment.description || t('inst.dueDate')} · ${formatMoneyFn(item.remaining)} · ${formatDateFn(item.installment.dueDate)}`,
      to: `/projects/${item.installment.projectId}`,
      severity: 'critical',
    });
  }

  for (const item of upcomingInstallments(data, 7)) {
    out.push({
      key: `due:${item.installment.id}:${item.installment.dueDate}`,
      kind: 'due_soon',
      title: t('notif.dueSoon'),
      body: `${item.project?.name ?? ''} — ${formatMoneyFn(item.remaining)} · ${formatDateFn(item.installment.dueDate)}`,
      to: `/projects/${item.installment.projectId}`,
      severity: 'warning',
    });
  }

  for (const p of activeProjects(data)) {
    if (!p.dueDate) continue;
    const d = daysUntil(p.dueDate);
    if (d < 0) {
      out.push({
        key: `projlate:${p.id}:${p.dueDate}`,
        kind: 'project_late',
        title: t('notif.projectLate'),
        body: `${p.name} · ${formatDateFn(p.dueDate)}`,
        to: `/projects/${p.id}`,
        severity: 'critical',
      });
    } else if (d <= 7) {
      out.push({
        key: `projdue:${p.id}:${p.dueDate}`,
        kind: 'project_due',
        title: t('notif.projectDue'),
        body: `${p.name} · ${formatDateFn(p.dueDate)}`,
        to: `/projects/${p.id}`,
        severity: 'warning',
      });
    }
  }

  const metrics = monthMetrics(data);
  const goal = data.settings.monthlyGoal;
  if (goal > 0 && metrics.received >= goal) {
    out.push({
      key: `goal:${nowKey}`,
      kind: 'goal',
      title: t('notif.goal'),
      body: t('notif.goalBody', {
        percent: `${Math.round((metrics.received / goal) * 100)}%`,
      }),
      to: '/',
      severity: 'success',
    });
  }

  if (metrics.tax > 0) {
    out.push({
      key: `tax:${nowKey}`,
      kind: 'tax',
      title: t('notif.tax'),
      body: t('notif.taxBody', { amount: formatMoneyFn(metrics.tax) }),
      to: '/taxes',
      severity: 'info',
    });
  }

  return out.filter((n) => !data.dismissedNotifications.includes(n.key));
}
