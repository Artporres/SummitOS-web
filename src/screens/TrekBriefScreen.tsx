import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { routeSources } from '../data/routeSources';
import { RouteNoticeCard } from '../components/RouteNoticeCard';
import { Colors, Difficulty } from '../theme/colors';
import { Gradients } from '../theme/theme';
import { useUserProfileStore } from '../store/userProfileStore';
import { Stage } from '../types';

const TYPE_LABELS: Record<string, string> = {
  alpine: 'Alpino', highland: 'Altiplano', volcanic: 'Volcanico',
  glacier: 'Glaciar', jungle: 'Selva', coastal: 'Costero',
};

const CONFIDENCE_LABELS = { high: 'alta', medium: 'media', low: 'baja' } as const;

export default function TrekBriefScreen() {
  const { routeId } = useParams<{ routeId: string }>();
  const navigate = useNavigate();
  const { favoriteRouteIds, toggleFavorite, completedRouteIds, toggleCompleted } = useUserProfileStore();

  const trek = routes.find((r) => r.id === routeId);
  if (!trek) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: Colors.danger }}>
        Ruta no encontrada
      </div>
    );
  }

  const stages: Stage[] = stagesByRoute[routeId ?? ''] ?? [];
  const isFavorite = favoriteRouteIds.includes(trek.id);
  const isCompleted = completedRouteIds.includes(trek.id);

  const briefText = buildBriefText(trek);

  return (
    <div style={styles.container}>
      {/* Hero */}
      <div style={{
        ...styles.hero,
        background: `linear-gradient(135deg, ${Gradients.hero[0]} 0%, ${Colors.primary_container} 60%, ${Colors.tertiary_container}40 100%)`,
      }}>
        <div style={styles.heroNav}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => toggleCompleted(trek.id)} style={styles.heroIconBtn}>
              <span className="material-symbols-outlined" style={{ fontSize: 20, fontVariationSettings: isCompleted ? "'FILL' 1" : "'FILL' 0", color: isCompleted ? Colors.success : 'rgba(255,255,255,0.7)' }}>
                check_circle
              </span>
            </button>
            <button onClick={() => toggleFavorite(trek.id)} style={styles.heroIconBtn}>
              <span className="material-symbols-outlined" style={{ fontSize: 20, fontVariationSettings: isFavorite ? "'FILL' 1" : "'FILL' 0", color: isFavorite ? Colors.tertiary_container : 'rgba(255,255,255,0.7)' }}>
                bookmark
              </span>
            </button>
          </div>
        </div>

        <div style={styles.heroBody}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={styles.typeBadge}>{TYPE_LABELS[trek.type]}</span>
            <DifficultyStars rating={trek.physicalDifficulty} />
          </div>
          <h1 style={styles.heroTitle}>{trek.name}</h1>
          <div style={styles.heroSub}>{trek.country} · {trek.region}</div>
        </div>
      </div>

      {/* Scrollable content */}
      <div style={styles.scroll}>
        {trek.notice && (
          <section style={{ padding: '24px 24px 0' }}><RouteNoticeCard notice={trek.notice} /></section>
        )}
        {/* Editorial Stats Grid */}
        <section style={{ padding: '32px 24px' }}>
          <div style={styles.statsGrid}>
            <StatBlock label="Distancia" value={trek.totalDistance.toLocaleString('es-ES')} unit="KM" />
            <StatBlock label="Desnivel" value={trek.elevationGain.toLocaleString('es-ES')} unit="M" />
            <StatBlock label="Cota max" value={trek.maxAltitude.toLocaleString('es-ES')} unit="M" />
          </div>
          <p style={styles.dataNote}>
            {trek.durationDays} {trek.durationDays === 1 ? 'día' : 'días'} · Datos con confianza {CONFIDENCE_LABELS[trek.dataConfidence]}
            {trek.gainIsMinimum && '. Desnivel mínimo, calculado con altitudes: la subida real es mayor'}
          </p>
        </section>

        {/* The Brief */}
        <section style={{ padding: '0 24px 32px' }}>
          <h2 style={styles.overline}>The Brief</h2>
          <p style={styles.briefText}>{briefText}</p>
        </section>

        {/* Stages Timeline */}
        {stages.length > 0 && (
          <section style={{ padding: '0 24px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={styles.overline}>Etapas</h2>
              <span style={{ fontSize: 12, fontWeight: 500, color: Colors.tertiary_container }}>
                {stages.length} {stages.length === 1 ? 'etapa' : 'etapas'}
              </span>
            </div>
            {trek.stagesSection && (
              <p style={{ ...styles.dataNote, margin: '-8px 0 16px' }}>Solo un tramo de la ruta: {trek.stagesSection}.</p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {stages.map((stage, i) => (
                <StageTimelineItem
                  key={stage.day}
                  stage={stage}
                  index={i}
                  isFirst={i === 0}
                  isLast={i === stages.length - 1}
                />
              ))}
            </div>
          </section>
        )}

        {routeSources[trek.id] && (
          <section style={{ padding: '0 24px 32px' }}>
            <h2 style={styles.overline}>Fuentes de los datos</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
              {routeSources[trek.id].map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: Colors.text_secondary }}>
                  {new URL(url).hostname.replace('www.', '')}
                </a>
              ))}
            </div>
          </section>
        )}

        <div style={{ height: 8 }} />
      </div>

      <div style={styles.ctaWrap}>
        <button onClick={() => navigate(`/prep/${trek.id}`)} style={{ ...styles.ctaBtn, ...styles.ctaSecondary }}>
          Mi preparación
        </button>
        <button onClick={() => navigate(`/route/${trek.id}/stages`)} style={styles.ctaBtn}>
          Ver etapas
        </button>
      </div>
    </div>
  );
}

