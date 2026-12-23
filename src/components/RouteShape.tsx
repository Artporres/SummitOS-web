import type { Stage } from '../types';
import { Colors } from '../theme/colors';
import { formatList } from '../utils/format';

const W = 1000;
/** Below this share of the distance with known altitudes, a profile would mislead */
const MIN_COVERAGE = 0.6;

interface Props {
  stages: Stage[];
  height: number;
  dark?: boolean;
  /** Days to mark */
  highlight?: number[];
}

const hasProfile = (stage: Stage) => stage.profile.length > 1;

function hasEnoughProfile(stages: Stage[]): boolean {
  const total = stages.reduce((sum, s) => sum + s.distanceKm, 0);
  const known = stages.filter(hasProfile).reduce((sum, s) => sum + s.distanceKm, 0);
  return total > 0 && known / total >= MIN_COVERAGE;
}

/**
 * The outline of a route: its altitude profile, or the hours of each stage when most altitudes are unknown.
 * Stages without data are left empty, never interpolated.
 */
export function RouteShape({ stages, height, dark = false, highlight = [] }: Props) {
  const isProfile = hasEnoughProfile(stages);
  if (!isProfile && stages.length < 2) return null;
  const palette = dark
    ? { line: Colors.tertiary_container, fill: Colors.primary_container }
    : { line: Colors.primary, fill: '#E3E9E4' };
  const label = isProfile ? 'Perfil de altitud de la ruta' : 'Horas de marcha de cada etapa';
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} preserveAspectRatio="none" style={{ display: 'block' }}
      role="img" aria-label={highlight.length > 0 ? `${label}, con las etapas ${highlight.join(', ')} marcadas` : label}>
      {isProfile
        ? <Profile stages={stages} height={height} highlight={highlight} {...palette} />
        : <Bars stages={stages} height={height} highlight={highlight} fill={dark ? '#3A5443' : '#B9C6BD'} />}
    </svg>
  );
}

function Profile({ stages, height, highlight, line, fill }: { stages: Stage[]; height: number; highlight: number[]; line: string; fill: string }) {
  const altitudes = stages.flatMap((s) => s.profile.map(([, m]) => m));
  const low = Math.min(...altitudes);
  const range = Math.max(...altitudes) - low || 1;
  const total = stages.reduce((sum, s) => sum + s.distanceKm, 0);
  const y = (m: number) => 4 + (height - 14) * (1 - (m - low) / range);

  const shapes = stages.map((stage, i) => {
    const from = stages.slice(0, i).reduce((sum, s) => sum + s.distanceKm, 0);
    const points = stage.profile.map(([km, m]) => `${(((from + km) / total) * W).toFixed(1)},${y(m).toFixed(1)}`);
    const x0 = (from / total) * W;
    const x1 = ((from + stage.distanceKm) / total) * W;
    return { stage, x0, x1, points };
  }).filter((s) => hasProfile(s.stage));

  return (
    <>
      {shapes.map(({ stage, x0, x1, points }) => {
        const marked = highlight.includes(stage.day);
        return (
          <g key={stage.day}>
            <path d={`M${x0},${height} L${points.join(' L')} L${x1},${height} Z`} fill={marked ? '#F3CDB6' : fill} />
            <path d={`M${points.join(' L')}`} fill="none" stroke={marked ? Colors.tertiary_container : line} strokeWidth={marked ? 3 : 2}
              strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        );
      })}
    </>
  );
}

function Bars({ stages, height, highlight, fill }: { stages: Stage[]; height: number; highlight: number[]; fill: string }) {
  const hours = stages.map((s) => (s.estimatedHours[0] + s.estimatedHours[1]) / 2);
  const max = Math.max(...hours);
  const step = W / stages.length;
  const gap = Math.min(12, step * 0.2);
  return (
    <>
      {stages.map((stage, i) => {
        const h = (hours[i] / max) * (height - 8);
        return (
          <rect key={stage.day} x={i * step + gap / 2} y={height - h} width={step - gap} height={h}
            fill={highlight.includes(stage.day) ? Colors.tertiary_container : fill} />
        );
      })}
    </>
  );
}

/** Tells the reader which of the two drawings this is and what is missing */
export function shapeCaption(stages: Stage[]): string | null {
  if (!hasEnoughProfile(stages)) return stages.length < 2 ? null : 'Horas de marcha de cada etapa. No hay altitudes suficientes para dibujar el perfil.';
  const missing = stages.filter((s) => !hasProfile(s)).map((s) => String(s.day));
  if (missing.length === 0) return null;
  if (missing.length === 1) return `El dibujo no incluye la etapa ${missing[0]}: no tenemos sus altitudes.`;
  const which = missing.length <= 4 ? `las etapas ${formatList(missing)}` : `${missing.length} de las ${stages.length} etapas`;
  return `El dibujo no incluye ${which}: no tenemos sus altitudes.`;
}
