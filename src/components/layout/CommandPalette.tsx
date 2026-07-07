import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useFmt, useT } from '../../store/hooks';
import { installmentStatus } from '../../store/selectors';
import {
  IconFile,
  IconFolder,
  IconReceipt,
  IconSearch,
  IconUsers,
  IconWallet,
  IconClock,
} from '../icons';

interface SearchResult {
  key: string;
  group: string;
  icon: JSX.Element;
  title: string;
  subtitle: string;
  to: string;
}

function matches(query: string, ...fields: (string | undefined | null)[]): boolean {
  const q = query.trim().toLowerCase();
  return fields.some((f) => f?.toLowerCase().includes(q));
}

/** Global search (Ctrl/Cmd+K) across every entity in the system. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo<SearchResult[]>(() => {
    if (!query.trim()) return [];
    const out: SearchResult[] = [];
    const clientName = (id: string | null) => data.clients.find((c) => c.id === id)?.name ?? '';
    const projectName = (id: string | null) => data.projects.find((p) => p.id === id)?.name ?? '';

    for (const c of data.clients) {
      if (matches(query, c.name, c.company, c.email, c.taxId, c.phone, c.whatsapp)) {
        out.push({
          key: `c:${c.id}`,
          group: t('search.clients'),
          icon: <IconUsers size={15} />,
          title: c.name,
          subtitle: c.company || c.email,
          to: `/clients/${c.id}`,
        });
      }
    }
    for (const p of data.projects) {
      if (matches(query, p.name, p.category, p.owner, clientName(p.clientId))) {
        out.push({
          key: `p:${p.id}`,
          group: t('search.projects'),
          icon: <IconFolder size={15} />,
          title: p.name,
          subtitle: clientName(p.clientId) || t(`status.${p.status}`),
          to: `/projects/${p.id}`,
        });
      }
    }
    for (const inst of data.installments) {
      if (matches(query, inst.description, projectName(inst.projectId))) {
        out.push({
          key: `i:${inst.id}`,
          group: t('search.installments'),
          icon: <IconClock size={15} />,
          title: `${inst.description || t('projects.installmentOf')} · ${fmt.money(inst.amount)}`,
          subtitle: `${projectName(inst.projectId)} · ${fmt.date(inst.dueDate)} · ${t(`inst.${installmentStatus(inst)}`)}`,
          to: `/projects/${inst.projectId}`,
        });
      }
    }
    for (const e of data.expenses) {
      if (matches(query, e.description, e.category, e.notes, projectName(e.projectId))) {
        out.push({
          key: `e:${e.id}`,
          group: t('search.expenses'),
          icon: <IconReceipt size={15} />,
          title: `${e.description || e.category} · ${fmt.money(e.amount)}`,
          subtitle: fmt.date(e.date),
          to: '/expenses',
        });
      }
    }
    for (const r of data.revenues) {
      if (matches(query, r.description, r.category, clientName(r.clientId), projectName(r.projectId))) {
        out.push({
          key: `r:${r.id}`,
          group: t('search.revenues'),
          icon: <IconWallet size={15} />,
          title: `${r.description || r.category} · ${fmt.money(r.amount)}`,
          subtitle: fmt.date(r.date),
          to: '/revenues',
        });
      }
    }
    for (const doc of data.documents) {
      if (matches(query, doc.name, projectName(doc.projectId))) {
        out.push({
          key: `d:${doc.id}`,
          group: t('search.documents'),
          icon: <IconFile size={15} />,
          title: doc.name,
          subtitle: projectName(doc.projectId),
          to: `/projects/${doc.projectId}?tab=documents`,
        });
      }
    }
    return out.slice(0, 30);
  }, [query, data, t, fmt]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  const go = (r: SearchResult) => {
    navigate(r.to);
    onClose();
  };

  // Group results while preserving order.
  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    for (const r of results) {
      if (!map.has(r.group)) map.set(r.group, []);
      map.get(r.group)!.push(r);
    }
    return [...map.entries()];
  }, [results]);

  return (
    <div
      className="cmdk-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk" role="dialog" aria-modal="true" aria-label={t('nav.search')}>
        <div className="cmdk-input-row">
          <IconSearch size={17} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(results.length - 1, a + 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              }
              if (e.key === 'Enter' && results[active]) go(results[active]);
            }}
          />
          <span className="kbd">esc</span>
        </div>
        <div className="cmdk-results">
          {query.trim() === '' && <div className="cmdk-empty">{t('search.empty')}</div>}
          {query.trim() !== '' && results.length === 0 && (
            <div className="cmdk-empty">
              {t('search.noResults')} “{query}”
            </div>
          )}
          {grouped.map(([group, items]) => (
            <div key={group}>
              <div className="cmdk-group">{group}</div>
              {items.map((r) => {
                const idx = results.indexOf(r);
                return (
                  <button
                    key={r.key}
                    className={`cmdk-item${idx === active ? ' active' : ''}`}
                    onMouseEnter={() => setActive(idx)}
                    onClick={() => go(r)}
                  >
                    {r.icon}
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.title}
                    </span>
                    <span className="cmdk-sub">{r.subtitle}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
