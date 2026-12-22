import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { getWeatherProfile } from '../data/weatherProfiles';
import { Colors } from '../theme/colors';
import { Gradients } from '../theme/theme';
import { Stage } from '../types';

const formatMeters = (m: number | null) => (m === null ? 'sin dato' : `${m.toLocaleString('es-ES')} m`);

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
              <span style={styles.weatherLabel}>CLIMA TÍPICO · {weather.currentSeason.toUpperCase()}</span>
              <span className="material-symbols-outlined" style={{ fontSize: 20, color: Colors.tertiary_container }}>cloud</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
              <span style={styles.weatherTemp}>{w.tempLow}°C a {w.tempHigh}°C</span>
            </div>
            <p style={{ fontSize: 13, color: Colors.text_secondary, lineHeight: '19px', margin: '8px 0 0' }}>
              {w.wind}. {w.notes} Estimación por zona y estación, no es una previsión.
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
                Alojamiento: {stage.accommodation}. Distancia: {stage.distanceKm.toLocaleString('es-ES')} km. Subida: {formatMeters(stage.elevationGain)}. Bajada: {formatMeters(stage.elevationLoss)}. Tiempo estimado: {stage.estimatedHours[0]}-{stage.estimatedHours[1]} horas.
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
                ASCENSO: {formatMeters(stage.elevationGain)} | COTA MAX: {peakAlt.toLocaleString()} M
              </span>
              <div style={{ marginTop: 16 }}>
                <ElevationBarChart profile={stage.profile} />
              </div>
              <span style={{ fontSize: 12, color: Colors.text_secondary, marginTop: 8 }}>
                Perfil esquemático entre puntos conocidos: no recoge todos los repechos.
              </span>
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
  const H = 180;
  const PAD_LEFT = 48;
  const PAD_RIGHT = 12;
  const PAD_TOP = 30;
  const PAD_BOTTOM = 24;
  const plotW = W - PAD_LEFT - PAD_RIGHT;
  const plotH = H - PAD_TOP - PAD_BOTTOM;

  const xs = profile.map(p => p[0]);
  const ys = profile.map(p => p[1]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const minAlt = Math.min(...ys);
  const maxAlt = Math.max(...ys);
  const yMin = minAlt - (maxAlt - minAlt) * 0.1 - 20;
  const yMax = maxAlt + (maxAlt - minAlt) * 0.15 + 20;
  const xRange = xMax - xMin || 1;
  const yRange = yMax - yMin || 1;

  const peakIdx = ys.indexOf(maxAlt);
  const startAlt = ys[0];
  const endAlt = ys[ys.length - 1];

  const toX = (v: number) => PAD_LEFT + ((v - xMin) / xRange) * plotW;
  const toY = (v: number) => PAD_TOP + plotH - ((v - yMin) / yRange) * plotH;

  const linePath = profile.map((p, i) =>
    `${i === 0 ? 'M' : 'L'}${toX(p[0]).toFixed(1)},${toY(p[1]).toFixed(1)}`
  ).join(' ');

  const baseY = PAD_TOP + plotH;
  const areaPath = `${linePath} L${toX(xs[xs.length - 1]).toFixed(1)},${baseY} L${toX(xs[0]).toFixed(1)},${baseY} Z`;

  const gridLines = 3;
  const gridYs = Array.from({ length: gridLines }, (_, i) =>
    yMin + ((yMax - yMin) / (gridLines + 1)) * (i + 1)
  );

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 160, display: 'block' }}>
      <defs>
        <linearGradient id="elAreaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={Colors.primary} stopOpacity="0.35" />
          <stop offset="70%" stopColor={Colors.primary} stopOpacity="0.08" />
          <stop offset="100%" stopColor={Colors.primary} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {gridYs.map((gv, i) => (
        <g key={i}>
          <line x1={PAD_LEFT} y1={toY(gv)} x2={PAD_LEFT + plotW} y2={toY(gv)}
            stroke={Colors.outline_variant} strokeWidth="0.5" strokeDasharray="3,3" opacity="0.4" />
          <text x={PAD_LEFT - 6} y={toY(gv) + 3} fontSize="8" fill={Colors.text_secondary} textAnchor="end">
            {Math.round(gv).toLocaleString()}
          </text>
        </g>
      ))}

      {/* Area fill */}
      <path d={areaPath} fill="url(#elAreaFill)" />

      {/* Profile line */}
      <path d={linePath} fill="none" stroke={Colors.primary} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

      {/* Start point */}
      <circle cx={toX(xs[0])} cy={toY(startAlt)} r="3.5" fill={Colors.surface} stroke={Colors.primary} strokeWidth="2" />
      <text x={toX(xs[0]) + 8} y={toY(startAlt) - 8} fontSize="8" fill={Colors.text_secondary} fontWeight="600">
        START
      </text>
      <text x={toX(xs[0]) + 8} y={toY(startAlt) + 2} fontSize="9" fill={Colors.text_primary} fontWeight="700" fontFamily="var(--font-display)">
        {startAlt.toLocaleString()}m
      </text>

      {/* Peak point */}
      <circle cx={toX(xs[peakIdx])} cy={toY(maxAlt)} r="4" fill={Colors.tertiary_container} stroke={Colors.surface} strokeWidth="2" />
      <rect x={toX(xs[peakIdx]) - 20} y={toY(maxAlt) - 22} width={40} height={16} rx={4} fill={Colors.tertiary_container} />
      <text x={toX(xs[peakIdx])} y={toY(maxAlt) - 11} fontSize="8" fill={Colors.on_primary} textAnchor="middle" fontWeight="700">
        {maxAlt.toLocaleString()}m
      </text>

      {/* End point */}
      <circle cx={toX(xs[xs.length - 1])} cy={toY(endAlt)} r="3.5" fill={Colors.surface} stroke={Colors.secondary} strokeWidth="2" />
      <text x={toX(xs[xs.length - 1]) - 8} y={toY(endAlt) - 8} fontSize="8" fill={Colors.text_secondary} textAnchor="end" fontWeight="600">
        END
      </text>
      <text x={toX(xs[xs.length - 1]) - 8} y={toY(endAlt) + 2} fontSize="9" fill={Colors.text_primary} textAnchor="end" fontWeight="700" fontFamily="var(--font-display)">
        {endAlt.toLocaleString()}m
      </text>

      {/* X-axis labels */}
      <text x={PAD_LEFT} y={H - 4} fontSize="8" fill={Colors.text_secondary} textAnchor="start">0 KM</text>
      <text x={PAD_LEFT + plotW / 2} y={H - 4} fontSize="8" fill={Colors.text_secondary} textAnchor="middle">
        {(xMax / 2).toFixed(1)} KM
      </text>
      <text x={PAD_LEFT + plotW} y={H - 4} fontSize="8" fill={Colors.text_secondary} textAnchor="end">
        {xMax.toFixed(1)} KM
      </text>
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
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16, padding: 20,
    display: 'flex', flexDirection: 'column',
  },
};

// Override text colors inside the dark elevation card
(styles.elevCard as any).color = Colors.on_primary;
