import { useLocation, useNavigate } from 'react-router-dom';

const TABS = [
  { path: '/atlas', label: 'ATLAS', icon: 'explore' },
  { path: '/my-routes', label: 'MIS RUTAS', icon: 'bookmark' },
  { path: '/prep', label: 'PREPARACIÓN', icon: 'architecture' },
  { path: '/profile', label: 'PERFIL', icon: 'person_pin' },
] as const;

export function TabBar() {
  const location = useLocation();
  const navigate = useNavigate();

  if (location.pathname.startsWith('/route/')) return null;

  return (
    <nav style={styles.bar}>
      {TABS.map((tab) => {
        const active = location.pathname.startsWith(tab.path);
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            style={{
              ...styles.tab,
              ...(active ? styles.tabActive : {}),
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 20, color: active ? '#E1753D' : 'rgba(168,162,158,0.6)' }}
            >
              {tab.icon}
            </span>
            <span style={{
              ...styles.label,
              color: active ? '#E1753D' : 'rgba(168,162,158,0.6)',
            }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'rgba(6,27,14,0.92)',
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    padding: '6px 8px',
    paddingBottom: 'env(safe-area-inset-bottom, 6px)',
    flexShrink: 0,
  },
  tab: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: '6px 10px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    borderRadius: 12,
    transition: 'all 150ms ease-in-out',
  },
  tabActive: {
    background: 'rgba(255,255,255,0.05)',
  },
  label: {
    fontSize: 10,
    fontFamily: 'var(--font-body)',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.03em',
    marginTop: 1,
  },
};
