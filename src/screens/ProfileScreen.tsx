import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { Colors } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import { evaluateReadiness } from '../utils/readiness';
import type { TrekRoute } from '../types';

function getLevelBadge(completedCount: number): { label: string; color: string } {
  if (completedCount >= 20) return { label: 'PRO ELITE', color: Colors.tertiary_container };
  if (completedCount >= 10) return { label: 'AVANZADO', color: Colors.success };
  if (completedCount >= 3) return { label: 'INTERMEDIO', color: Colors.primary };
  if (completedCount >= 1) return { label: 'INICIADO', color: Colors.secondary };
  return { label: 'NOVATO', color: Colors.text_secondary };
}

export default function ProfileScreen() {
  const navigate = useNavigate();
  const { profile, hasProfile, profileDraft, clearProfile, favoriteRouteIds, completedRouteIds } = useUserProfileStore();

  const completedRoutes = useMemo(
    () => completedRouteIds.map((id) => routes.find((r) => r.id === id)).filter(Boolean) as TrekRoute[],
    [completedRouteIds],
  );
  const favoriteRoutes = useMemo(
    () => favoriteRouteIds.map((id) => routes.find((r) => r.id === id)).filter(Boolean) as TrekRoute[],
    [favoriteRouteIds],
  );

  const totalAlt = useMemo(
    () => completedRoutes.reduce((sum, r) => sum + r.maxAltitude, 0),
    [completedRoutes],
  );

  const badge = getLevelBadge(completedRoutes.length);
  const reach = useMemo(() => {
    if (!profile) return null;
    const results = routes.filter((r) => r.notice?.level !== 'danger').map((r) => evaluateReadiness(profile, r));
    return {
      ready: results.filter((r) => r.level === 'green').length,
      physical: results.filter((r) => r.physical.level === 'green').length,
      technical: results.filter((r) => r.technical.level === 'green').length,
    };
  }, [profile]);

  const handleClear = () => {
    if (confirm('Seguro que quieres eliminar tu perfil?')) clearProfile();
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <div style={styles.avatarWrap}>
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: Colors.text_secondary }}>person</span>
          </div>
          <button onClick={() => navigate('/profile/edit')} style={styles.settingsBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: Colors.on_primary }}>settings</span>
          </button>
        </div>
        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={styles.headerName}>Perfil de montaña</h1>
            <span style={{ ...styles.badge, background: badge.color }}>{badge.label}</span>
          </div>
        </div>

        {/* Stats row */}
        <div style={styles.statsRow}>
          <div style={styles.statCol}>
            <span style={styles.statNum}>{completedRoutes.length}</span>
            <span style={styles.statLabel}>RUTAS</span>
          </div>
          <div style={styles.statCol}>
            <span style={styles.statNum}>{totalAlt > 999 ? `${(totalAlt / 1000).toFixed(1).replace('.', ',')}k` : totalAlt}</span>
            <span style={styles.statLabel}>ALT. TOTAL</span>
          </div>
          <div style={styles.statCol}>
            <span style={styles.statNum}>{favoriteRoutes.length}</span>
            <span style={styles.statLabel}>GUARDADAS</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={styles.content}>
        {/* Summit Prep & Readiness */}
        {hasProfile && profile && reach ? (
          <section style={{ marginBottom: 32 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <div style={{ width: 4, height: 20, borderRadius: 2, background: Colors.tertiary_container }} />
              <h2 style={styles.sectionTitle}>Rutas a tu alcance</h2>
            </div>

            <div style={styles.readinessCard}>
              <div style={{ fontSize: 32, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.text_primary }}>
                {reach.ready} <span style={{ fontSize: 16, color: Colors.text_secondary }}>de {routes.length} rutas</span>
              </div>
              <div style={{ fontSize: 13, color: Colors.text_secondary, marginTop: 2 }}>
                Preparado en condición física y experiencia técnica
              </div>
              <ReachBar label="Listo físicamente" count={reach.physical} total={routes.length} />
              <ReachBar label="Listo técnicamente" count={reach.technical} total={routes.length} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
              <MetricCard value={`${profile.age}`} label="Edad" unit="años" />
              <MetricCard value={`${profile.weightKg}`} label="Peso" unit="kg" />
              <MetricCard value={`${profile.trainingDaysPerWeek}`} label="Entreno" unit="días/sem" />
              <MetricCard value={`${profile.packWeightKg}`} label="Mochila" unit="kg" />
            </div>

            <button onClick={() => navigate('/profile/edit')} style={styles.editBtn}>
              Editar perfil
            </button>
          </section>
        ) : (
          <section style={{ marginBottom: 32 }}>
            <div style={styles.createCard}>
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: Colors.text_secondary }}>landscape</span>
              <div style={{ fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700, textAlign: 'center' }}>
                {profileDraft ? 'Actualiza tu perfil' : 'Configura tu perfil'}
              </div>
              <div style={{ fontSize: 14, color: Colors.text_secondary, textAlign: 'center', lineHeight: 1.5 }}>
                {profileDraft
                  ? 'El cuestionario ha cambiado. Conservamos tus datos válidos; completa el resto.'
                  : 'Responde 10 preguntas para saber qué rutas están a tu alcance.'}
              </div>
              <button onClick={() => navigate('/profile/edit')} style={styles.ctaBtn}>
                {profileDraft ? 'Actualizar perfil' : 'Crear perfil'}
              </button>
            </div>
          </section>
        )}

        {/* Completed Routes */}
        <RouteListSection
          title="Completed Routes"
          count={completedRoutes.length}
          countLabel="LOGS"
          routes={completedRoutes}
          accentColor={Colors.success}
          emptyText="No has marcado ninguna ruta como completada."
          onRoutePress={(id) => navigate(`/route/${id}`)}
        />

        {/* Favorite Treks */}
        <RouteListSection
          title="Favorite Treks"
          count={favoriteRoutes.length}
          countLabel="SAVED"
          routes={favoriteRoutes}
          accentColor={Colors.tertiary_container}
          emptyText="No has guardado rutas como favoritas."
          onRoutePress={(id) => navigate(`/route/${id}`)}
        />

        {hasProfile && (
          <div style={{ marginTop: 24, marginBottom: 40 }}>
            <button onClick={handleClear} style={styles.clearBtn}>
              Borrar perfil
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ReachBar({ label, count, total }: { label: string; count: number; total: number }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, color: Colors.text_primary }}>
        <span>{label}</span><span>{count}</span>
      </div>
      <div style={{ marginTop: 6, height: 6, borderRadius: 3, background: Colors.surface_subtle, overflow: 'hidden' }}>
        <div style={{ width: `${(count / total) * 100}%`, height: '100%', background: Colors.tertiary_container }} />
      </div>
    </div>
  );
}

