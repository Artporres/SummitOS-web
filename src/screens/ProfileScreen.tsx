import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { Colors, Difficulty } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import { computeProfileCompletion } from '../utils/profileCompletion';
import type { TrekRoute } from '../types';

const ALT_LABELS: Record<string, string> = {
  none: 'Sin experiencia',
  some: 'Algo de experiencia',
  experienced: 'Experimentado',
};

function getFitnessLevel(trainingDays: number, bodyFat: number) {
  if (trainingDays >= 5 && bodyFat <= 18) return { label: 'Atleta avanzado', color: Colors.success };
  if (trainingDays >= 3 && bodyFat <= 22) return { label: 'Buena forma', color: Colors.primary };
  if (trainingDays >= 2) return { label: 'En progreso', color: Colors.warning };
  return { label: 'Principiante', color: Colors.danger };
}

export default function ProfileScreen() {
  const navigate = useNavigate();
  const { profile, hasProfile, clearProfile, favoriteRouteIds, completedRouteIds } =
    useUserProfileStore();

  const completedRoutes = useMemo(
    () => completedRouteIds.map((id) => routes.find((r) => r.id === id)).filter(Boolean) as TrekRoute[],
    [completedRouteIds],
  );
  const favoriteRoutes = useMemo(
    () => favoriteRouteIds.map((id) => routes.find((r) => r.id === id)).filter(Boolean) as TrekRoute[],
    [favoriteRouteIds],
  );

  const completionPct = useMemo(
    () => (profile ? computeProfileCompletion(profile) : 0),
    [profile],
  );

  const fitnessLevel = profile
    ? getFitnessLevel(profile.trainingDaysPerWeek, profile.bodyFatPct)
    : { label: 'Sin perfil', color: Colors.on_surface_variant };

  const handleClear = () => {
    if (confirm('Seguro que quieres eliminar tu perfil de montana?')) {
      clearProfile();
    }
  };

  return (
    <div style={styles.page}>
      {/* Hero */}
      <div style={styles.hero}>
        <div style={styles.heroRow}>
          <span style={styles.completionBadge}>{completionPct}% completo</span>
        </div>
        <div style={styles.heroLabel}>MI PERFIL</div>
        <div style={styles.heroTitle}>Perfil de montana</div>
        <div style={styles.fitnessRow}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: fitnessLevel.color }} />
          <span style={{ fontSize: 14, color: Colors.on_primary, opacity: 0.85 }}>
            {fitnessLevel.label}
          </span>
        </div>
      </div>

      <div style={styles.content}>
        {/* Activity */}
        <ActivitySection
          completedRoutes={completedRoutes}
          favoriteRoutes={favoriteRoutes}
          onRoutePress={(id) => navigate(`/route/${id}`)}
        />

        {/* Profile data or create CTA */}
        {hasProfile && profile ? (
          <div style={{ marginTop: 24 }}>
            <div style={styles.sectionTitle}>Tu preparacion</div>
            <div style={{ ...styles.banner, background: `${fitnessLevel.color}10` }}>
              <div style={{ width: 10, height: 10, borderRadius: 5, background: fitnessLevel.color }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 17, fontWeight: 800, fontFamily: 'var(--font-display)', color: fitnessLevel.color }}>
                  {fitnessLevel.label}
                </div>
                <div style={{ fontSize: 12, color: Colors.on_surface_variant, marginTop: 2 }}>
                  Basado en entrenamiento y composicion corporal
                </div>
              </div>
            </div>

            <div style={styles.grid}>
              <StatCard label="Edad" value={`${profile.age} anos`} />
              <StatCard label="Peso" value={`${profile.weightKg} kg`} />
              <StatCard label="% Grasa" value={`${profile.bodyFatPct}%`}
                color={profile.bodyFatPct <= 14 ? Colors.success : profile.bodyFatPct <= 22 ? Colors.primary : Colors.warning} />
              <StatCard label="Entreno/semana" value={`${profile.trainingDaysPerWeek} dias`}
                color={profile.trainingDaysPerWeek >= 4 ? Colors.success : profile.trainingDaysPerWeek >= 2 ? Colors.primary : Colors.warning} />
              <StatCard label="Mochila" value={`${profile.packWeightKg} kg`} />
              <StatCard label="Altitud" value={ALT_LABELS[profile.altitudeExperience] ?? profile.altitudeExperience}
                color={profile.altitudeExperience === 'experienced' ? Colors.success : profile.altitudeExperience === 'some' ? Colors.warning : Colors.on_surface_variant} />
            </div>

            <button onClick={() => navigate('/profile/edit')} style={styles.editBtn}>
              Editar preparacion
            </button>
          </div>
        ) : (
          <div style={styles.createSection}>
            <div style={styles.createCard}>
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: Colors.text_secondary }}>landscape</span>
              <div style={{ fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700, textAlign: 'center' }}>
                Configura tu perfil
              </div>
              <div style={{ fontSize: 14, color: Colors.on_surface_variant, textAlign: 'center', lineHeight: 1.5 }}>
                Completa tu perfil fisico para obtener recomendaciones personalizadas.
              </div>
              <button onClick={() => navigate('/profile/edit')} style={styles.ctaBtn}>
                Crear perfil
              </button>
            </div>
          </div>
        )}

        {/* Delete */}
        {hasProfile && (
          <div style={{ marginTop: 32, marginBottom: 32 }}>
            <button onClick={handleClear} style={styles.clearBtn}>
              Borrar perfil
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ActivitySection({ completedRoutes, favoriteRoutes, onRoutePress }: {
  completedRoutes: TrekRoute[];
  favoriteRoutes: TrekRoute[];
  onRoutePress: (id: string) => void;
}) {
  const [tab, setTab] = useState(0);
  const activeRoutes = tab === 0 ? completedRoutes : favoriteRoutes;
  const accentColor = tab === 0 ? Colors.success : Colors.favorite;
  const emptyMsg = tab === 0
    ? 'No has marcado ninguna ruta como completada.'
    : 'No has guardado rutas como favoritas.';

  return (
    <div style={{ marginTop: 20 }}>
      <div style={styles.sectionTitle}>Tu actividad</div>
      <div style={styles.segmented}>
        <button
          onClick={() => setTab(0)}
          style={{ ...styles.segBtn, ...(tab === 0 ? styles.segBtnActive : {}) }}
        >
          Completadas ({completedRoutes.length})
        </button>
        <button
          onClick={() => setTab(1)}
          style={{ ...styles.segBtn, ...(tab === 1 ? styles.segBtnActive : {}) }}
        >
          Guardadas ({favoriteRoutes.length})
        </button>
      </div>
      <div style={{ marginTop: 10 }}>
        {activeRoutes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: Colors.on_surface_variant, fontSize: 13 }}>
            🗺 {emptyMsg}
          </div>
        ) : (
          activeRoutes.slice(0, 5).map((route) => (
            <button key={route.id} onClick={() => onRoutePress(route.id)} style={styles.routeItem}>
              <div style={{ width: 4, height: 40, borderRadius: 2, background: accentColor, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>{route.name}</div>
                <div style={{ fontSize: 12, color: Colors.on_surface_variant }}>
                  {route.country} · {route.totalDistance} km
                </div>
              </div>
              <span style={{ color: Colors.text_secondary }}>→</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statLabel}>{label}</div>
      <div style={{ ...styles.statValue, ...(color ? { color } : {}) }}>{value}</div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.surface, overflow: 'hidden' },
  hero: {
    background: `linear-gradient(180deg, #061b0e 0%, #041208 50%, #061b0e 100%)`,
    padding: '20px 20px 24px',
    paddingTop: 'max(20px, env(safe-area-inset-top, 20px))',
    flexShrink: 0,
  },
  heroRow: { display: 'flex', justifyContent: 'flex-end', marginBottom: 12 },
  completionBadge: {
    background: 'rgba(255,255,255,0.12)', borderRadius: 3,
    padding: '5px 10px', fontSize: 12, fontWeight: 600, color: Colors.on_primary,
  },
  heroLabel: {
    fontSize: 11, fontWeight: 700, color: Colors.tertiary_container,
    letterSpacing: '1.5px', marginBottom: 6,
  },
  heroTitle: {
    fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 800,
    color: Colors.on_primary, letterSpacing: '-0.5px', marginBottom: 8,
  },
  fitnessRow: { display: 'flex', alignItems: 'center', gap: 8 },
  content: { flex: 1, overflowY: 'auto', padding: '0 16px' },
  sectionTitle: {
    fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-body)',
    color: Colors.text_primary, marginBottom: 10,
  },
  segmented: {
    display: 'flex', background: Colors.surface_container, borderRadius: 10, padding: 3,
  },
  segBtn: {
    flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
    background: 'transparent', cursor: 'pointer', fontSize: 13, fontWeight: 600,
    color: Colors.on_surface_variant,
  },
  segBtnActive: {
    background: Colors.primary, color: Colors.on_primary,
  },
  routeItem: {
    display: 'flex', alignItems: 'center', gap: 12, padding: 14,
    background: Colors.surface, borderRadius: 10,
    border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left',
    marginBottom: 6,
  },
  banner: {
    borderRadius: 12, padding: 16, display: 'flex', alignItems: 'center',
    gap: 12, marginBottom: 10,
  },
  grid: {
    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
  },
  statCard: {
    background: Colors.surface, borderRadius: 12, padding: 16,
  },
  statLabel: {
    fontSize: 11, fontWeight: 600, color: Colors.on_surface_variant,
    textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 6,
  },
  statValue: {
    fontSize: 16, fontWeight: 700, color: Colors.text_primary,
  },
  editBtn: {
    width: '100%', padding: '14px 0', marginTop: 12, borderRadius: 8,
    border: `1px solid rgba(195,200,195,0.15)`, background: Colors.surface,
    color: Colors.primary, fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
  createSection: { marginTop: 24 },
  createCard: {
    background: Colors.surface, borderRadius: 12,
    padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
  },
  ctaBtn: {
    width: '100%', padding: '14px 0', background: Colors.primary, color: Colors.on_primary,
    border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer',
  },
  clearBtn: {
    width: '100%', padding: '14px 0', borderRadius: 12, border: 'none',
    background: `${Colors.danger}08`, color: Colors.danger,
    fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
};
