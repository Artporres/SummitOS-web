import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { Colors } from '../theme/colors';
import { Gradients } from '../theme/theme';
import { useUserProfileStore } from '../store/userProfileStore';
import { Stage } from '../types';

export default function StageViewScreen() {
  const { routeId } = useParams<{ routeId: string }>();
  const navigate = useNavigate();
  const trek = routes.find((r) => r.id === routeId);
  const stages: Stage[] = stagesByRoute[routeId ?? ''] ?? [];
  const { activeRoute, startRoute, advanceDay, previousDay, endRoute } = useUserProfileStore();

  const isThisRouteActive = activeRoute?.routeId === routeId;
  const enRuta = isThisRouteActive;
  const currentDay = isThisRouteActive ? activeRoute!.currentDay : 1;

  if (!trek) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: Colors.danger }}>
        Ruta no encontrada
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Hero */}
      <div style={{
        ...styles.hero,
        background: `linear-gradient(to bottom, ${
          enRuta ? Gradients.enRuta.join(', ') : Gradients.hero.join(', ')
        })`,
      }}>
        <div style={styles.heroNav}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>←</button>
          <button
            onClick={() => enRuta ? endRoute() : startRoute(routeId!)}
            style={{
              ...styles.enRutaBtn,
              background: enRuta ? `${Colors.success}20` : 'rgba(255,255,255,0.15)',
              color: enRuta ? Colors.success : Colors.on_primary,
            }}
          >
            {enRuta ? '🏃 Terminar ruta' : '🏃 Iniciar ruta'}
          </button>
        </div>
        <div style={styles.heroBody}>
          <div style={{
            ...styles.heroLabel,
            color: enRuta ? Colors.success : Colors.tertiary_container,
          }}>
            {enRuta ? `🏃 EN RUTA · DIA ${currentDay} de ${stages.length}` : 'ETAPAS DIA A DIA'}
          </div>
          <h1 style={styles.heroTitle}>{trek.name}</h1>
          <div style={styles.heroSub}>🗓 {trek.durationDays} dias · {stages.length} etapas</div>
        </div>
      </div>

      <div style={styles.scroll}>
        {/* Summary bar */}
        {stages.length > 0 && !enRuta && <SummaryBar stages={stages} />}

        {/* Day navigation (en ruta) */}
        {enRuta && stages.length > 1 && (
          <div style={styles.dayNav}>
            <button
              onClick={() => previousDay()}
              disabled={currentDay <= 1}
              style={{ ...styles.dayNavBtn, opacity: currentDay <= 1 ? 0.3 : 1 }}
            >
              ← Dia anterior
            </button>
            <div style={styles.dayNavCenter}>
              <div style={styles.dayNavDay}>Dia {currentDay}</div>
              <div style={styles.dayNavTotal}>de {stages.length}</div>
            </div>
            <button
              onClick={() => advanceDay(stages.length)}
              disabled={currentDay >= stages.length}
              style={{ ...styles.dayNavBtn, opacity: currentDay >= stages.length ? 0.3 : 1 }}
            >
              Dia siguiente →
            </button>
          </div>
        )}

        {/* Stage list */}
        <div style={styles.stageList}>
          {stages.length === 0 ? (
            <div style={styles.emptyBox}>No hay etapas disponibles para esta ruta</div>
          ) : (
            stages.map((s, i) => (
              <StageCard
                key={s.day}
                stage={s}
                isLast={i === stages.length - 1}
                isActive={s.day === currentDay}
                enRuta={enRuta}
              />
            ))
          )}
        </div>
        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}

function SummaryBar({ stages }: { stages: Stage[] }) {
  const totalDist = stages.reduce((s, d) => s + d.distanceKm, 0);
  const totalGain = stages.reduce((s, d) => s + d.elevationGain, 0);
  const totalLoss = stages.reduce((s, d) => s + d.elevationLoss, 0);
  const totalHoursLow = stages.reduce((s, d) => s + d.estimatedHours[0], 0);
  const totalHoursHigh = stages.reduce((s, d) => s + d.estimatedHours[1], 0);

  return (
    <div style={styles.summaryBar}>
      <SummaryItem icon="📏" label="Total" value={`${totalDist} km`} />
      <SummaryItem icon="📈" label="Ganancia" value={`+${totalGain.toLocaleString('es-ES')} m`} />
      <SummaryItem icon="📉" label="Perdida" value={`-${totalLoss.toLocaleString('es-ES')} m`} />
      <SummaryItem icon="⏱" label="Horas" value={`${totalHoursLow}-${totalHoursHigh} h`} />
    </div>
  );
}

function SummaryItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div style={{ textAlign: 'center' as const }}>
      <div style={{ fontSize: 16 }}>{icon}</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: Colors.on_background, fontFamily: 'var(--font-display)' }}>{value}</div>
      <div style={{ fontSize: 10, color: Colors.on_surface_variant, textTransform: 'uppercase' as const, letterSpacing: 0.3 }}>{label}</div>
    </div>
  );
}

function StageCard({ stage, isLast, isActive, enRuta }: {
  stage: Stage; isLast: boolean; isActive: boolean; enRuta: boolean;
}) {
  const [expanded, setExpanded] = useState(isActive && enRuta);
  const cardBg = isActive && enRuta ? `${Colors.primary}08` : Colors.surface_container_lowest;

  return (
    <div style={{ display: 'flex', marginBottom: isLast ? 0 : 16, position: 'relative' }}>
      {/* Timeline line */}
      {!isLast && (
        <div style={{
          position: 'absolute', left: 17, top: 36, bottom: -12, width: 2,
          background: Colors.outline_variant, opacity: 0.5,
        }} />
      )}

      {/* Day dot */}
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginTop: 10, marginRight: 10, flexShrink: 0, zIndex: 1,
        background: isActive && enRuta ? Colors.primary : Colors.surface_container_lowest,
        boxShadow: '0 2px 8px rgba(25,28,28,0.04)',
      }}>
        <span style={{
          fontSize: 12, fontWeight: 800, fontFamily: 'var(--font-display)',
          color: isActive && enRuta ? Colors.on_primary : Colors.primary,
        }}>
          {stage.day}
        </span>
      </div>

      {/* Card */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          flex: 1, borderRadius: 10, padding: 16, cursor: 'pointer',
          background: cardBg,
        }}
      >
        {isActive && enRuta && (
          <div style={{
            display: 'inline-block', background: `${Colors.primary}20`,
            borderRadius: 4, padding: '3px 8px', marginBottom: 8,
            fontSize: 11, color: Colors.primary, fontWeight: 700,
          }}>
            📍 Etapa actual
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 10 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: Colors.on_background, marginBottom: 4, fontFamily: 'var(--font-display)' }}>
              {stage.name}
            </div>
            <div style={{ fontSize: 12, color: Colors.on_surface_variant, lineHeight: '16px' }}>
              ✨ {stage.highlight}
            </div>
          </div>
          <span style={{ fontSize: 10, color: Colors.textDim, marginTop: 4 }}>{expanded ? '▲' : '▼'}</span>
        </div>

        {/* Stat pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <StatPill icon="📏" label={`${stage.distanceKm} km`} />
          <StatPill icon="📈" label={`+${stage.elevationGain} m`} />
          {stage.elevationLoss > 0 && <StatPill icon="📉" label={`-${stage.elevationLoss} m`} />}
          <StatPill icon="⏱" label={`${stage.estimatedHours[0]}-${stage.estimatedHours[1]} h`} />
        </div>

        {/* Expanded content */}
        {expanded && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Elevation chart */}
            {stage.profile.length > 1 && (
              <div style={{ borderRadius: 8, overflow: 'hidden', background: Colors.surface_container_low, paddingTop: 4 }}>
                <ElevationMiniChart profile={stage.profile} />
              </div>
            )}

            {/* Accommodation */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: Colors.surface_container_low, borderRadius: 8, padding: 10,
            }}>
              <span style={{ fontSize: 16 }}>🏕</span>
              <span style={{ fontSize: 12, color: Colors.on_surface_variant, flex: 1 }}>{stage.accommodation}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatPill({ icon, label }: { icon: string; label: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 4,
      background: Colors.surface_variant, borderRadius: 2,
      padding: '4px 8px',
    }}>
      <span style={{ fontSize: 11 }}>{icon}</span>
      <span style={{ fontSize: 12, color: Colors.on_background, fontWeight: 600 }}>{label}</span>
    </div>
  );
}

