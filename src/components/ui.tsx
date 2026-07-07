import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { InstallmentStatus, ProjectStatus } from '../types';
import { useT } from '../store/hooks';
import { useToasts, dismissToast } from '../store/toast';
import { IconX } from './icons';

// ---- Modal -----------------------------------------------------------

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

export function Modal({ title, onClose, children, footer, wide }: ModalProps) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // Focus the first focusable control so keyboard users land inside.
    const first = ref.current?.querySelector<HTMLElement>('input, select, textarea, button');
    first?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal${wide ? ' modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={ref}
      >
        <div className="modal-header">
          <h2 className="modal-title" id={titleId}>
            {title}
          </h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="close">
            <IconX size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

export function ConfirmDialog({ message, onConfirm, onCancel, danger = true }: ConfirmDialogProps) {
  const t = useT();
  return (
    <Modal
      title={t('confirm.deleteTitle')}
      onClose={onCancel}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onCancel}>
            {t('action.cancel')}
          </button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
            {t('action.confirm')}
          </button>
        </>
      }
    >
      <p className="muted">{message}</p>
    </Modal>
  );
}

// ---- Empty state -------------------------------------------------------

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  );
}

// ---- Badges --------------------------------------------------------------

const projectStatusStyle: Record<ProjectStatus, string> = {
  briefing: 'badge-violet',
  in_progress: 'badge-info',
  approval: 'badge-warning',
  done: 'badge-success',
  cancelled: 'badge-neutral',
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const t = useT();
  return (
    <span className={`badge ${projectStatusStyle[status]}`}>
      <span className="badge-dot" />
      {t(`status.${status}`)}
    </span>
  );
}

const installmentStatusStyle: Record<InstallmentStatus, string> = {
  paid: 'badge-success',
  partial: 'badge-info',
  pending: 'badge-neutral',
  overdue: 'badge-danger',
};

export function InstallmentStatusBadge({ status }: { status: InstallmentStatus }) {
  const t = useT();
  return (
    <span className={`badge ${installmentStatusStyle[status]}`}>
      <span className="badge-dot" />
      {t(`inst.${status}`)}
    </span>
  );
}

// ---- Progress bar -----------------------------------------------------------

interface ProgressBarProps {
  /** 0..100; values above 100 are clamped visually. */
  percent: number;
  tone?: 'accent' | 'good' | 'warn';
}

export function ProgressBar({ percent, tone = 'accent' }: ProgressBarProps) {
  const width = Math.max(0, Math.min(100, percent));
  const toneClass = tone === 'accent' ? '' : ` ${tone === 'good' ? 'good' : 'warn'}`;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`progress-fill${toneClass}`} style={{ width: `${width}%` }} />
    </div>
  );
}

// ---- Stat card ------------------------------------------------------------------

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: 'default' | 'positive' | 'negative';
  children?: ReactNode;
}

export function StatCard({ label, value, hint, icon, tone = 'default', children }: StatCardProps) {
  const valueClass =
    tone === 'positive' ? 'stat-value positive' : tone === 'negative' ? 'stat-value negative' : 'stat-value';
  return (
    <div className="stat-card">
      <span className="stat-label">
        {icon}
        {label}
      </span>
      <span className={valueClass}>{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
      {children}
    </div>
  );
}

// ---- Toast host --------------------------------------------------------------------

export function ToastHost() {
  const toasts = useToasts();
  if (toasts.length === 0) return null;
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.kind}`} onClick={() => dismissToast(toast.id)}>
          <span className="toast-dot" />
          {toast.message}
        </div>
      ))}
    </div>
  );
}
