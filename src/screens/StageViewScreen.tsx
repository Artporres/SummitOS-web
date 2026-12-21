import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { getWeatherProfile } from '../data/weatherProfiles';
import { Colors } from '../theme/colors';
import { Gradients } from '../theme/theme';
import { Stage } from '../types';

export default function StageViewScreen() {
  const { routeId } = useParams<{ routeId: string }>();
  const navigate = useNavigate();
  const trek = routes.find((r) => r.id === routeId);
  const stages: Stage[] = stagesByRoute[routeId ?? ''] ?? [];
  const [idx, setIdx] = useState(0);

  if (!trek) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: Colors.danger }}>
        Ruta no encontrada
      </div>
    );
  }

  if (stages.length === 0) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: Colors.text_secondary, padding: 32 }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48 }}>hiking</span>
        <span>No hay etapas disponibles para esta ruta</span>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: Colors.primary, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
          Volver
        </button>
      </div>
    );
  }

  const stage = stages[idx];
  const stageNum = String(idx + 1).padStart(2, '0');
  const weather = getWeatherProfile(trek);
  const w = weather.seasons[weather.currentSeason];
  const peakAlt = stage.profile.length > 0 ? Math.max(...stage.profile.map(p => p[1])) : 0;

  return (
    <div style={styles.container}>
      {/* Hero */}
      <div style={{ ...styles.hero, background: `linear-gradient(135deg, ${Gradients.hero[0]}, ${Colors.primary_container})` }}>
        <div style={styles.heroNav}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
          </button>
        </div>
        <div style={styles.heroBody}>
          <span style={styles.stageLabel}>ETAPA {stageNum}</span>
          <h1 style={styles.heroTitle}>{stage.name}</h1>
        </div>
      </div>

      <div style={styles.scroll}>
        {/* Weather Card */}
        <section style={{ padding: '20px 24px' }}>
          <div style={styles.weatherCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={styles.weatherLabel}>CLIMA ACTUAL</span>
              <span className="material-symbols-outlined" style={{ fontSize: 20, color: Colors.tertiary_container }}>cloud</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
              <span style={styles.weatherTemp}>{w.tempLow}°C</span>
              <span style={{ fontSize: 13, color: Colors.text_secondary }}>Sensacion {w.tempHigh > 0 ? w.tempLow - 4 : w.tempLow - 8}°C</span>
            </div>
            <p style={{ fontSize: 13, color: Colors.text_secondary, lineHeight: '19px', margin: '8px 0 0' }}>
              {w.wind}. {w.notes}
            </p>
          </div>
        </section>

        {/* Stage Navigation */}
        <section style={{ padding: '0 24px 24px' }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={() => setIdx(i => Math.max(0, i - 1))}
              disabled={idx === 0}
              style={{ ...styles.navBtn, ...styles.navBtnOutline, opacity: idx === 0 ? 0.4 : 1 }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
              ANTERIOR
            </button>
            <button
              onClick={() => setIdx(i => Math.min(stages.length - 1, i + 1))}
              disabled={idx === stages.length - 1}
              style={{ ...styles.navBtn, ...styles.navBtnFilled, opacity: idx === stages.length - 1 ? 0.4 : 1 }}
            >
              SIGUIENTE ETAPA
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
            </button>
          </div>
        </section>

        {/* Terrain Analysis */}
        <section style={{ padding: '0 24px 32px' }}>
          <div style={styles.terrainSection}>
            <h2 style={styles.terrainTitle}>Terrain Analysis</h2>
            <p style={styles.terrainText}>
              {stage.highlight}
            </p>
            {stage.accommodation && (
              <p style={{ ...styles.terrainText, marginTop: 16 }}>
                Alojamiento: {stage.accommodation}. Distancia total de {stage.distanceKm} km con un desnivel positivo de +{stage.elevationGain.toLocaleString()} m y negativo de -{stage.elevationLoss.toLocaleString()} m. Tiempo estimado: {stage.estimatedHours[0]}-{stage.estimatedHours[1]} horas.
              </p>
            )}
          </div>
        </section>

        {/* Elevation Dynamics */}
        {stage.profile.length > 1 && (
          <section style={{ padding: '0 24px 40px' }}>
            <div style={styles.elevCard}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: Colors.text_primary, margin: 0 }}>
                Elevation Dynamics
              </h2>
              <span style={{ fontSize: 11, fontWeight: 700, color: Colors.text_secondary, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginTop: 4 }}>
                ASCENSO TOTAL: +{stage.elevationGain.toLocaleString()} M | COTA MAX: {peakAlt.toLocaleString()} M
              </span>
              <div style={{ marginTop: 16 }}>
                <ElevationBarChart profile={stage.profile} />
              </div>
            </div>
          </section>
        )}

        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}

function ElevationBarChart({ profile }: { profile: Array<[number, number]> }) {
  if (profile.length < 2) return null;

  const W = 320;
  const H = 160;
  const PAD_LEFT = 50;
  const PAD_RIGHT = 10;
  const PAD_TOP = 24;
  const PAD_BOTTOM = 28;
  const plotW = W - PAD_LEFT - PAD_RIGHT;
  const plotH = H - PAD_TOP - PAD_BOTTOM;

  const xs = profile.map(p => p[0]);
  const ys = profile.map(p => p[1]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys) - 50;
  const yMax = Math.max(...ys) + 100;
  const xRange = xMax - xMin || 1;
  const yRange = yMax - yMin || 1;

  const peakIdx = ys.indexOf(Math.max(...ys));

  const toX = (v: number) => PAD_LEFT + ((v - xMin) / xRange) * plotW;
  const toY = (v: number) => PAD_TOP + plotH - ((v - yMin) / yRange) * plotH;

  const barCount = Math.min(profile.length, 20);
  const step = Math.max(1, Math.floor(profile.length / barCount));
  const bars: Array<{ x: number; y: number; h: number; alt: number; dist: number; isPeak: boolean }> = [];
  const barW = (plotW / barCount) * 0.7;

  for (let i = 0; i < profile.length; i += step) {
    const [dist, alt] = profile[i];
    const bx = toX(dist) - barW / 2;
    const by = toY(alt);
    const bh = PAD_TOP + plotH - by;
    bars.push({ x: bx, y: by, h: bh, alt, dist, isPeak: i === peakIdx || Math.abs(i - peakIdx) < step });
  }

  const startAlt = ys[0];
  const maxAlt = Math.max(...ys);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 140, display: 'block' }}>
      {/* Y-axis labels */}
      <text x={PAD_LEFT - 6} y={PAD_TOP + 4} fontSize="9" fill={Colors.text_secondary} textAnchor="end" fontFamily="var(--font-display)" fontWeight="600">
        {maxAlt.toLocaleString()}m
      </text>
      <text x={PAD_LEFT - 6} y={PAD_TOP + plotH + 4} fontSize="9" fill={Colors.text_secondary} textAnchor="end" fontFamily="var(--font-display)" fontWeight="600">
        {Math.round(yMin + 50).toLocaleString()}m
      </text>

      {/* Bars */}
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={barW} height={Math.max(1, b.h)} rx={2}
          fill={b.isPeak ? Colors.tertiary_container : Colors.primary_container} opacity={b.isPeak ? 1 : 0.6} />
      ))}

      {/* Peak label */}
      {bars.map((b, i) => b.isPeak ? (
        <g key={`peak-${i}`}>
          <rect x={b.x - 4} y={b.y - 18} width={barW + 8} height={14} rx={3} fill={Colors.tertiary_container} />
          <text x={b.x + barW / 2} y={b.y - 8} fontSize="8" fill={Colors.on_primary} textAnchor="middle" fontWeight="700">Peak</text>
        </g>
      ) : null)}

      {/* X-axis labels */}
      <text x={PAD_LEFT} y={H - 6} fontSize="9" fill={Colors.text_secondary} textAnchor="start">0 KM</text>
      <text x={PAD_LEFT + plotW / 2} y={H - 6} fontSize="9" fill={Colors.text_secondary} textAnchor="middle">
        {(xMax / 2).toFixed(1)} KM
      </text>
      <text x={PAD_LEFT + plotW} y={H - 6} fontSize="9" fill={Colors.text_secondary} textAnchor="end">
        {xMax.toFixed(1)} KM
      </text>

      {/* Start/Max labels */}
      <g>
        <rect x={PAD_LEFT - 2} y={toY(startAlt) - 20} width={40} height={16} rx={4} fill={Colors.surface_subtle} />
        <text x={PAD_LEFT + 18} y={toY(startAlt) - 9} fontSize="8" fill={Colors.text_primary} textAnchor="middle" fontWeight="700" fontFamily="var(--font-display)">
          {startAlt.toLocaleString()}m
        </text>
        <text x={PAD_LEFT - 2} y={toY(startAlt) - 24} fontSize="7" fill={Colors.text_secondary} textAnchor="start" fontWeight="600" textTransform="uppercase">START</text>
      </g>

      <g>
        <rect x={toX(xs[peakIdx]) - 2} y={toY(maxAlt) - 20} width={44} height={16} rx={4} fill={Colors.surface_subtle} />
        <text x={toX(xs[peakIdx]) + 20} y={toY(maxAlt) - 9} fontSize="8" fill={Colors.text_primary} textAnchor="middle" fontWeight="700" fontFamily="var(--font-display)">
          {maxAlt.toLocaleString()}m
        </text>
        <text x={toX(xs[peakIdx]) - 2} y={toY(maxAlt) - 24} fontSize="7" fill={Colors.text_secondary} textAnchor="start" fontWeight="600" textTransform="uppercase">MAX</text>
      </g>
    </svg>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', background: Colors.canvas },
  hero: { flexShrink: 0, paddingBottom: 24 },
  heroNav: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 16px', paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12, border: 'none', cursor: 'pointer',
    background: 'rgba(255,255,255,0.12)', color: Colors.on_primary,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  heroBody: { padding: '16px 24px 0' },
  stageLabel: {
    fontSize: 11, fontWeight: 700, letterSpacing: '0.12em',
    color: Colors.tertiary_container, textTransform: 'uppercase' as const,
    display: 'block', marginBottom: 6,
  },
  heroTitle: {
    fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 700,
    color: Colors.on_primary, letterSpacing: '-0.02em', margin: 0, lineHeight: 1.1,
  },
  scroll: { flex: 1, overflowY: 'auto' as const },

  weatherCard: {
    background: Colors.surface, border: `1px solid ${Colors.border}`,
    borderRadius: 16, padding: 20,
  },
  weatherLabel: {
    fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
    color: Colors.secondary, textTransform: 'uppercase' as const,
  },
  weatherTemp: {
    fontSize: 32, fontWeight: 700, fontFamily: 'var(--font-display)',
    color: Colors.text_primary, lineHeight: 1,
  },

  navBtn: {
    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    padding: '14px 0', borderRadius: 12, cursor: 'pointer',
    fontSize: 12, fontWeight: 700, letterSpacing: '0.04em',
    fontFamily: 'var(--font-body)',
  },
  navBtnOutline: {
    background: Colors.surface, border: `1px solid ${Colors.border}`,
    color: Colors.text_primary,
  },
  navBtnFilled: {
    background: Colors.primary, border: 'none',
    color: Colors.on_primary,
  },

  terrainSection: {
    borderLeft: `4px solid ${Colors.tertiary_container}`,
    paddingLeft: 20,
  },
  terrainTitle: {
    fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
    color: Colors.text_primary, margin: '0 0 12px',
  },
  terrainText: {
    fontSize: 15, color: Colors.text_secondary, lineHeight: '24px', margin: 0,
  },

  elevCard: {
    background: Colors.primary_container, borderRadius: 16, padding: 20,
    display: 'flex', flexDirection: 'column',
  },
};

// Override text colors inside the dark elevation card
(styles.elevCard as any).color = Colors.on_primary;
