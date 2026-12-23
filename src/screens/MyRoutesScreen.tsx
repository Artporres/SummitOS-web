import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import type { ReadinessLevel, RouteStatus, TrekRoute } from '../types';
import { idsWithStatus, routesWithStatus } from '../utils/myRoutes';
import { evaluateReadiness } from '../utils/readiness';

const TABS: { status: RouteStatus; label: string; empty: string }[] = [
  { status: 'saved', label: 'Guardadas', empty: 'Guarda en Atlas las rutas que te gustaría hacer.' },
  { status: 'planned', label: 'Preparando', empty: 'Aquí verás las rutas para las que te estás preparando.' },
  { status: 'completed', label: 'Completadas', empty: 'Aquí quedará el historial de las rutas que termines.' },
];

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const OLDEST_YEAR = 1970;

const LEVEL_COLORS: Record<ReadinessLevel, string> = {
  green: Colors.success, orange: Colors.warning, red: Colors.danger,
};

export default function MyRoutesScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const myRoutes = useUserProfileStore((s) => s.myRoutes);

  const requested = TABS.find((t) => t.status === params.get('tab'));
  const active = requested ?? TABS.find((t) => t.status === 'planned' && idsWithStatus(myRoutes, t.status).length > 0) ?? TABS[0];
  const list = useMemo(() => routesWithStatus(myRoutes, active.status), [myRoutes, active.status]);

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.title}>Mis rutas</h1>
        <div role="group" aria-label="Estado de las rutas" style={styles.tabs}>
          {TABS.map((tab) => {
            const isActive = tab.status === active.status;
            return (
              <button key={tab.status} aria-pressed={isActive}
                onClick={() => setParams({ tab: tab.status }, { replace: true })}
                style={{ ...styles.tab, ...(isActive ? styles.tabActive : {}) }}>
                {tab.label} {idsWithStatus(myRoutes, tab.status).length}
              </button>
            );
          })}
        </div>
      </header>
      <div style={styles.content}>
        {list.length === 0 && (
          <div style={styles.empty}>
            <p style={styles.meta}>{active.empty}</p>
            <button onClick={() => navigate('/atlas')} style={styles.primary}>Explorar rutas en Atlas</button>
          </div>
        )}
        {list.map((route) => <RouteCard key={route.id} route={route} status={active.status} />)}
      </div>
    </div>
  );
}

function RouteCard({ route, status }: { route: TrekRoute; status: RouteStatus }) {
  const navigate = useNavigate();
  const { profile, setRouteStatus } = useUserProfileStore();
  const readiness = useMemo(
    () => (profile && status !== 'completed' ? evaluateReadiness(profile, route) : null),
    [profile, route, status],
  );
  // Opens the completed list, where the date can be added.
  const complete = () => {
    setRouteStatus(route.id, 'completed');
    navigate('/my-routes?tab=completed', { replace: true });
  };
  const isDangerous = route.notice?.level === 'danger';

  return (
    <article style={styles.card}>
      <button onClick={() => navigate(`/route/${route.id}`)} style={styles.cardMain}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={styles.name}>{route.name}</span>
          <span style={styles.meta}>
            {route.country} · {route.durationDays === 1 ? '1 día' : `${route.durationDays} días`} · {route.totalDistance.toLocaleString('es-ES')} km
          </span>
        </span>
        <span className="material-symbols-outlined" aria-hidden style={{ fontSize: 20, color: Colors.text_secondary }}>chevron_right</span>
      </button>
      {status !== 'completed' && isDangerous && (
        <p style={{ ...styles.meta, color: Colors.danger, fontWeight: 600 }}>Aviso importante: consulta la ficha antes de planificarla.</p>
      )}
      {readiness && (
        <p style={styles.meta}>
          Tu preparación: <b style={{ color: LEVEL_COLORS[readiness.level] }}>{readiness.score}/100</b>. {readiness.verdict}.
        </p>
      )}
      {status === 'completed' ? <CompletedOn routeId={route.id} /> : (
        <div style={styles.actions}>
          <button onClick={() => navigate(`/prep/${route.id}`)} style={styles.secondary}>Ver mi preparación</button>
          {status === 'saved'
            ? <button onClick={() => setRouteStatus(route.id, 'planned')} style={styles.secondary}>Empezar a preparar</button>
            : <button onClick={complete} style={styles.secondary}>Ya la he hecho</button>}
        </div>
      )}
    </article>
  );
}

