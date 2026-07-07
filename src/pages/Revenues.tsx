import { useMemo, useState } from 'react';
import { store, useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import type { Revenue } from '../types';
import { ConfirmDialog, EmptyState, StatCard } from '../components/ui';
import { RevenueForm } from '../components/forms/RevenueForm';
import { IconPencil, IconPlus, IconSearch, IconTrash, IconWallet } from '../components/icons';
import { showToast } from '../store/toast';
import type { TranslationKey } from '../i18n';

type StatusTab = 'all' | 'received' | 'pending';

export function Revenues() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const [tab, setTab] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Revenue | null>(null);
  const [deleting, setDeleting] = useState<Revenue | null>(null);

  const totalReceived = data.revenues.filter((r) => r.status === 'received').reduce((s, r) => s + r.amount, 0);
  const totalPending = data.revenues.filter((r) => r.status === 'pending').reduce((s, r) => s + r.amount, 0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.revenues
      .filter((r) => (tab === 'all' ? true : r.status === tab))
      .filter((r) => {
        if (!q) return true;
        const clientName = data.clients.find((c) => c.id === r.clientId)?.name ?? '';
        const projectName = data.projects.find((p) => p.id === r.projectId)?.name ?? '';
        const category = t(`revcat.${r.category}` as TranslationKey);
        return [r.description, category, clientName, projectName].some((f) => f.toLowerCase().includes(q));
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, tab, query, t]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('revenues.title')}</h1>
          <p className="page-subtitle">
            {data.revenues.length} {t('common.items')}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <IconPlus size={15} />
            {t('revenues.new')}
          </button>
        </div>
      </div>

      <div className="grid grid-stats" style={{ marginBottom: 16 }}>
        <StatCard label={t('revenues.totalReceived')} value={fmt.money(totalReceived)} tone="positive" icon={<IconWallet size={15} />} />
        <StatCard label={t('revenues.totalPending')} value={fmt.money(totalPending)} icon={<IconWallet size={15} />} />
      </div>

      <div className="row" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="search-box">
          <IconSearch size={15} />
          <input
            className="input"
            placeholder={t('revenues.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="segmented">
          {(
            [
              ['all', t('common.all')],
              ['received', t('revenues.received')],
              ['pending', t('revenues.pending')],
            ] as [StatusTab, string][]
          ).map(([value, label]) => (
            <button key={value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {rows.length === 0 ? (
          <EmptyState
            icon={<IconWallet size={20} />}
            title={query || tab !== 'all' ? t('common.noResults') : t('revenues.empty')}
            body={query || tab !== 'all' ? undefined : t('revenues.emptyBody')}
            action={
              !query && tab === 'all' ? (
                <button className="btn btn-primary" onClick={() => setCreating(true)}>
                  <IconPlus size={15} />
                  {t('revenues.new')}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('revenues.date')}</th>
                  <th>{t('revenues.description')}</th>
                  <th>{t('revenues.client')}</th>
                  <th>{t('revenues.project')}</th>
                  <th>{t('revenues.category')}</th>
                  <th>{t('revenues.status')}</th>
                  <th className="num">{t('revenues.amount')}</th>
                  <th className="actions-cell" aria-label={t('common.actions')} />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const client = data.clients.find((c) => c.id === r.clientId);
                  const project = data.projects.find((p) => p.id === r.projectId);
                  return (
                    <tr key={r.id}>
                      <td>{fmt.date(r.date)}</td>
                      <td className="cell-main">{r.description || '—'}</td>
                      <td className="muted">{client?.name ?? '—'}</td>
                      <td className="muted">{project?.name ?? '—'}</td>
                      <td>{t(`revcat.${r.category}` as TranslationKey)}</td>
                      <td>
                        <span className={`badge ${r.status === 'received' ? 'badge-success' : 'badge-warning'}`}>
                          <span className="badge-dot" />
                          {r.status === 'received' ? t('revenues.received') : t('revenues.pending')}
                        </span>
                      </td>
                      <td className="num">{fmt.money(r.amount)}</td>
                      <td className="actions-cell">
                        <button className="btn btn-ghost btn-icon" aria-label={t('action.edit')} onClick={() => setEditing(r)}>
                          <IconPencil size={15} />
                        </button>
                        <button
                          className="btn btn-danger-ghost btn-icon btn-ghost"
                          aria-label={t('action.delete')}
                          onClick={() => setDeleting(r)}
                        >
                          <IconTrash size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {creating && <RevenueForm onClose={() => setCreating(false)} />}
      {editing && <RevenueForm revenue={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          message={t('confirm.deleteRevenue')}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            store.deleteRevenue(deleting.id);
            setDeleting(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
    </div>
  );
}
