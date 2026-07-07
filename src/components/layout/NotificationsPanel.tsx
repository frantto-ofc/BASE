import { useNavigate } from 'react-router-dom';
import { store } from '../../store/store';
import { useT } from '../../store/hooks';
import type { AppNotification } from '../../store/selectors';
import { EmptyState } from '../ui';
import { IconAlert, IconBell, IconCheck, IconClock, IconSparkle, IconX } from '../icons';

const kindIcon: Record<AppNotification['severity'], JSX.Element> = {
  warning: <IconClock size={15} />,
  critical: <IconAlert size={15} />,
  success: <IconSparkle size={15} />,
  info: <IconCheck size={15} />,
};

interface NotificationsPanelProps {
  notifications: AppNotification[];
  onClose: () => void;
}

export function NotificationsPanel({ notifications, onClose }: NotificationsPanelProps) {
  const t = useT();
  const navigate = useNavigate();

  return (
    <div className="notif-panel" role="dialog" aria-label={t('notif.title')}>
      <div className="card-header" style={{ borderRadius: 'inherit' }}>
        <h2 className="card-title">{t('notif.title')}</h2>
        <div className="row" style={{ gap: 4 }}>
          {notifications.length > 0 && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => store.dismissNotifications(notifications.map((n) => n.key))}
            >
              {t('notif.markAllRead')}
            </button>
          )}
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label={t('action.close')}>
            <IconX size={17} />
          </button>
        </div>
      </div>
      <div className="notif-list">
        {notifications.length === 0 && (
          <EmptyState icon={<IconBell size={20} />} title={t('notif.empty')} />
        )}
        {notifications.map((n) => (
          <div
            key={n.key}
            className="notif-item"
            onClick={() => {
              navigate(n.to);
              onClose();
            }}
          >
            <span className={`notif-icon ${n.severity}`}>{kindIcon[n.severity]}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h4>{n.title}</h4>
              <p>{n.body}</p>
            </div>
            <button
              className="btn btn-ghost btn-icon"
              aria-label={t('notif.dismiss')}
              onClick={(e) => {
                e.stopPropagation();
                store.dismissNotification(n.key);
              }}
            >
              <IconX size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
