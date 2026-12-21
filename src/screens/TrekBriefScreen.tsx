import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { getWeatherProfile, Season } from '../data/weatherProfiles';
import { Colors, Difficulty } from '../theme/colors';
import { Gradients } from '../theme/theme';
import { useUserProfileStore } from '../store/userProfileStore';

const TYPE_LABELS: Record<string, string> = {
  alpine: 'Alpino', highland: 'Altiplano', volcanic: 'Volcanico',
  glacier: 'Glaciar', jungle: 'Selva', coastal: 'Costero',
};
const VERDICT_COLORS: Record<string, string> = {
  ideal: Colors.success, bueno: Colors.primary,
  'difícil': Colors.warning, cerrado: Colors.danger,
};
const SEASON_LABELS: Record<Season, string> = {
  primavera: 'Primavera', verano: 'Verano', otoño: 'Otoño', invierno: 'Invierno',
};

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

  const isFavorite = favoriteRouteIds.includes(trek.id);
  const isCompleted = completedRouteIds.includes(trek.id);

  return (
    <div style={styles.container}>
      {/* Hero */}
      <div style={{
        ...styles.hero,
        background: `linear-gradient(to bottom, ${Gradients.hero[0]}, ${Gradients.hero[1]}, ${Gradients.hero[2]})`,
      }}>
        <div style={styles.heroNav}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
          </button>
          <div style={styles.heroActions}>
            <button
              onClick={() => toggleCompleted(trek.id)}
              style={{ ...styles.actionBtn, background: isCompleted ? `${Colors.success}20` : 'rgba(255,255,255,0.15)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16, color: isCompleted ? Colors.success : Colors.on_primary }}>
                {isCompleted ? 'check_circle' : 'radio_button_unchecked'}
              </span>
              <span style={{ color: isCompleted ? Colors.success : Colors.on_primary }}>
                {isCompleted ? 'Completada' : 'Completar'}
              </span>
            </button>
            <button
              onClick={() => toggleFavorite(trek.id)}
              style={{ ...styles.actionBtn, background: isFavorite ? `${Colors.favorite}20` : 'rgba(255,255,255,0.15)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16, color: isFavorite ? Colors.favorite : Colors.on_primary }}>
                {isFavorite ? 'favorite' : 'favorite_border'}
              </span>
              <span style={{ color: isFavorite ? Colors.favorite : Colors.on_primary }}>
                {isFavorite ? 'Guardada' : 'Guardar'}
              </span>
            </button>
          </div>
        </div>

        <div style={styles.heroBody}>
          <div style={styles.typeBadge}>
            {TYPE_LABELS[trek.type]}
          </div>
          <h1 style={styles.heroTitle}>{trek.name}</h1>
          <div style={styles.heroSub}>{trek.country} · {trek.region}</div>
        </div>
      </div>

      {/* Content */}
      <div style={styles.scroll}>
        {/* Stats grid */}
        <Section title="Datos clave">
          <div style={styles.grid}>
            <InfoCard label="Alt. maxima" value={`${trek.maxAltitude.toLocaleString('es-ES')} m`} />
            <InfoCard label="Distancia total" value={`${trek.totalDistance} km`} />
            <InfoCard label="Desnivel acum." value={`+${trek.elevationGain.toLocaleString('es-ES')} m`} />
            <InfoCard label="Duracion media" value={`${trek.durationDays} dias`} />
            <InfoCard label="Dif. fisica"
              value={`${trek.physicalDifficulty}/5 · ${Difficulty.label(trek.physicalDifficulty)}`}
              accentColor={Difficulty.color(trek.physicalDifficulty)} />
            <InfoCard label="Dif. tecnica"
              value={`${trek.technicalDifficulty}/5 · ${Difficulty.label(trek.technicalDifficulty)}`}
              accentColor={Difficulty.color(trek.technicalDifficulty)} />
            <InfoCard label="Mejor epoca" value={trek.bestSeason} />
            <InfoCard label="Tipo" value={TYPE_LABELS[trek.type]} />
          </div>
        </Section>

        {/* Description */}
        <Section title="Descripcion">
          <div style={styles.descCard}>
            <p style={styles.descText}>{trek.shortDescription}</p>
          </div>
        </Section>

        {/* Risks */}
        <Section title="Riesgos clave">
          <div style={styles.riskBox}>
            {trek.keyRisks.map((risk, i) => (
              <div key={i} style={styles.riskItem}>
                <div style={styles.riskDot} />
                <span style={styles.riskText}>{risk}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Weather */}
        <Section title="Clima tipico">
          <WeatherSection trek={trek} />
        </Section>

        {/* Permits */}
        <Section title="Permisos necesarios">
          {trek.permitsRequired.length === 0 ? (
            <div style={{ ...styles.permitItem, background: `${Colors.success}0A` }}>
              <span style={{ color: Colors.success, fontWeight: 600 }}>Sin permisos especiales</span>
            </div>
          ) : (
            trek.permitsRequired.map((permit, i) => (
              <div key={i} style={styles.permitItem}>
                <span style={{ color: Colors.text_primary, fontWeight: 600 }}>{permit}</span>
              </div>
            ))
          )}
        </Section>

        <div style={{ height: 160 }} />
      </div>

      {/* CTA footer */}
      <div style={styles.cta}>
        <button onClick={() => navigate(`/route/${trek.id}/stages`)} style={styles.ctaPrimary}>
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>map</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Ver etapas dia a dia</div>
            <div style={{ fontSize: 11, opacity: 0.65, marginTop: 1 }}>Planifica tu recorrido</div>
          </div>
          <span className="material-symbols-outlined" style={{ fontSize: 18, opacity: 0.8 }}>chevron_right</span>
        </button>
        <button onClick={() => navigate(`/prep/${trek.id}`)} style={styles.ctaSecondary}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>fitness_center</span>
          <span style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>Estoy preparado?</span>
          <span className="material-symbols-outlined" style={{ fontSize: 18, color: Colors.text_secondary }}>chevron_right</span>
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={styles.section}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      {children}
    </div>
  );
}

function InfoCard({ label, value, accentColor }: {
  label: string; value: string; accentColor?: string;
}) {
  return (
    <div style={styles.infoCard}>
      <span style={styles.infoLabel}>{label}</span>
      <span style={{ ...styles.infoValue, ...(accentColor ? { color: accentColor } : {}) }}>{value}</span>
    </div>
  );
}

function WeatherSection({ trek }: { trek: typeof routes[0] }) {
  const weatherProfile = getWeatherProfile(trek);
  const seasons: Season[] = ['primavera', 'verano', 'otoño', 'invierno'];
  const [selectedSeason, setSelectedSeason] = useState<Season>(weatherProfile.currentSeason);
  const w = weatherProfile.seasons[selectedSeason];
  const vColor = VERDICT_COLORS[w.verdict] ?? Colors.text_secondary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {seasons.map((s) => {
          const isActive = s === selectedSeason;
          const isCurrent = s === weatherProfile.currentSeason;
          return (
            <button
              key={s}
              onClick={() => setSelectedSeason(s)}
              style={{
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                padding: '10px 0', borderRadius: 12, border: 'none', cursor: 'pointer',
                position: 'relative',
                background: isActive ? `${Colors.primary}15` : Colors.surface_subtle,
              }}
            >
              <span style={{
                fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-body)',
                textTransform: 'uppercase' as const, letterSpacing: '0.08em',
                color: isActive ? Colors.primary : Colors.text_secondary,
              }}>
                {SEASON_LABELS[s]}
              </span>
              {isCurrent && (
                <div style={{
                  position: 'absolute', top: 4, right: 4, width: 6, height: 6,
                  borderRadius: 3, background: Colors.tertiary_container,
                }} />
              )}
            </button>
          );
        })}
      </div>

      <div style={{ background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ alignSelf: 'flex-start', background: `${vColor}20`, borderRadius: 4, padding: '3px 10px' }}>
          <span style={{ fontSize: 11, fontFamily: 'var(--font-display)', fontWeight: 800, color: vColor, letterSpacing: '0.08em', textTransform: 'uppercase' as const }}>
            {w.verdict.toUpperCase()}
          </span>
        </div>

        <WeatherRow label="Temperatura estimada" value={`${w.tempLow}°C a ${w.tempHigh}°C`} note="(en acceso)" />
        <WeatherRow label="Precipitacion" value={w.precip} />
        <WeatherRow label="Viento" value={w.wind} />

        <div style={{ background: Colors.surface_subtle, borderRadius: 8, padding: 10 }}>
          <span style={{ fontSize: 12, color: Colors.text_secondary, lineHeight: '17px' }}>{w.notes}</span>
        </div>
      </div>

      <p style={{ fontSize: 11, color: Colors.text_secondary, lineHeight: '16px', fontStyle: 'italic' }}>
        * Clima estimado basado en patrones regionales. La altitud maxima ({trek.maxAltitude.toLocaleString('es-ES')} m) implica temperaturas ~{Math.round((trek.maxAltitude - 1500) / 1000 * 6.5)}°C mas frias en cima.
      </p>
    </div>
  );
}

function WeatherRow({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 10, color: Colors.text_secondary, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: 2 }}>
          {label}
        </div>
        <div style={{ fontSize: 14, color: Colors.text_primary, fontWeight: 600 }}>
          {value}
          {note && <span style={{ fontSize: 11, color: Colors.text_secondary, fontWeight: 400 }}> {note}</span>}
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', background: Colors.canvas },
  hero: { padding: '0 0 28px', flexShrink: 0 },
  heroNav: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 16px', paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12, border: 'none', cursor: 'pointer',
    background: 'rgba(255,255,255,0.15)', color: Colors.on_primary, fontSize: 18,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  heroActions: { display: 'flex', gap: 8 },
  actionBtn: {
    display: 'flex', alignItems: 'center', gap: 5,
    padding: '7px 12px', borderRadius: 12, border: 'none', cursor: 'pointer',
    fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-body)',
  },
  heroBody: { padding: '18px 20px 0' },
  typeBadge: {
    display: 'inline-block', background: 'rgba(255,255,255,0.15)',
    borderRadius: 4, padding: '4px 10px', marginBottom: 10,
    color: Colors.tertiary_container, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
  },
  heroTitle: {
    fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 800,
    color: Colors.on_primary, letterSpacing: -0.5, margin: '0 0 8px',
  },
  heroSub: { fontSize: 14, color: Colors.on_primary, opacity: 0.75 },
  scroll: { flex: 1, overflowY: 'auto' as const },
  section: { margin: '0 16px', paddingTop: 24 },
  sectionTitle: {
    fontSize: 20, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.text_primary, margin: '0 0 12px', letterSpacing: -0.2,
  },
  grid: {
    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
  },
  infoCard: {
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16,
    padding: 14, display: 'flex', flexDirection: 'column',
  },
  infoLabel: {
    fontSize: 10, color: Colors.text_secondary, fontWeight: 700,
    textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: 6,
  },
  infoValue: {
    fontSize: 15, color: Colors.text_primary, fontWeight: 700, fontFamily: 'var(--font-display)', lineHeight: '19px',
  },
  descCard: { background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16, padding: 16 },
  descText: { color: Colors.text_secondary, fontSize: 15, lineHeight: '23px', margin: 0 },
  riskBox: {
    background: `${Colors.danger}08`, borderRadius: 16, padding: 16,
    display: 'flex', flexDirection: 'column', gap: 12,
  },
  riskItem: { display: 'flex', alignItems: 'flex-start', gap: 10 },
  riskDot: {
    width: 6, height: 6, borderRadius: 3, background: Colors.danger,
    marginTop: 7, flexShrink: 0,
  },
  riskText: { color: Colors.text_primary, fontSize: 14, lineHeight: '21px', flex: 1 },
  permitItem: {
    background: Colors.surface_subtle, borderRadius: 12,
    padding: '10px 14px', marginBottom: 8, fontSize: 14,
  },
  cta: {
    position: 'absolute' as const, bottom: 0, left: 0, right: 0,
    padding: '12px 16px 36px', background: Colors.canvas,
    display: 'flex', flexDirection: 'column', gap: 8,
    boxShadow: '0 -4px 24px rgba(17,24,19,0.06)',
  },
  ctaPrimary: {
    display: 'flex', alignItems: 'center', gap: 12,
    background: Colors.primary, borderRadius: 12,
    padding: '14px 18px', border: 'none', cursor: 'pointer',
    color: Colors.on_primary, textAlign: 'left' as const,
  },
  ctaSecondary: {
    display: 'flex', alignItems: 'center', gap: 12,
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 12,
    padding: '12px 18px', cursor: 'pointer',
    color: Colors.text_primary, textAlign: 'left' as const,
  },
};
