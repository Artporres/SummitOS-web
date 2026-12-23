import { Link, useLocation } from 'react-router-dom';
import { Colors } from '../theme/colors';
import { Icon } from './Icon';

const TABS = [
  { path: '/atlas', label: 'Atlas', icon: 'map' },
  { path: '/my-routes', label: 'Mis rutas', icon: 'landscape' },
  { path: '/profile', label: 'Perfil', icon: 'person' },
] as const;

/** Only on the three main screens. Inner screens have a back button instead. */
export function TabBar() {
  const { pathname } = useLocation();
  if (!TABS.some((tab) => tab.path === pathname)) return null;

  return (
    <nav aria-label="Principal" style={{
      flexShrink: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', padding: '6px 8px',
      paddingBottom: 'max(6px, env(safe-area-inset-bottom, 6px))', background: Colors.primary,
    }}>
      {TABS.map((tab) => {
        const isActive = tab.path === pathname;
        return (
          <Link key={tab.path} to={tab.path} aria-current={isActive ? 'page' : undefined} style={{
            minHeight: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
            fontSize: 12, fontWeight: 600, textDecoration: 'none', color: isActive ? Colors.tertiary_container : Colors.on_primary_muted,
          }}>
            <Icon name={tab.icon} filled={isActive} />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
