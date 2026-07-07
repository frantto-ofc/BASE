import { NavLink } from 'react-router-dom';
import { useApp } from '../../store/store';
import { useT } from '../../store/hooks';
import {
  IconBell,
  IconChart,
  IconDashboard,
  IconFolder,
  IconPercent,
  IconReceipt,
  IconSearch,
  IconSettings,
  IconUsers,
  IconWallet,
} from '../icons';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  notificationCount: number;
}

export function Sidebar({
  open,
  onClose,
  onOpenSearch,
  onOpenNotifications,
  notificationCount,
}: SidebarProps) {
  const t = useT();
  const { settings } = useApp();

  const nav = [
    { to: '/', label: t('nav.dashboard'), icon: <IconDashboard size={17} />, end: true },
    { to: '/clients', label: t('nav.clients'), icon: <IconUsers size={17} /> },
    { to: '/projects', label: t('nav.projects'), icon: <IconFolder size={17} /> },
    { to: '/expenses', label: t('nav.expenses'), icon: <IconReceipt size={17} /> },
    { to: '/revenues', label: t('nav.revenues'), icon: <IconWallet size={17} /> },
    { to: '/taxes', label: t('nav.taxes'), icon: <IconPercent size={17} /> },
    { to: '/reports', label: t('nav.reports'), icon: <IconChart size={17} /> },
  ];

  return (
    <>
      {open && <div className="sidebar-scrim" onClick={onClose} />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="sidebar-brand">
          {settings.logo ? (
            <img src={settings.logo} alt="" />
          ) : (
            <span className="brand-mark">{(settings.studioName || 'S').charAt(0).toUpperCase()}</span>
          )}
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {settings.studioName || t('app.name')}
          </span>
        </div>

        <button className="nav-item" onClick={onOpenSearch}>
          <IconSearch size={17} />
          {t('nav.search')}
          <span className="nav-kbd">{t('nav.searchHint')}</span>
        </button>
        <button className="nav-item" onClick={onOpenNotifications}>
          <IconBell size={17} />
          {t('nav.notifications')}
          {notificationCount > 0 && <span className="nav-badge">{notificationCount}</span>}
        </button>

        <div className="sidebar-section">{t('app.name')}</div>
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            onClick={onClose}
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}

        <div className="sidebar-section">{t('nav.settings')}</div>
        <NavLink
          to="/settings"
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          onClick={onClose}
        >
          <IconSettings size={17} />
          {t('nav.settings')}
        </NavLink>

        <div className="sidebar-footer">{t('app.name')} · v1.0</div>
      </aside>
    </>
  );
}
