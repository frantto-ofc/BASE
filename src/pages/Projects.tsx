import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { store, useApp } from '../store/store';
import { useFmt, useT } from '../store/hooks';
import { projectFinance } from '../store/selectors';
import type { Project, ProjectStatus } from '../types';
import { PROJECT_STATUSES } from '../types';
import { ConfirmDialog, EmptyState, ProgressBar, ProjectStatusBadge } from '../components/ui';
import { ProjectForm } from '../components/forms/ProjectForm';
import { IconFolder, IconPencil, IconPlus, IconSearch, IconTrash } from '../components/icons';
import { showToast } from '../store/toast';

export function Projects() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.projects
      .filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter))
      .filter((p) => {
        if (!q) return true;
        const clientName = data.clients.find((c) => c.id === p.clientId)?.name ?? '';
        return [p.name, p.category, p.owner, clientName].some((f) => f.toLowerCase().includes(q));
      })
      .map((project) => ({ project, finance: projectFinance(data, project.id) }))
      .sort((a, b) => b.project.createdAt.localeCompare(a.project.createdAt));
  }, [data, query, statusFilter]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('projects.title')}</h1>
          <p className="page-subtitle">
            {data.projects.length} {t('common.items')}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <IconPlus size={15} />
            {t('projects.new')}
          </button>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="search-box">
          <IconSearch size={15} />
          <input
            className="input"
            placeholder={t('projects.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="select"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'all')}
        >
          <option value="all">
            {t('projects.status')}: {t('common.all')}
          </option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        {rows.length === 0 ? (
          <EmptyState
            icon={<IconFolder size={20} />}
            title={query || statusFilter !== 'all' ? t('common.noResults') : t('projects.empty')}
            body={query || statusFilter !== 'all' ? undefined : t('projects.emptyBody')}
            action={
              !query && statusFilter === 'all' ? (
                <button className="btn btn-primary" onClick={() => setCreating(true)}>
                  <IconPlus size={15} />
                  {t('projects.new')}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('projects.name')}</th>
                  <th>{t('projects.status')}</th>
                  <th>{t('projects.progress')}</th>
                  <th>{t('projects.dueDate')}</th>
                  <th className="num">{t('projects.totalValue')}</th>
                  <th className="num">{t('projects.received')}</th>
                  <th className="num">{t('projects.profit')}</th>
                  <th className="actions-cell" aria-label={t('common.actions')} />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ project, finance }) => {
                  const client = data.clients.find((c) => c.id === project.clientId);
                  return (
                    <tr
                      key={project.id}
                      className="clickable"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <td>
                        <div className="cell-main">{project.name}</div>
                        <div className="cell-sub">
                          {client?.name ?? t('common.notLinked')}
                          {project.category && ` · ${project.category}`}
                        </div>
                      </td>
                      <td>
                        <ProjectStatusBadge status={project.status} />
                      </td>
                      <td style={{ minWidth: 130 }}>
                        <div className="row" style={{ gap: 8 }}>
                          <div style={{ flex: 1 }}>
                            <ProgressBar percent={project.progress} />
                          </div>
                          <span className="text-sm subtle mono-num">{project.progress}%</span>
                        </div>
                      </td>
                      <td className="muted">{fmt.date(project.dueDate)}</td>
                      <td className="num">{fmt.money(finance.total)}</td>
                      <td className="num">{fmt.money(finance.received)}</td>
                      <td className="num">
                        <span style={{ color: finance.profit >= 0 ? 'var(--good-text)' : 'var(--critical-text)', fontWeight: 600 }}>
                          {fmt.money(finance.profit)}
                        </span>
                      </td>
                      <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="btn btn-ghost btn-icon"
                          aria-label={t('action.edit')}
                          onClick={() => setEditing(project)}
                        >
                          <IconPencil size={15} />
                        </button>
                        <button
                          className="btn btn-danger-ghost btn-icon btn-ghost"
                          aria-label={t('action.delete')}
                          onClick={() => setDeleting(project)}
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

      {creating && (
        <ProjectForm onClose={() => setCreating(false)} onSaved={(p) => navigate(`/projects/${p.id}`)} />
      )}
      {editing && <ProjectForm project={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          message={t('confirm.deleteProject')}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            store.deleteProject(deleting.id);
            setDeleting(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
    </div>
  );
}