function MetricCard({ value, label, unit }: { value: string; label: string; unit: string }) {
  return (
    <div style={styles.metricCard}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.text_primary }}>{value}</span>
        <span style={{ fontSize: 11, color: Colors.text_secondary }}>{unit}</span>
      </div>
      <span style={{ fontSize: 10, fontWeight: 700, color: Colors.text_secondary, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginTop: 4 }}>{label}</span>
    </div>
  );
}

function RouteListSection({ title, count, countLabel, routes, accentColor, emptyText, onRoutePress }: {
  title: string; count: number; countLabel: string; routes: TrekRoute[];
  accentColor: string; emptyText: string; onRoutePress: (id: string) => void;
}) {
  return (
    <section style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2 style={styles.sectionTitle}>{title}</h2>
        <span style={{ fontSize: 11, fontWeight: 700, color: accentColor, letterSpacing: '0.08em' }}>
          {count} {countLabel}
        </span>
      </div>
      {routes.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: Colors.text_secondary, fontSize: 13, background: Colors.surface, borderRadius: 16 }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {routes.slice(0, 5).map((route) => (
            <button key={route.id} onClick={() => onRoutePress(route.id)} style={styles.routeCard}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: Colors.surface_subtle, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: Colors.primary }}>terrain</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: Colors.text_primary, textTransform: 'uppercase' as const, letterSpacing: '0.02em' }}>
                  {route.name}
                </div>
                <div style={{ fontSize: 12, color: Colors.text_secondary, marginTop: 2 }}>
                  {route.country} · {route.totalDistance} km
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.canvas, overflow: 'hidden' },
  header: {
    background: Colors.primary, padding: '20px 24px 24px',
    paddingTop: 'max(20px, env(safe-area-inset-top, 20px))', flexShrink: 0,
  },
  headerTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  avatarWrap: {
    width: 64, height: 64, borderRadius: 16, background: Colors.surface,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  settingsBtn: {
    width: 36, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer',
    background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  headerName: {
    fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.on_primary, margin: 0, letterSpacing: '-0.02em',
  },
  badge: {
    fontSize: 9, fontWeight: 700, color: Colors.on_primary, padding: '3px 8px',
    borderRadius: 4, letterSpacing: '0.06em',
  },
  statsRow: {
    display: 'flex', justifyContent: 'flex-start', gap: 24, marginTop: 16,
  },
  statCol: { display: 'flex', flexDirection: 'column' as const },
  statNum: {
    fontSize: 20, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.on_primary, fontVariantNumeric: 'tabular-nums',
  },
  statLabel: {
    fontSize: 9, fontWeight: 700, color: 'rgba(255,255,255,0.5)',
    letterSpacing: '0.1em', marginTop: 2,
  },
  content: { flex: 1, overflowY: 'auto' as const, padding: '24px 16px' },
  sectionTitle: {
    fontSize: 16, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.text_primary, margin: 0,
  },
  readinessCard: {
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16, padding: 20,
  },
  metricCard: {
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16, padding: 16,
    display: 'flex', flexDirection: 'column' as const,
  },
  editBtn: {
    width: '100%', padding: '14px 0', marginTop: 12, borderRadius: 12,
    border: `1px solid ${Colors.border}`, background: Colors.surface,
    color: Colors.primary, fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
  createCard: {
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16,
    padding: 24, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 12,
  },
  ctaBtn: {
    width: '100%', padding: '14px 0', background: Colors.tertiary_container, color: Colors.on_primary,
    border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: 'pointer',
  },
  routeCard: {
    display: 'flex', alignItems: 'center', gap: 12, padding: 12,
    background: Colors.surface, borderRadius: 16,
    border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' as const,
  },
  clearBtn: {
    width: '100%', padding: '14px 0', borderRadius: 12, border: 'none',
    background: `${Colors.danger}08`, color: Colors.danger,
    fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
};
