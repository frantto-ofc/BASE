import { useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { store, useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import {
  clientPayments,
  clientPendingInstallments,
  clientProjects,
  clientTotals,
  projectFinance,
} from '../store/selectors';
import {
  ConfirmDialog,
  EmptyState,
  InstallmentStatusBadge,
  ProgressBar,
  ProjectStatusBadge,
  StatCard,
} from '../components/ui';
import { ClientForm } from '../components/forms/ClientForm';
import { ProjectForm } from '../components/forms/ProjectForm';
import {
  IconArrowLeft,
  IconDollar,
  IconFolder,
  IconPencil,
  IconPlus,
  IconTrash,
  IconWallet,
} from '../components/icons';
import { showToast } from '../store/toast';
import type { TranslationKey } from '../i18n';

type Tab = 'projects' | 'history' | 'payments' | 'pending';

export function ClientDetail() {
  const { id = '' } = useParams();
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('projects');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newProject, setNewProject] = useState(false);

  const client = data.clients.find((c) => c.id === id);
  const projects = useMemo(() => (client ? clientProjects(data, client.id) : []), [data, client]);
  const totals = useMemo(
    () => (client ? clientTotals(data, client.id) : { billed: 0, received: 0, pending: 0 }),
    [data, client],
  );
  const payments = useMemo(() => (client ? clientPayments(data, client.id) : []), [data, client]);
  const pending = useMemo(
    () => (client ? clientPendingInstallments(data, client.id) : []),
    [data, client],
  );

  if (!client) {
    return (
      <div className="page">
        <EmptyState title={t('common.noResults')} action={<Link className="btn btn-secondary" to="/clients">{t('action.back')}</Link>} />
      </div>
    );
  }

  const infoRows: [string, string][] = [
    [t('clients.company'), client.company],
    [t('clients.email'), client.email],
    [t('clients.phone'), client.phone],
    [t('clients.whatsapp'), client.whatsapp],
    [t('clients.taxId'), client.taxId],
    [t('clients.address'), client.address],
    [t('clients.notes'), client.notes],
  ];

  const tabs: [Tab, TranslationKey][] = [
    ['projects', 'clients.projectsLinked'],
    ['history', 'clients.financialHistory'],
    ['payments', 'clients.paymentsMade'],
    ['pending', 'clients.pendingInstallments'],
  ];

  return (
    <div className="page">
      <div className="page-header">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/clients')} aria-label={t('action.back')}>
            <IconArrowLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">{client.name}</h1>
            <p className="page-subtitle">
              {client.company || '—'} · {t('clients.since')} {fmt.date(client.createdAt.slice(0, 10))}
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
          <button className="btn btn-primary" onClick={() => setNewProject(true)}>
            <IconPlus size={15} />
            {t('projects.new')}
          </button>
        </div>
      </div>

      <div className="grid grid-stats" style={{ marginBottom: 16 }}>
        <StatCard label={t('clients.totalBilled')} value={fmt.money(totals.billed)} icon={<IconDollar size={15} />} />
        <StatCard label={t('clients.totalReceived')} value={fmt.money(totals.received)} tone="positive" icon={<IconWallet size={15} />} />
        <StatCard
          label={t('clients.totalPending')}
          value={fmt.money(totals.pending)}
          tone={totals.pending > 0.005 ? 'negative' : 'default'}
          icon={<IconFolder size={15} />}
        />
      </div>

      <div className="detail-grid">
        <div className="card card-pad stack" style={{ gap: 12 }}>
          {infoRows.map(([label, value]) => (
            <div key={label}>
              <div className="text-sm subtle">{label}</div>
              <div style={{ wordBreak: 'break-word' }}>{value || '—'}</div>
            </div>
          ))}
        </div>

        <div style={{ minWidth: 0 }}>
          <div className="tabs">
            {tabs.map(([value, key]) => (
              <button key={value} className={`tab${tab === value ? ' active' : ''}`} onClick={() => setTab(value)}>
                {t(key)}
              </button>
            ))}
          </div>

          {tab === 'projects' && (
            <div className="card">
              {projects.length === 0 ? (
                <EmptyState icon={<IconFolder size={20} />} title={t('clients.noProjects')} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t('projects.name')}</th>
                        <th>{t('projects.status')}</th>
                        <th>{t('projects.progress')}</th>
                        <th className="num">{t('projects.totalValue')}</th>
                        <th className="num">{t('projects.received')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map((p) => {
                        const f = projectFinance(data, p.id);
                        return (
                          <tr key={p.id} className="clickable" onClick={() => navigate(`/projects/${p.id}`)}>
                            <td className="cell-main">{p.name}</td>
                            <td>
                              <ProjectStatusBadge status={p.status} />
                            </td>
                            <td style={{ minWidth: 120 }}>
                              <ProgressBar percent={p.progress} />
                            </td>
                            <td className="num">{fmt.money(f.total)}</td>
                            <td className="num">{fmt.money(f.received)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="card">
              {payments.length === 0 && pending.length === 0 ? (
                <EmptyState icon={<IconWallet size={20} />} title={t('clients.noPayments')} />
              ) : (
                <div className="card-body stack" style={{ gap: 0 }}>
                  {[...payments.map((p) => ({
                      key: `pay:${p.payment.id}`,
                      date: p.payment.date,
                      label: `${p.project?.name ?? ''} — ${p.installment.description || t('projects.installmentOf')}`,
                      amount: p.payment.amount,
                      positive: true,
                    })),
                    ...pending.map((item) => ({
                      key: `pend:${item.installment.id}`,
                      date: item.installment.dueDate,
                      label: `${item.project?.name ?? ''} — ${item.installment.description || t('inst.pending')}`,
                      amount: -item.remaining,
                      positive: false,
                    }))]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((row) => (
                      <div key={row.key} className="list-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="cell-main">{row.label}</div>
                          <div className="cell-sub">{fmt.date(row.date)}</div>
                        </div>
                        <strong
                          className="mono-num"
                          style={{ color: row.positive ? 'var(--good-text)' : 'var(--warning-text)' }}
                        >
                          {row.positive ? '+' : ''}
                          {fmt.money(Math.abs(row.amount))}
                        </strong>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {tab === 'payments' && (
            <div className="card">
              {payments.length === 0 ? (
                <EmptyState icon={<IconWallet size={20} />} title={t('clients.noPayments')} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t('inst.paymentDate')}</th>
                        <th>{t('revenues.project')}</th>
                        <th>{t('pay.method')}</th>
                        <th className="num">{t('inst.paymentAmount')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.payment.id}>
                          <td>{fmt.date(p.payment.date)}</td>
                          <td>
                            <div className="cell-main">{p.project?.name ?? '—'}</div>
                            <div className="cell-sub">{p.installment.description}</div>
                          </td>
                          <td className="muted">
                            {p.payment.method ? t(`pay.${p.payment.method}` as TranslationKey) : '—'}
                          </td>
                          <td className="num">{fmt.money(p.payment.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'pending' && (
            <div className="card">
              {pending.length === 0 ? (
                <EmptyState icon={<IconWallet size={20} />} title={t('clients.noPending')} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t('inst.dueDate')}</th>
                        <th>{t('revenues.project')}</th>
                        <th>{t('projects.status')}</th>
                        <th className="num">{t('inst.remaining')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pending.map((item) => (
                        <tr
                          key={item.installment.id}
                          className="clickable"
                          onClick={() => navigate(`/projects/${item.installment.projectId}`)}
                        >
                          <td>{fmt.date(item.installment.dueDate)}</td>
                          <td>
                            <div className="cell-main">{item.project?.name ?? '—'}</div>
                            <div className="cell-sub">{item.installment.description}</div>
                          </td>
                          <td>
                            <InstallmentStatusBadge status={item.status} />
                          </td>
                          <td className="num">{fmt.money(item.remaining)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {editing && <ClientForm client={client} onClose={() => setEditing(false)} />}
      {newProject && (
        <ProjectForm
          defaultClientId={client.id}
          onClose={() => setNewProject(false)}
          onSaved={(p) => navigate(`/projects/${p.id}`)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          message={t('confirm.deleteClient')}
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            store.deleteClient(client.id);
            showToast(t('toast.deleted'));
            navigate('/clients');
          }}
        />
      )}
    </div>
  );
}
