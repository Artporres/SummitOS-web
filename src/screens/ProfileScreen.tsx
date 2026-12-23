import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { Colors } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import { completedStats, routesWithStatus } from '../utils/myRoutes';
import type { CompletedStats } from '../utils/myRoutes';
import { evaluateReadiness } from '../utils/readiness';

export default function ProfileScreen() {
  const navigate = useNavigate();
  const { profile, hasProfile, profileDraft, clearProfile, myRoutes } = useUserProfileStore();

  const stats = useMemo(() => completedStats(routesWithStatus(myRoutes, 'completed')), [myRoutes]);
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
          <button onClick={() => navigate('/profile/edit')} aria-label="Editar perfil" style={styles.settingsBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: Colors.on_primary }}>settings</span>
          </button>
        </div>
        <div style={{ marginTop: 16 }}>
          <h1 style={styles.headerName}>Perfil de montaña</h1>
        </div>
      </div>

      {/* Content */}
      <div style={styles.content}>
        <section style={{ marginBottom: 32 }}>
          <SectionTitle>Lo que has hecho</SectionTitle>
          {stats ? <Achievements stats={stats} /> : (
            <div style={styles.readinessCard}>
              <p style={styles.emptyText}>Marca una ruta como completada para ver aquí tus kilómetros, desnivel y países.</p>
            </div>
          )}
          <button onClick={() => navigate('/my-routes?tab=completed')} style={styles.editBtn}>Ver mis rutas</button>
        </section>

        {/* Summit Prep & Readiness */}
        {hasProfile && profile && reach ? (
          <section style={{ marginBottom: 32 }}>
            <SectionTitle>Rutas a tu alcance</SectionTitle>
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

function SectionTitle({ children }: { children: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
      <div style={{ width: 4, height: 20, borderRadius: 2, background: Colors.tertiary_container }} />
      <h2 style={styles.sectionTitle}>{children}</h2>
    </div>
  );
}

function Achievements({ stats }: { stats: CompletedStats }) {
  const format = (n: number) => n.toLocaleString('es-ES');
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <MetricCard value={format(stats.count)} label={stats.count === 1 ? 'Ruta completada' : 'Rutas completadas'} unit="" />
        <MetricCard value={format(stats.countries)} label={stats.countries === 1 ? 'País' : 'Países'} unit="" />
        <MetricCard value={format(stats.distanceKm)} label="Distancia" unit="km" />
        <MetricCard value={format(stats.gainM)} label={stats.gainIsMinimum ? 'Desnivel, al menos' : 'Desnivel'} unit="m" />
      </div>
      <dl style={{ ...styles.readinessCard, margin: '8px 0 0', padding: '4px 16px' }}>
        <Record label="Ruta más larga" route={stats.longest.name} value={`${format(stats.longest.totalDistance)} km`} />
        <Record label="Mayor altitud" route={stats.highest.name} value={`${format(stats.highest.maxAltitude)} m`} />
      </dl>
    </>
  );
}

function Record({ label, route, value }: { label: string; route: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 0' }}>
      <dt style={{ fontSize: 13, color: Colors.text_secondary }}>
        {label}
        <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: Colors.text_primary }}>{route}</span>
      </dt>
      <dd style={{ margin: 0, fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', color: Colors.text_primary }}>{value}</dd>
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
  content: { flex: 1, overflowY: 'auto' as const, padding: '24px 16px' },
  sectionTitle: {
    fontSize: 16, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.text_primary, margin: 0,
  },
  emptyText: { margin: 0, fontSize: 14, lineHeight: 1.5, color: Colors.text_secondary },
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
  clearBtn: {
    width: '100%', padding: '14px 0', borderRadius: 12, border: 'none',
    background: `${Colors.danger}08`, color: Colors.danger,
    fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
};