function ElevationMiniChart({ profile }: { profile: Array<[number, number]> }) {
  if (profile.length < 2) return null;

  const W = 300;
  const H = 80;
  const PAD = 4;
  const plotW = W - PAD * 2;
  const plotH = H - PAD * 2;

  const xs = profile.map(p => p[0]);
  const ys = profile.map(p => p[1]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys) - 50;
  const yMax = Math.max(...ys) + 50;
  const xRange = xMax - xMin || 1;
  const yRange = yMax - yMin || 1;

  const toX = (v: number) => PAD + ((v - xMin) / xRange) * plotW;
  const toY = (v: number) => PAD + plotH - ((v - yMin) / yRange) * plotH;

  const linePath = profile.map((p, i) =>
    `${i === 0 ? 'M' : 'L'}${toX(p[0]).toFixed(1)},${toY(p[1]).toFixed(1)}`
  ).join(' ');

  const areaPath = `${linePath} L${toX(xs[xs.length - 1]).toFixed(1)},${(H - PAD).toFixed(1)} L${toX(xs[0]).toFixed(1)},${(H - PAD).toFixed(1)} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 60, display: 'block' }}>
      <defs>
        <linearGradient id="elFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={Colors.primary} stopOpacity="0.3" />
          <stop offset="100%" stopColor={Colors.primary} stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#elFill)" />
      <path d={linePath} fill="none" stroke={Colors.primary} strokeWidth="2" />
      {/* Start and end altitude labels */}
      <text x={toX(xs[0])} y={toY(ys[0]) - 4} fontSize="8" fill={Colors.on_surface_variant} textAnchor="start">
        {ys[0].toLocaleString()} m
      </text>
      <text x={toX(xs[xs.length - 1])} y={toY(ys[ys.length - 1]) - 4} fontSize="8" fill={Colors.on_surface_variant} textAnchor="end">
        {ys[ys.length - 1].toLocaleString()} m
      </text>
    </svg>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', background: Colors.surface },
  hero: { padding: '0 0 24px', flexShrink: 0 },
  heroNav: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 16px', paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: '50%', border: 'none', cursor: 'pointer',
    background: 'rgba(255,255,255,0.15)', color: Colors.on_primary, fontSize: 18,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  enRutaBtn: {
    padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
    fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-body)',
  },
  heroBody: { padding: '16px 20px 0' },
  heroLabel: {
    fontSize: 11, fontWeight: 700, letterSpacing: 1.5, marginBottom: 6,
  },
  heroTitle: {
    fontSize: 26, fontFamily: 'var(--font-display)', fontWeight: 800,
    color: Colors.on_primary, letterSpacing: -0.5, margin: '0 0 6px',
  },
  heroSub: { fontSize: 13, color: Colors.on_primary, opacity: 0.75 },
  scroll: { flex: 1, overflowY: 'auto' as const },
  summaryBar: {
    display: 'flex', justifyContent: 'space-around', margin: '16px 16px 0',
    background: Colors.surface_container_lowest, borderRadius: 10, padding: 16,
  },
  dayNav: {
    display: 'flex', alignItems: 'center', margin: '16px 16px 0',
    background: Colors.surface_container_lowest, borderRadius: 10, padding: 16,
  },
  dayNavBtn: {
    flex: 1, border: 'none', background: 'transparent', cursor: 'pointer',
    fontSize: 13, color: Colors.primary, fontWeight: 600, textAlign: 'center' as const,
    fontFamily: 'var(--font-body)',
  },
  dayNavCenter: { flex: 1, textAlign: 'center' as const },
  dayNavDay: { fontSize: 16, fontWeight: 800, color: Colors.on_background, fontFamily: 'var(--font-display)' },
  dayNavTotal: { fontSize: 11, color: Colors.on_surface_variant },
  stageList: { margin: '16px 16px 0' },
  emptyBox: {
    background: Colors.surface_container_lowest, borderRadius: 10,
    padding: 32, textAlign: 'center' as const, color: Colors.on_surface_variant, fontSize: 14,
  },
};
