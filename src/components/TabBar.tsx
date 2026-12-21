import { useLocation, useNavigate } from 'react-router-dom';
import { Colors } from '../theme/colors';

const TABS = [
  { path: '/atlas', label: 'ATLAS', icon: '🧭' },
  { path: '/prep', label: 'PREP', icon: '📈' },
  { path: '/profile', label: 'PROFILE', icon: '👤' },
] as const;

export function TabBar() {
  const location = useLocation();
  const navigate = useNavigate();

  const isRouteDetail = location.pathname.startsWith('/route/');

  if (isRouteDetail) return null;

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
            <span style={styles.icon}>{tab.icon}</span>
            <span style={{
              ...styles.label,
              color: active ? Colors.on_primary : 'rgba(255,255,255,0.45)',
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
    backgroundColor: Colors.primary,
    padding: '4px 0',
    paddingBottom: 'env(safe-area-inset-bottom, 4px)',
    borderTop: 'none',
    flexShrink: 0,
  },
  tab: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 1,
    padding: '5px 0',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
  },
  tabActive: {
    background: 'rgba(255,255,255,0.12)',
    borderRadius: 6,
    margin: '0 4px',
  },
  icon: {
    fontSize: 16,
  },
  label: {
    fontSize: 9,
    fontFamily: 'var(--font-body)',
    fontWeight: 700,
    letterSpacing: '1.2px',
  },
};
