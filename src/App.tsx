import { useEffect, useMemo, useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { store, useApp } from './store/store';
import { useFmt, useT } from './store/hooks';
import { buildNotifications } from './store/selectors';
import { Sidebar } from './components/layout/Sidebar';
import { CommandPalette } from './components/layout/CommandPalette';
import { NotificationsPanel } from './components/layout/NotificationsPanel';
import { ToastHost } from './components/ui';
import { IconBell, IconMenu, IconSearch } from './components/icons';
import { Dashboard } from './pages/Dashboard';
import { Clients } from './pages/Clients';
import { ClientDetail } from './pages/ClientDetail';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { Expenses } from './pages/Expenses';
import { Revenues } from './pages/Revenues';
import { Taxes } from './pages/Taxes';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import type { TranslationKey } from './i18n';

/** Applies the configured theme (light/dark/system) to <html data-theme>. */
function useTheme() {
  const { settings } = useApp();
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = settings.theme === 'system' ? (media.matches ? 'dark' : 'light') : settings.theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme]);
}

function Shell() {
  const t = useT();
  const fmt = useFmt();
  const data = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useTheme();

  // Global Ctrl/Cmd+K shortcut for search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const notifications = useMemo(
    () =>
      buildNotifications(
        data,
        (key, params) => t(key as TranslationKey, params),
        fmt.money,
        fmt.date,
      ),
    [data, t, fmt],
  );

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenNotifications={() => setNotifOpen(true)}
        notificationCount={notifications.length}
      />
      <div className="main">
        <div className="mobile-topbar">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setSidebarOpen(true)}
            aria-label="menu"
          >
            <IconMenu size={19} />
          </button>
          <strong style={{ flex: 1 }}>{data.settings.studioName || t('app.name')}</strong>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setSearchOpen(true)}
            aria-label={t('nav.search')}
          >
            <IconSearch size={18} />
          </button>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setNotifOpen(true)}
            aria-label={t('nav.notifications')}
            style={{ position: 'relative' }}
          >
            <IconBell size={18} />
            {notifications.length > 0 && (
              <span
                className="nav-badge"
                style={{ position: 'absolute', top: -2, right: -2 }}
              >
                {notifications.length}
              </span>
            )}
          </button>
        </div>

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/clients/:id" element={<ClientDetail />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/revenues" element={<Revenues />} />
          <Route path="/taxes" element={<Taxes />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </div>

      {searchOpen && <CommandPalette onClose={() => setSearchOpen(false)} />}
      {notifOpen && (
        <NotificationsPanel notifications={notifications} onClose={() => setNotifOpen(false)} />
      )}
      <ToastHost />
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(store.ready);

  useEffect(() => {
    if (!store.ready) {
      void store.init().then(() => setReady(true));
    }
  }, []);

  if (!ready) return <div className="app-loading">…</div>;

  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
