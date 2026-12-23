import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackButton } from '../components/BackButton';
import { Icon } from '../components/Icon';
import { RouteOverview } from '../components/RouteOverview';
import { RoutePrep } from '../components/RoutePrep';
import { RouteStages } from '../components/RouteStages';
import { StatusSheet } from '../components/StatusSheet';
import { routes } from '../data/routes';
import { useSheet } from '../hooks/useSheet';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import { formatCountries } from '../utils/format';
import { STATUS_OPTIONS } from '../utils/myRoutes';
import NotFound from './NotFound';

export type RouteSection = 'route' | 'stages' | 'prep';

const SECTIONS: { id: RouteSection; label: string; path: string }[] = [
  { id: 'route', label: 'Ruta', path: '' },
  { id: 'stages', label: 'Etapas', path: '/stages' },
  { id: 'prep', label: 'Preparación', path: '/prep' },
];

// Covers the hairline that browsers leave between two dark blocks at fractional sizes.
const SEAM = `0 1px 0 ${Colors.primary}`;
const TOP_BAR_HEIGHT = 'calc(52px + env(safe-area-inset-top, 0px))';

/** Everything about one route lives here. Sections replace each other in the history, so "back" leaves the route. */
export default function RouteScreen({ section }: { section: RouteSection }) {
  const { routeId = '' } = useParams();
  const route = routes.find((r) => r.id === routeId);
  const status = useUserProfileStore((s) => s.myRoutes[routeId]?.status);
  const setRouteStatus = useUserProfileStore((s) => s.setRouteStatus);
  const { openSheet, open, close } = useSheet();
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [routeId, section]);

  if (!route) return <NotFound />;
  const statusLabel = STATUS_OPTIONS.find((o) => o.value === status)?.label;

  return (
    <div ref={scrollRef} style={ui.screen}>
      <div style={styles.topBar}>
        <BackButton fallback="/atlas" />
        {statusLabel ? (
          <button onClick={() => open('status')} aria-label={`Estado: ${statusLabel}. Cambiar`} style={styles.status}>
            {statusLabel} <Icon name="expand_more" size={20} />
          </button>
        ) : (
          <button onClick={() => setRouteStatus(route.id, 'saved')} style={styles.status}>
            <Icon name="bookmark" /> Guardar
          </button>
        )}
      </div>
      <header style={styles.header}>
        <h1 style={ui.h1}>{route.name}</h1>
        <p style={{ ...ui.meta, marginTop: 6, color: Colors.on_primary_muted }}>{formatCountries(route)}</p>
      </header>
      <nav aria-label="Secciones de la ruta" style={styles.sections}>
        {SECTIONS.map(({ id, label, path }) => {
          const isActive = id === section;
          return (
            <Link key={id} to={`/route/${route.id}${path}`} replace aria-current={isActive ? 'page' : undefined}
              style={{ ...styles.section, ...(isActive ? styles.sectionActive : {}) }}>
              {label}
            </Link>
          );
        })}
      </nav>

      {section === 'route' && <RouteOverview route={route} />}
      {section === 'stages' && <RouteStages route={route} />}
      {section === 'prep' && <RoutePrep key={route.id} route={route} />}

      {openSheet === 'status' && <StatusSheet routeId={route.id} routeName={route.name} onClose={close} />}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  topBar: {
    position: 'sticky', top: 0, zIndex: 2, flexShrink: 0, height: TOP_BAR_HEIGHT, padding: '0 8px', paddingTop: 'env(safe-area-inset-top, 0px)',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: Colors.primary, color: Colors.on_primary, boxShadow: SEAM,
  },
  status: {
    minHeight: 44, padding: '0 10px', border: 'none', background: 'none', color: 'inherit', cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 600,
  },
  header: { flexShrink: 0, position: 'relative', boxShadow: SEAM, padding: '6px 20px 12px', background: Colors.primary, color: Colors.on_primary },
  sections: {
    position: 'sticky', top: TOP_BAR_HEIGHT, zIndex: 2, flexShrink: 0, padding: '0 8px', background: Colors.primary, boxShadow: SEAM,
    display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  },
  section: {
    minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '3px solid transparent',
    color: Colors.on_primary_muted, fontSize: 15, fontWeight: 500, textDecoration: 'none',
  },
  sectionActive: { color: Colors.on_primary, fontWeight: 700, borderBottom: `3px solid ${Colors.tertiary_container}` },
};