function CompletedOn({ routeId }: { routeId: string }) {
  const date = useUserProfileStore((s) => s.myRoutes[routeId]?.completedOn);
  const setCompletedOn = useUserProfileStore((s) => s.setCompletedOn);
  const [today] = useState(() => new Date());
  const [year = '', month = ''] = date?.split('-') ?? [];
  const thisYear = today.getFullYear();
  const years = Array.from({ length: thisYear - OLDEST_YEAR + 1 }, (_, i) => String(thisYear - i));
  const monthsIn = (y: string) => (Number(y) === thisYear ? today.getMonth() + 1 : 12);
  const save = (y: string, m: string) =>
    setCompletedOn(routeId, !y ? null : m && Number(m) <= monthsIn(y) ? `${y}-${m}` : y);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ ...styles.meta, flex: 1 }}>{date ? 'Hecha en' : '¿Cuándo la hiciste?'}</span>
      {year && (
        <select aria-label="Mes" value={month} onChange={(e) => save(year, e.target.value)} style={styles.select}>
          <option value="">Mes</option>
          {MONTHS.slice(0, monthsIn(year)).map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, '0')}>{name}</option>
          ))}
        </select>
      )}
      <select aria-label="Año" value={year} onChange={(e) => save(e.target.value, month)} style={styles.select}>
        <option value="">Año</option>
        {years.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}

const button: React.CSSProperties = {
  minHeight: 44, borderRadius: 12, padding: '8px 12px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
};

const styles: Record<string, React.CSSProperties> = {
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.canvas, overflow: 'hidden' },
  header: { background: Colors.primary, padding: '20px 16px 16px', paddingTop: 'max(20px, env(safe-area-inset-top, 20px))', flexShrink: 0 },
  title: { fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.on_primary, margin: '0 0 14px' },
  tabs: { display: 'flex', gap: 4, padding: 4, borderRadius: 12, background: 'rgba(255,255,255,0.1)' },
  tab: {
    flex: 1, minHeight: 40, border: 'none', borderRadius: 8, padding: '0 4px', background: 'transparent',
    color: Colors.on_primary, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer',
  },
  tabActive: { background: Colors.surface, color: Colors.text_primary },
  content: { flex: 1, overflowY: 'auto', padding: 16 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '48px 24px', textAlign: 'center' },
  card: {
    display: 'flex', flexDirection: 'column', gap: 10, padding: 16, marginBottom: 12,
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16,
  },
  cardMain: {
    display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: 0, border: 'none', background: 'none',
    textAlign: 'left', cursor: 'pointer',
  },
  name: { display: 'block', fontSize: 16, fontWeight: 700, lineHeight: 1.3, color: Colors.text_primary },
  meta: { fontSize: 13, lineHeight: 1.5, color: Colors.text_secondary },
  actions: { display: 'flex', gap: 8 },
  primary: { ...button, border: 'none', background: Colors.tertiary_container, color: Colors.on_primary, padding: '8px 20px' },
  secondary: { ...button, flex: 1, border: `1px solid ${Colors.border}`, background: Colors.surface, color: Colors.text_primary, fontSize: 13 },
  select: {
    minHeight: 44, borderRadius: 12, border: `1px solid ${Colors.border}`, background: Colors.canvas,
    color: Colors.text_primary, fontSize: 16, padding: '0 8px',
  },
};
