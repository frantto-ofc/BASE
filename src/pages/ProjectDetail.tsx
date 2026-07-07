import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { store, useApp } from '../store/store';
import { fileStore } from '../storage';
import { useFmt, useT } from '../store/hooks';
import {
  installmentPaid,
  installmentRemaining,
  installmentStatus,
  projectFinance,
} from '../store/selectors';
import type { Expense, Installment, ProjectDocument } from '../types';
import {
  ConfirmDialog,
  EmptyState,
  InstallmentStatusBadge,
  ProgressBar,
  ProjectStatusBadge,
  StatCard,
} from '../components/ui';
import { ProjectForm } from '../components/forms/ProjectForm';
import { ExpenseForm } from '../components/forms/ExpenseForm';
import { GenerateInstallmentsForm, InstallmentForm } from '../components/forms/InstallmentForm';
import { PaymentForm } from '../components/forms/PaymentForm';
import { DocumentUpload } from '../components/forms/DocumentUpload';
import {
  IconArrowLeft,
  IconCalendar,
  IconChart,
  IconDollar,
  IconDownload,
  IconEye,
  IconFile,
  IconImage,
  IconPaperclip,
  IconPencil,
  IconPlus,
  IconReceipt,
  IconTrash,
  IconWallet,
} from '../components/icons';
import { showToast } from '../store/toast';
import { daysUntil } from '../utils/dates';
import { formatFileSize } from '../utils/format';
import { downloadBlob } from '../utils/export';
import type { TranslationKey } from '../i18n';

type Tab = 'finance' | 'expenses' | 'documents';

