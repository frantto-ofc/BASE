import { useMemo, useState } from 'react';
import { store, useApp } from '../store/store';
import { fileStore } from '../storage';
import { useFmt, useT } from '../store/hooks';
import { isSameMonth } from '../utils/dates';
import { downloadBlob } from '../utils/export';
import type { Expense, ExpenseKind } from '../types';
import { ConfirmDialog, EmptyState, StatCard } from '../components/ui';
import { ExpenseForm } from '../components/forms/ExpenseForm';
import {
  IconPaperclip,
  IconPencil,
  IconPlus,
  IconReceipt,
  IconSearch,
  IconTrash,
} from '../components/icons';
import { showToast } from '../store/toast';
import type { TranslationKey } from '../i18n';

type KindTab = 'all' | ExpenseKind;

export function Expenses() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const [tab, setTab] = useState<KindTab>('all');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);

  const now = new Date();
  const monthExpenses = data.expenses.filter((e) => isSameMonth(e.date, now));
  const totalFixed = monthExpenses.filter((e) => e.kind === 'fixed').reduce((s, e) => s + e.amount, 0);
  const totalVariable = monthExpenses.filter((e) => e.kind === 'variable').reduce((s, e) => s + e.amount, 0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.expenses
      .filter((e) => (tab === 'all' ? true : e.kind === tab))
      .filter((e) => {
        if (!q) return true;
        const projectName = data.projects.find((p) => p.id === e.projectId)?.name ?? '';
        const category = t(`expcat.${e.category}` as TranslationKey);
        return [e.description, category, e.notes, projectName].some((f) => f.toLowerCase().includes(q));
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, tab, query, t]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('expenses.title')}</h1>
          <p className="page-subtitle">
            {data.expenses.length} {t('common.items')}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <IconPlus size={15} />
            {t('expenses.new')}
          </button>
        </div>
      </div>

      <div className="grid grid-stats" style={{ marginBottom: 16 }}>
        <StatCard label={`${t('expenses.totalFixed')} · ${t('common.month')}`} value={fmt.money(totalFixed)} icon={<IconReceipt size={15} />} />
        <StatCard label={`${t('expenses.totalVariable')} · ${t('common.month')}`} value={fmt.money(totalVariable)} icon={<IconReceipt size={15} />} />
        <StatCard label={t('expenses.monthTotal')} value={fmt.money(totalFixed + totalVariable)} tone="negative" icon={<IconReceipt size={15} />} />
      </div>

      <div className="row" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="search-box">
          <IconSearch size={15} />
          <input
            className="input"
            placeholder={t('expenses.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="segmented">
          {(
            [
              ['all', t('common.all')],
              ['fixed', t('expenses.fixed')],
              ['variable', t('expenses.variable')],
            ] as [KindTab, string][]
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
            icon={<IconReceipt size={20} />}
            title={query || tab !== 'all' ? t('common.noResults') : t('expenses.empty')}
            body={query || tab !== 'all' ? undefined : t('expenses.emptyBody')}
            action={
              !query && tab === 'all' ? (
                <button className="btn btn-primary" onClick={() => setCreating(true)}>
                  <IconPlus size={15} />
                  {t('expenses.new')}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('expenses.date')}</th>
                  <th>{t('expenses.kind')}</th>
                  <th>{t('expenses.category')}</th>
                  <th>{t('expenses.description')}</th>
                  <th>{t('pay.method')}</th>
                  <th>{t('expenses.project')}</th>
                  <th className="num">{t('expenses.amount')}</th>
                  <th className="actions-cell" aria-label={t('common.actions')} />
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const project = data.projects.find((p) => p.id === e.projectId);
                  return (
                    <tr key={e.id}>
                      <td>{fmt.date(e.date)}</td>
                      <td>
                        <span className={`badge ${e.kind === 'fixed' ? 'badge-violet' : 'badge-info'}`}>
                          {t(`expenses.kind.${e.kind}`)}
                        </span>
                      </td>
                      <td>{t(`expcat.${e.category}` as TranslationKey)}</td>
                      <td className="muted">
                        <div className="row" style={{ gap: 6 }}>
                          {e.description || '—'}
                          {e.receiptFileId && (
                            <button
                              className="btn btn-ghost btn-icon"
                              title={e.receiptName}
                              aria-label={t('expenses.receipt')}
                              onClick={() =>
                                void fileStore
                                  .get(e.receiptFileId!)
                                  .then((b) => b && downloadBlob(e.receiptName || 'comprovante', b))
                              }
                            >
                              <IconPaperclip size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="muted">{t(`pay.${e.paymentMethod}` as TranslationKey)}</td>
                      <td className="muted">{project?.name ?? '—'}</td>
                      <td className="num">{fmt.money(e.amount)}</td>
                      <td className="actions-cell">
                        <button className="btn btn-ghost btn-icon" aria-label={t('action.edit')} onClick={() => setEditing(e)}>
                          <IconPencil size={15} />
                        </button>
                        <button
                          className="btn btn-danger-ghost btn-icon btn-ghost"
                          aria-label={t('action.delete')}
                          onClick={() => setDeleting(e)}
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

      {creating && <ExpenseForm defaultKind={tab === 'fixed' ? 'fixed' : 'variable'} onClose={() => setCreating(false)} />}
      {editing && <ExpenseForm expense={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          message={t('confirm.deleteExpense')}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            store.deleteExpense(deleting.id);
            setDeleting(null);
            showToast(t('toast.deleted'));
          }}
        />
      )}
    </div>
  );
}
