import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { Colors, Difficulty } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import { RouteNoticeCard } from '../components/RouteNoticeCard';
import { RoutePrep } from '../components/RoutePrep';
import { PrepStatusCard } from '../components/PrepStatusCard';
import type { TrekRoute } from '../types';
import { routesWithStatus } from '../utils/myRoutes';
import { searchRoutes } from '../utils/routeSearch';
import { useReadiness } from '../hooks/useReadiness';

export default function SummitPrepScreen() {
  const { routeId } = useParams<{ routeId?: string }>();
  const navigate = useNavigate();
  const { profile, hasProfile, profileDraft, myRoutes } = useUserProfileStore();

  const [searchQuery, setSearchQuery] = useState('');
  const selectedRoute = routeId ? routes.find((r) => r.id === routeId) ?? null : null;

  // Your own routes first; while searching, one single list with everything.
  const mine = useMemo(() => [...routesWithStatus(myRoutes, 'planned'), ...routesWithStatus(myRoutes, 'saved')], [myRoutes]);
  const showMine = searchQuery.trim() === '' && mine.length > 0;
  const searchResults = useMemo(
    () => searchRoutes(routes, searchQuery).filter((r) => !showMine || !mine.includes(r)).slice(0, 20),
    [searchQuery, showMine, mine],
  );

  const evalResult = useReadiness(profile, selectedRoute);

  if (!selectedRoute) {
    return (
      <div style={styles.page}>
        <div style={styles.hero}>
          <div style={styles.heroLabel}>SUMMIT PREP</div>
          <div style={styles.heroTitle}>¿Estás preparado?</div>
          <div style={styles.heroSub}>Selecciona una ruta para evaluar tu nivel</div>
        </div>
        <div style={styles.searchSection}>
          <input
            type="text"
            placeholder="Busca por nombre, país, cordillera o paisaje"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
          {showMine && (
            <>
              <h2 style={styles.listTitle}>Tus rutas</h2>
              <div style={{ ...styles.routeList, marginBottom: 20 }}>
                {mine.map((route) => (
                  <RouteOption key={route.id} route={route} tag={myRoutes[route.id].status === 'planned' ? 'Preparando' : 'Guardada'} />
                ))}
              </div>
              <h2 style={styles.listTitle}>Otras rutas</h2>
            </>
          )}
          {searchResults.length === 0 && (
            <p style={styles.note}>No hay rutas que coincidan. Prueba con menos palabras.</p>
          )}
          <div style={styles.routeList}>
            {searchResults.map((route) => <RouteOption key={route.id} route={route} />)}
          </div>
        </div>
      </div>
    );
  }

  if (!hasProfile || !profile) {
    return (
      <div style={styles.page}>
        <div style={styles.hero}>
          <div style={styles.heroLabel}>SUMMIT PREP</div>
          <div style={styles.heroTitle}>{selectedRoute.name}</div>
        </div>
        <div style={styles.emptySection}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: Colors.text_secondary }}>landscape</span>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>
            {profileDraft ? 'Actualiza tu perfil' : 'Sin perfil de montaña'}
          </div>
          <div style={{ color: Colors.text_secondary, textAlign: 'center', lineHeight: 1.5 }}>
            {profileDraft
              ? 'El cuestionario ha cambiado. Complétalo para ver tu preparación para esta ruta.'
              : 'Responde 10 preguntas para ver tu preparación para esta ruta.'}
          </div>
          <button onClick={() => navigate('/profile/edit')} style={styles.ctaBtn}>
            {profileDraft ? 'Actualizar perfil' : 'Crear perfil'}
          </button>
          <button onClick={() => navigate('/prep')} style={styles.backLink}>
            Elegir otra ruta
          </button>
        </div>
      </div>
    );
  }

  if (!evalResult) return null;

  return (
    <div style={styles.page}>
      <div style={styles.hero}>
        <div style={styles.heroLabel}>SUMMIT PREP</div>
        <div style={styles.heroTitle}>{selectedRoute.name}</div>
        <div style={styles.heroSub}>
          {selectedRoute.maxAltitude.toLocaleString()} m · {Difficulty.label(selectedRoute.physicalDifficulty)}
        </div>
      </div>

      <div style={styles.content}>
        <button onClick={() => navigate('/prep')} style={styles.backLink}>
          Elegir otra ruta
        </button>

        {selectedRoute.notice && <RouteNoticeCard notice={selectedRoute.notice} />}

        <RoutePrep key={selectedRoute.id} profile={profile} route={selectedRoute} readiness={evalResult} />
        <PrepStatusCard routeId={selectedRoute.id} />
        <div style={{ height: 32 }} />
      </div>
    </div>
  );
}