async function openDocument(doc: ProjectDocument, download: boolean): Promise<void> {
  const blob = await fileStore.get(doc.fileId);
  if (!blob) return;
  if (download) {
    downloadBlob(doc.name, blob);
  } else {
    const url = URL.createObjectURL(new Blob([blob], { type: doc.mimeType }));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export function ProjectDetail() {
  const { id = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const navigate = useNavigate();

  const tab = (searchParams.get('tab') as Tab) || 'finance';
  const setTab = (next: Tab) => setSearchParams(next === 'finance' ? {} : { tab: next }, { replace: true });

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newInstallment, setNewInstallment] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [editingInstallment, setEditingInstallment] = useState<Installment | null>(null);
  const [deletingInstallment, setDeletingInstallment] = useState<Installment | null>(null);
  const [paying, setPaying] = useState<Installment | null>(null);
  const [deletingPayment, setDeletingPayment] = useState<{ inst: Installment; paymentId: string } | null>(null);
  const [newExpense, setNewExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingDoc, setDeletingDoc] = useState<ProjectDocument | null>(null);

  const project = data.projects.find((p) => p.id === id);
  const finance = useMemo(() => projectFinance(data, id), [data, id]);
  const installments = useMemo(
    () =>
      data.installments
        .filter((i) => i.projectId === id)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [data, id],
  );
  const expenses = useMemo(
    () => data.expenses.filter((e) => e.projectId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [data, id],
  );
  const documents = useMemo(
    () => data.documents.filter((d) => d.projectId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data, id],
  );

  if (!project) {
    return (
      <div className="page">
        <EmptyState
          title={t('common.noResults')}
          action={
            <Link className="btn btn-secondary" to="/projects">
              {t('action.back')}
            </Link>
          }
        />
      </div>
    );
  }

  const client = data.clients.find((c) => c.id === project.clientId);
  const dueDays = project.dueDate ? daysUntil(project.dueDate) : null;

  return (
    <div className="page">
      <div className="page-header">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/projects')} aria-label={t('action.back')}>
            <IconArrowLeft size={18} />
          </button>
          <div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <h1 className="page-title">{project.name}</h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="page-subtitle">
              {client ? (
                <Link to={`/clients/${client.id}`} style={{ color: 'var(--accent-strong)' }}>
                  {client.name}
                </Link>
              ) : (
                t('common.notLinked')
              )}
              {project.category && ` · ${project.category}`}
              {project.owner && ` · ${t('projects.owner')}: ${project.owner}`}
            </p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => setEditing(true)}>
            <IconPencil size={14} />
            {t('action.edit')}
          </button>
          <button className="btn btn-danger-ghost btn-ghost" onClick={() => setDeleting(true)}>
            <IconTrash size={14} />
            {t('action.delete')}
          </button>
        </div>
      </div>

      {/* Overview strip */}
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="grid grid-2">
          <div className="stack" style={{ gap: 8 }}>
            <div className="row-between text-sm">
              <span className="muted">{t('projects.progress')}</span>
              <span className="mono-num" style={{ fontWeight: 600 }}>
                {project.progress}%
              </span>
            </div>
            <ProgressBar percent={project.progress} tone={project.progress >= 100 ? 'good' : 'accent'} />
          </div>
          <div className="row" style={{ gap: 24, flexWrap: 'wrap' }}>
            <div>
              <div className="text-sm subtle">{t('projects.startDate')}</div>
              <div className="row" style={{ gap: 6 }}>
                <IconCalendar size={14} />
                {fmt.date(project.startDate)}
              </div>
            </div>
            <div>
              <div className="text-sm subtle">{t('projects.dueDate')}</div>
              <div className="row" style={{ gap: 6 }}>
                <IconCalendar size={14} />
                {fmt.date(project.dueDate)}
                {dueDays !== null && project.status !== 'done' && project.status !== 'cancelled' && (
                  <span className={`badge ${dueDays < 0 ? 'badge-danger' : dueDays <= 7 ? 'badge-warning' : 'badge-neutral'}`}>
                    {dueDays < 0
                      ? t('projects.late')
                      : dueDays === 0
                        ? t('common.dueToday')
                        : `${t('projects.deliveryIn')} ${dueDays} ${dueDays === 1 ? t('common.day') : t('common.days')}`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Financial control */}
      <div className="grid grid-stats" style={{ marginBottom: 16 }}>
        <StatCard label={t('projects.totalValue')} value={fmt.money(finance.total)} icon={<IconDollar size={15} />} />
        <StatCard label={t('projects.received')} value={fmt.money(finance.received)} tone="positive" icon={<IconWallet size={15} />} />
        <StatCard label={t('projects.pending')} value={fmt.money(finance.pending)} icon={<IconCalendar size={15} />} />
        <StatCard label={t('projects.costs')} value={fmt.money(finance.costs)} icon={<IconReceipt size={15} />} />
        <StatCard
          label={t('projects.profit')}
          value={fmt.money(finance.profit)}
          tone={finance.profit >= 0 ? 'positive' : 'negative'}
          icon={<IconChart size={15} />}
        />
        <div className="stat-card">
          <span className="stat-label">
            <IconChart size={15} />
            {t('projects.profitMargin')}
          </span>
          <span className="stat-value">{finance.margin.toFixed(1)}%</span>
          <ProgressBar percent={finance.margin} tone={finance.margin >= 50 ? 'good' : finance.margin >= 20 ? 'accent' : 'warn'} />
        </div>
      </div>

      <div className="tabs">
        {(
          [
            ['finance', t('projects.installments')],
            ['expenses', t('projects.projectExpenses')],
            ['documents', t('projects.documents')],
          ] as [Tab, string][]
        ).map(([value, label]) => (
          <button key={value} className={`tab${tab === value ? ' active' : ''}`} onClick={() => setTab(value)}>
            {label}
            {value === 'documents' && documents.length > 0 && ` (${documents.length})`}
          </button>
        ))}
      </div>

      {tab === 'finance' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('projects.installments')}</h2>
            <div className="row" style={{ gap: 6 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setGenerating(true)}>
                {t('projects.generateInstallments')}
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setNewInstallment(true)}>
                <IconPlus size={14} />
                {t('projects.addInstallment')}
              </button>
            </div>
          </div>
          {installments.length === 0 ? (
            <EmptyState
              icon={<IconWallet size={20} />}
              title={t('projects.noInstallments')}
              body={t('projects.installmentsHint')}
            />
          ) : (
            <div className="card-body stack" style={{ gap: 10 }}>
              {installments.map((inst) => {
                const status = installmentStatus(inst);
                const paid = installmentPaid(inst);
                const remaining = installmentRemaining(inst);
                return (
                  <div key={inst.id} className="card card-pad" style={{ boxShadow: 'none' }}>
                    <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                          <strong>{inst.description || t('projects.installmentOf')}</strong>
                          <InstallmentStatusBadge status={status} />
                        </div>
                        <div className="cell-sub">
                          {t('inst.dueDate')}: {fmt.date(inst.dueDate)} · {t('inst.paidAmount')}:{' '}
                          {fmt.money(paid)} {t('common.of')} {fmt.money(inst.amount)}
                        </div>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        {status !== 'paid' && (
                          <button className="btn btn-primary btn-sm" onClick={() => setPaying(inst)}>
                            {t('action.registerPayment')}
                          </button>
                        )}
                        <button
                          className="btn btn-ghost btn-icon"
                          aria-label={t('action.edit')}
                          onClick={() => setEditingInstallment(inst)}
                        >
                          <IconPencil size={15} />
                        </button>
                        <button
                          className="btn btn-danger-ghost btn-icon btn-ghost"
                          aria-label={t('action.delete')}
                          onClick={() => setDeletingInstallment(inst)}
                        >
                          <IconTrash size={15} />
                        </button>
                      </div>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <ProgressBar percent={(paid / inst.amount) * 100} tone={status === 'paid' ? 'good' : 'accent'} />
                    </div>
                    {status !== 'paid' && remaining > 0 && (
                      <div className="text-sm subtle" style={{ marginTop: 6 }}>
                        {t('inst.remaining')}: <strong className="mono-num">{fmt.money(remaining)}</strong>
                      </div>
                    )}
                    {inst.payments.length > 0 && (
                      <div className="stack" style={{ gap: 0, marginTop: 8 }}>
                        {inst.payments.map((p) => (
                          <div key={p.id} className="list-row" style={{ padding: '7px 0' }}>
                            <IconWallet size={14} />
                            <div style={{ flex: 1 }}>
                              <span className="mono-num" style={{ fontWeight: 600 }}>
                                {fmt.money(p.amount)}
                              </span>
                              <span className="cell-sub">
                                {fmt.date(p.date)}
                                {p.method && ` · ${t(`pay.${p.method}` as TranslationKey)}`}
                                {p.note && ` · ${p.note}`}
                              </span>
                            </div>
                            <button
                              className="btn btn-danger-ghost btn-icon btn-ghost"
                              aria-label={t('action.delete')}
                              onClick={() => setDeletingPayment({ inst, paymentId: p.id })}
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'expenses' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              {t('projects.projectExpenses')} · {fmt.money(finance.costs)}
            </h2>
            <button className="btn btn-primary btn-sm" onClick={() => setNewExpense(true)}>
              <IconPlus size={14} />
              {t('projects.addExpense')}
            </button>
          </div>
          {expenses.length === 0 ? (
            <EmptyState icon={<IconReceipt size={20} />} title={t('projects.noExpenses')} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('expenses.date')}</th>
                    <th>{t('expenses.category')}</th>
                    <th>{t('expenses.description')}</th>
                    <th>{t('expenses.receipt')}</th>
                    <th className="num">{t('expenses.amount')}</th>
                    <th className="actions-cell" aria-label={t('common.actions')} />
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e) => (
                    <tr key={e.id}>
                      <td>{fmt.date(e.date)}</td>
                      <td>
                        <span className="badge badge-neutral">{t(`expcat.${e.category}` as TranslationKey)}</span>
                      </td>
                      <td className="muted">{e.description || '—'}</td>
                      <td>
                        {e.receiptFileId ? (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              void fileStore.get(e.receiptFileId!).then((b) => b && downloadBlob(e.receiptName || 'comprovante', b))
                            }
                          >
                            <IconPaperclip size={13} />
                            {e.receiptName || t('expenses.receipt')}
                          </button>
                        ) : (
                          <span className="subtle">—</span>
                        )}
                      </td>
                      <td className="num">{fmt.money(e.amount)}</td>
                      <td className="actions-cell">
                        <button
                          className="btn btn-ghost btn-icon"
                          aria-label={t('action.edit')}
                          onClick={() => setEditingExpense(e)}
                        >
                          <IconPencil size={15} />
                        </button>
                        <button
                          className="btn btn-danger-ghost btn-icon btn-ghost"
                          aria-label={t('action.delete')}
                          onClick={() => setDeletingExpense(e)}
                        >
                          <IconTrash size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'documents' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('projects.documents')}</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setUploading(true)}>
              <IconPlus size={14} />
              {t('docs.upload')}
            </button>
          </div>
          {documents.length === 0 ? (
            <EmptyState icon={<IconFile size={20} />} title={t('projects.noDocuments')} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('docs.name')}</th>
                    <th>{t('docs.type')}</th>
                    <th>{t('docs.size')}</th>
                    <th>{t('docs.date')}</th>
                    <th className="actions-cell" aria-label={t('common.actions')} />
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc.id}>
                      <td>
                        <div className="row">
                          {doc.mimeType.startsWith('image/') ? <IconImage size={16} /> : <IconFile size={16} />}
                          <span className="cell-main">{doc.name}</span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">{t(`doctype.${doc.docType}` as TranslationKey)}</span>
                      </td>
                      <td className="muted">{formatFileSize(doc.size)}</td>
                      <td className="muted">{fmt.date(doc.createdAt.slice(0, 10))}</td>
                      <td className="actions-cell">
                        <button
                          className="btn btn-ghost btn-icon"
                          aria-label={t('action.view')}
                          onClick={() => void openDocument(doc, false)}
                        >
                          <IconEye size={15} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon"
                          aria-label={t('action.download')}
                          onClick={() => void openDocument(doc, true)}
                        >
                          <IconDownload size={15} />
                        </button>
                        <button
                          className="btn btn-danger-ghost btn-icon btn-ghost"
                          aria-label={t('action.delete')}
                          onClick={() => setDeletingDoc(doc)}
                        >
                          <IconTrash size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {editing && <ProjectForm project={project} onClose={() => setEditing(false)} />}
      {deleting && (
        <ConfirmDialog
          message={t('confirm.deleteProject')}
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            store.deleteProject(project.id);
            showToast(t('toast.deleted'));
            navigate('/projects');
          }}
        />
      )}
      {newInstallment && <InstallmentForm projectId={project.id} onClose={() => setNewInstallment(false)} />}
      {generating && (
        <GenerateInstallmentsForm
          projectId={project.id}
          defaultTotal={finance.pending}
          onClose={() => setGenerating(false)}
        />
      )}
      {editingInstallment && (
        <InstallmentForm
          projectId={project.id}
          installment={editingInstallment}
          onClose={() => setEditingInstallment(null)}
        />
      )}
      {deletingInstallment && (
        <ConfirmDialog
          message={t('confirm.deleteInstallment')}
          onCancel={() => setDeletingInstallment(null)}
          onConfirm={() => {
            store.deleteInstallment(deletingInstallment.id);
            setDeletingInstallment(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
      {paying && <PaymentForm installment={paying} onClose={() => setPaying(null)} />}
      {deletingPayment && (
        <ConfirmDialog
          message={t('confirm.deletePayment')}
          onCancel={() => setDeletingPayment(null)}
          onConfirm={() => {
            store.deletePayment(deletingPayment.inst.id, deletingPayment.paymentId);
            setDeletingPayment(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
      {newExpense && <ExpenseForm fixedProjectId={project.id} onClose={() => setNewExpense(false)} />}
      {editingExpense && <ExpenseForm expense={editingExpense} onClose={() => setEditingExpense(null)} />}
      {deletingExpense && (
        <ConfirmDialog
          message={t('confirm.deleteExpense')}
          onCancel={() => setDeletingExpense(null)}
          onConfirm={() => {
            store.deleteExpense(deletingExpense.id);
            setDeletingExpense(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
      {uploading && <DocumentUpload projectId={project.id} onClose={() => setUploading(false)} />}
      {deletingDoc && (
        <ConfirmDialog
          message={t('confirm.deleteDocument')}
          onCancel={() => setDeletingDoc(null)}
          onConfirm={() => {
            void store.deleteDocument(deletingDoc.id);
            setDeletingDoc(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
    </div>
  );
}
