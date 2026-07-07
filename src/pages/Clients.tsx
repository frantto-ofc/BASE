import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../store/store';
import { store } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import { clientProjects, clientTotals } from '../store/selectors';
import type { Client } from '../types';
import { ConfirmDialog, EmptyState } from '../components/ui';
import { ClientForm } from '../components/forms/ClientForm';
import { IconPencil, IconPlus, IconSearch, IconTrash, IconUsers } from '../components/icons';
import { showToast } from '../store/toast';

type ClientFilter = 'all' | 'with_projects' | 'with_pending';

export function Clients() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ClientFilter>('all');
  const [editing, setEditing] = useState<Client | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Client | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.clients
      .map((client) => ({
        client,
        projects: clientProjects(data, client.id),
        totals: clientTotals(data, client.id),
      }))
      .filter(({ client }) => {
        if (!q) return true;
        return [client.name, client.company, client.email, client.taxId, client.phone]
          .some((f) => f.toLowerCase().includes(q));
      })
      .filter(({ projects, totals }) => {
        if (filter === 'with_projects') return projects.length > 0;
        if (filter === 'with_pending') return totals.pending > 0.005;
        return true;
      })
      .sort((a, b) => a.client.name.localeCompare(b.client.name));
  }, [data, query, filter]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('clients.title')}</h1>
          <p className="page-subtitle">
            {data.clients.length} {t('common.items')}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <IconPlus size={15} />
            {t('clients.new')}
          </button>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="search-box">
          <IconSearch size={15} />
          <input
            className="input"
            placeholder={t('clients.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="segmented">
          {(
            [
              ['all', t('common.all')],
              ['with_projects', t('clients.filter.withProjects')],
              ['with_pending', t('clients.filter.withPending')],
            ] as [ClientFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              className={filter === value ? 'active' : ''}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {rows.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={20} />}
            title={query || filter !== 'all' ? t('common.noResults') : t('clients.empty')}
            body={query || filter !== 'all' ? undefined : t('clients.emptyBody')}
            action={
              !query && filter === 'all' ? (
                <button className="btn btn-primary" onClick={() => setCreating(true)}>
                  <IconPlus size={15} />
                  {t('clients.new')}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('clients.name')}</th>
                  <th>{t('clients.email')}</th>
                  <th>{t('clients.whatsapp')}</th>
                  <th className="num">{t('clients.projects')}</th>
                  <th className="num">{t('clients.totalReceived')}</th>
                  <th className="num">{t('clients.totalPending')}</th>
                  <th className="actions-cell" aria-label={t('common.actions')} />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ client, projects, totals }) => (
                  <tr
                    key={client.id}
                    className="clickable"
                    onClick={() => navigate(`/clients/${client.id}`)}
                  >
                    <td>
                      <div className="row">
                        <span className="avatar">
                          {client.name
                            .split(' ')
                            .slice(0, 2)
                            .map((w) => w.charAt(0).toUpperCase())
                            .join('')}
                        </span>
                        <div>
                          <div className="cell-main">{client.name}</div>
                          {client.company && <div className="cell-sub">{client.company}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="muted">{client.email || '—'}</td>
                    <td className="muted">{client.whatsapp || client.phone || '—'}</td>
                    <td className="num">{projects.length}</td>
                    <td className="num">{fmt.money(totals.received)}</td>
                    <td className="num">
                      {totals.pending > 0.005 ? (
                        <span style={{ color: 'var(--warning-text)', fontWeight: 600 }}>
                          {fmt.money(totals.pending)}
                        </span>
                      ) : (
                        fmt.money(0)
                      )}
                    </td>
                    <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn btn-ghost btn-icon"
                        aria-label={t('action.edit')}
                        onClick={() => setEditing(client)}
                      >
                        <IconPencil size={15} />
                      </button>
                      <button
                        className="btn btn-danger-ghost btn-icon btn-ghost"
                        aria-label={t('action.delete')}
                        onClick={() => setDeleting(client)}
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

      {creating && <ClientForm onClose={() => setCreating(false)} />}
      {editing && <ClientForm client={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          message={t('confirm.deleteClient')}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            store.deleteClient(deleting.id);
            setDeleting(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
    </div>
  );
}