function RouteOption({ route, tag }: { route: TrekRoute; tag?: string }) {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate(`/prep/${route.id}`)} style={styles.routeCard}>
      <div style={{ flex: 1 }}>
        <div style={styles.routeName}>{route.name}</div>
        <div style={styles.routeMeta}>{route.country} · {route.region}</div>
        <div style={styles.routeStats}>
          {tag && <b style={{ color: Colors.text_primary }}>{tag}</b>}
          <span>{route.totalDistance.toLocaleString('es-ES')} km</span>
          <span>+{route.elevationGain.toLocaleString('es-ES')} m</span>
          <span style={{ color: Difficulty.color(route.physicalDifficulty) }}>
            {Difficulty.label(route.physicalDifficulty)}
          </span>
        </div>
      </div>
      <span className="material-symbols-outlined" aria-hidden style={{ color: Colors.text_secondary, fontSize: 18 }}>chevron_right</span>
    </button>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.canvas, overflow: 'hidden' },
  hero: {
    background: `linear-gradient(180deg, #061b0e 0%, #041208 50%, #061b0e 100%)`,
    padding: '24px 20px 20px',
    paddingTop: 'max(24px, env(safe-area-inset-top, 24px))',
    flexShrink: 0,
  },
  heroLabel: {
    fontSize: 11, fontWeight: 700, color: Colors.tertiary_container,
    letterSpacing: '0.12em', marginBottom: 6, textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 800,
    color: Colors.on_primary, letterSpacing: '-0.5px', marginBottom: 4,
  },
  heroSub: { fontSize: 13, color: Colors.on_primary, opacity: 0.75 },
  content: { flex: 1, overflowY: 'auto', padding: '0 16px' },
  searchSection: { flex: 1, overflowY: 'auto', padding: '12px 16px' },
  searchInput: {
    width: '100%', padding: '14px 16px', borderRadius: 12, border: `1px solid ${Colors.border}`,
    background: Colors.surface, fontSize: 14,
    color: Colors.text_primary, outline: 'none', marginBottom: 12,
  },
  listTitle: { fontSize: 16, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.text_primary, margin: '4px 0 10px' },
  routeList: { display: 'flex', flexDirection: 'column', gap: 6 },
  routeCard: {
    display: 'flex', alignItems: 'center', gap: 12, padding: 14,
    background: Colors.surface, borderRadius: 16, border: `1px solid ${Colors.border}`,
    cursor: 'pointer', textAlign: 'left', width: '100%',
  },
  routeName: { fontSize: 14, fontWeight: 700, color: Colors.text_primary, marginBottom: 2 },
  routeMeta: { fontSize: 12, color: Colors.text_secondary, marginBottom: 4 },
  routeStats: { display: 'flex', gap: 8, fontSize: 12, color: Colors.secondary },
  emptySection: {
    flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', gap: 14, padding: 32,
  },
  ctaBtn: {
    marginTop: 8, background: Colors.tertiary_container, color: Colors.on_primary,
    border: 'none', borderRadius: 12, padding: '14px 32px',
    fontSize: 14, fontWeight: 700, cursor: 'pointer',
  },
  backLink: {
    background: 'none', border: 'none', color: Colors.secondary,
    fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '12px 0',
    textDecoration: 'underline', textDecorationColor: Colors.outline,
  },
  note: { fontSize: 12, lineHeight: 1.5, color: Colors.text_secondary, margin: '4px 4px 12px' },
};