function buildBriefText(trek: typeof routes[0]): string {
  let text = trek.shortDescription;

  if (trek.keyRisks.length > 0) {
    text += ` Riesgos principales: ${trek.keyRisks.map((r) => r.charAt(0).toLowerCase() + r.slice(1)).join('; ')}.`;
  }

  if (trek.permitsRequired.length > 0) {
    text += ` Permisos requeridos: ${trek.permitsRequired.join(', ')}.`;
  }

  return text;
}

function DifficultyStars({ rating }: { rating: number }) {
  return (
    <div style={{ display: 'flex', gap: 1 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className="material-symbols-outlined"
          style={{
            fontSize: 14,
            color: Colors.tertiary_container,
            fontVariationSettings: i <= rating ? "'FILL' 1" : "'FILL' 0",
          }}
        >
          star
        </span>
      ))}
    </div>
  );
}

function StatBlock({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div style={styles.statBlock}>
      <span style={styles.statLabel}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={styles.statValue}>{value}</span>
        <span style={styles.statUnit}>{unit}</span>
      </div>
    </div>
  );
}

function StageTimelineItem({ stage, index, isFirst, isLast }: {
  stage: Stage; index: number; isFirst: boolean; isLast: boolean;
}) {
  const num = String(index + 1).padStart(2, '0');
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      {/* Timeline dot + line */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 4 }}>
        <div style={{
          width: 24, height: 24, borderRadius: 12,
          border: `2px solid ${isFirst ? Colors.tertiary_container : Colors.outline_variant}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: Colors.canvas,
        }}>
          <span style={{
            fontSize: 10, fontWeight: 700,
            color: isFirst ? Colors.tertiary_container : Colors.text_secondary,
          }}>{num}</span>
        </div>
        {!isLast && (
          <div style={{ width: 2, height: 60, background: `${Colors.outline_variant}50`, marginTop: 8 }} />
        )}
      </div>

      {/* Card */}
      <div style={{
        flex: 1, padding: 16, borderRadius: 16,
        background: isFirst ? Colors.surface : Colors.surface,
        borderLeft: isFirst ? `4px solid ${Colors.tertiary_container}` : 'none',
        opacity: isLast && index > 1 ? 0.6 : 1,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
          <span style={{ fontWeight: 700, color: Colors.primary, fontSize: 15, fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>
            {stage.name}
          </span>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: '3px 8px',
            background: Colors.surface_variant, borderRadius: 4,
            color: Colors.text_primary,
          }}>
            {stage.distanceKm} KM
          </span>
        </div>
        <p style={{ fontSize: 13, color: Colors.text_secondary, lineHeight: '19px', margin: 0 }}>
          {stage.highlight}
        </p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', background: Colors.canvas, position: 'relative' },
  hero: { flexShrink: 0, paddingBottom: 28 },
  heroNav: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 16px', paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12, border: 'none', cursor: 'pointer',
    background: 'rgba(255,255,255,0.12)', color: Colors.on_primary,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  heroIconBtn: {
    width: 38, height: 38, borderRadius: 12, border: 'none', cursor: 'pointer',
    background: 'rgba(255,255,255,0.12)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  heroBody: { padding: '20px 24px 0' },
  typeBadge: {
    display: 'inline-block', background: Colors.tertiary_container,
    borderRadius: 4, padding: '3px 8px',
    color: Colors.on_primary, fontSize: 10, fontWeight: 700,
    letterSpacing: '0.08em', textTransform: 'uppercase' as const,
  },
  heroTitle: {
    fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.on_primary, letterSpacing: '-0.02em', margin: 0, lineHeight: '1.1',
  },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 6 },
  scroll: { flex: 1, overflowY: 'auto' as const },

  statsGrid: {
    display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1,
    background: `${Colors.outline_variant}30`, borderRadius: 16, overflow: 'hidden',
  },
  statBlock: {
    background: Colors.surface, padding: '16px 12px', minWidth: 0,
    display: 'flex', flexDirection: 'column', gap: 4,
  },
  statLabel: {
    fontSize: 10, fontWeight: 700, color: Colors.secondary,
    textTransform: 'uppercase' as const, letterSpacing: '0.12em',
  },
  statValue: {
    fontSize: 22, fontWeight: 700, color: Colors.primary,
    fontFamily: 'var(--font-display)', fontVariantNumeric: 'tabular-nums',
    lineHeight: 1,
  },
  statUnit: {
    fontSize: 12, fontWeight: 500, color: Colors.text_secondary,
  },

  overline: {
    fontSize: 11, fontWeight: 700, color: Colors.secondary,
    textTransform: 'uppercase' as const, letterSpacing: '0.12em',
    margin: '0 0 12px', fontFamily: 'var(--font-display)',
  },
  dataNote: { fontSize: 13, lineHeight: 1.5, color: Colors.text_secondary, margin: '12px 0 0' },
  briefText: {
    fontSize: 15, color: Colors.text_secondary, lineHeight: '24px', margin: 0,
  },

  ctaWrap: {
    flexShrink: 0, display: 'flex', gap: 12, padding: '12px 16px',
    paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
    background: Colors.surface, borderTop: `1px solid ${Colors.border}`,
  },
  ctaBtn: {
    flex: 1, minHeight: 48, borderRadius: 12, border: '1px solid transparent', cursor: 'pointer',
    background: Colors.tertiary_container, color: Colors.on_primary, fontSize: 15, fontWeight: 700,
  },
  ctaSecondary: { background: Colors.surface, borderColor: Colors.border, color: Colors.text_primary },
};
