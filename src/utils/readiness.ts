import { formatMeters } from './format';
import {
  MountainProfile, ReadinessBlock, ReadinessItem, ReadinessLevel, RouteReadiness, TrekRoute, WeekBlock,
} from '../types';
import { stagesByRoute } from '../data/stages';
import {
  AUTONOMY_OPTIONS, CONSECUTIVE_OPTIONS, EQUIPMENT_OPTIONS, GAIN_OPTIONS, NAVIGATION_OPTIONS,
  OUTING_OPTIONS, SLEPT_ALTITUDE_OPTIONS, TERRAIN_OPTIONS, exceedsGain, exceedsHours, optionLabel,
} from './profileQuestions';

export const READY_SCORE = 70;
const ORANGE = 45;

export function levelFor(score: number): ReadinessLevel {
  return score >= READY_SCORE ? 'green' : score >= ORANGE ? 'orange' : 'red';
}


// ── What the route demands ──────────────────────────────────────────────────

/** Gain and hours of the hardest day. The daily average only fills in when no stage has the figure. */
function hardestDay(route: TrekRoute) {
  const stages = stagesByRoute[route.id] ?? [];
  const averageGain = route.elevationGain / route.durationDays;
  const averageHours = route.totalDistance / route.durationDays / 4 + averageGain / 500;
  return {
    gain: Math.max(averageGain, ...stages.map((s) => s.elevationGain ?? 0)),
    hours: stages.length > 0
      ? Math.max(...stages.map((s) => (s.estimatedHours[0] + s.estimatedHours[1]) / 2))
      : averageHours,
  };
}

export function routeDemands(route: TrekRoute) {
  const hardest = hardestDay(route);
  const { equipment, navigation, remote } = route.requirements;
  const isGlacier = equipment === 2;

  const autonomy = (route.technicalDifficulty >= 3 ? 2 : route.technicalDifficulty === 2 ? 1 : 0) + (remote ? 1 : 0);

  return {
    trainingDays: route.physicalDifficulty,
    hardestGain: hardest.gain,
    hardestHours: hardest.hours,
    dailyGain: Math.round(hardest.gain / 50) * 50,
    dailyHours: Math.max(2, Math.round(hardest.hours)),
    // Fatigue from back-to-back days is already evident by day five.
    consecutiveDays: Math.min(5, route.durationDays),
    terrain: isGlacier ? 3 : route.technicalDifficulty >= 3 ? 2 : route.technicalDifficulty === 2 ? 1 : 0,
    navigation,
    equipment,
    autonomy: Math.min(2, autonomy),
    // Below 3,000 m altitude is not a limiting factor for a healthy hiker.
    sleptAltitude: route.maxAltitude < 3000 ? null : route.maxAltitude - 1000,
  };
}

type Demands = ReturnType<typeof routeDemands>;

// ── Physical condition: weighted average, capped near the weakest item ──

const PHYSICAL_WEIGHTS: Record<string, number> = {
  gain: 0.30, outing: 0.25, training: 0.20, consecutive: 0.15, pack: 0.10,
};

const MAX_OFFSET = 25;

const ratioScore = (yours: number, required: number) =>
  Math.round(Math.min(1, yours / Math.max(1, required)) * 100);

/** A day clearly beyond anything the person has done never counts as ready */
const capIf = (exceeds: boolean, score: number) => (exceeds ? Math.min(score, READY_SCORE - 5) : score);

function packScore(ratio: number): number {
  if (ratio <= 0.20) return 100;
  if (ratio <= 0.25) return 75;
  if (ratio <= 0.30) return 50;
  return 25;
}

function evaluatePhysical(p: MountainProfile, route: TrekRoute, d: Demands): ReadinessBlock {
  const packRatio = p.packWeightKg / p.weightKg;
  const gainExceeds = exceedsGain(p, d.hardestGain);
  const hoursExceed = exceedsHours(p, d.hardestHours);
  const items: ReadinessItem[] = [
    {
      id: 'gain', label: 'Desnivel en un día', score: capIf(gainExceeds, ratioScore(p.maxDailyGainM, d.dailyGain)),
      yours: optionLabel(GAIN_OPTIONS, p.maxDailyGainM), required: `${formatMeters(d.dailyGain)} en su día más duro`,
      action: `Haz salidas de forma progresiva hasta completar ${formatMeters(d.dailyGain)} de subida en un día.`,
    },
    {
      id: 'outing', label: 'Salida más larga', score: capIf(hoursExceed, ratioScore(p.longestOutingHours, d.dailyHours)),
      yours: optionLabel(OUTING_OPTIONS, p.longestOutingHours), required: `Unas ${d.dailyHours} h en su día más largo`,
      action: `Alarga poco a poco tus salidas largas hasta acercarte a ${d.dailyHours} h caminando.`,
    },
    {
      id: 'training', label: 'Actividad semanal', score: ratioScore(p.trainingDaysPerWeek, d.trainingDays),
      yours: `${p.trainingDaysPerWeek} días`, required: `${d.trainingDays} días`,
      action: `Sube a ${d.trainingDays} días de actividad por semana.`,
    },
    {
      id: 'pack', label: 'Peso de la mochila', score: packScore(packRatio),
      yours: `${Math.round(packRatio * 100)}% de tu peso`, required: 'Hasta el 20%',
      action: `Aligera la mochila hasta unos ${Math.round(p.weightKg * 0.2)} kg.`,
    },
  ];
  if (d.consecutiveDays > 1) {
    items.push({
      id: 'consecutive', label: 'Días seguidos con mochila',
      // Never having done it counts as one day, so a first short trek stays within reach.
      score: ratioScore(Math.max(1, p.consecutiveDays), d.consecutiveDays),
      yours: optionLabel(CONSECUTIVE_OPTIONS, p.consecutiveDays), required: `${d.consecutiveDays} días${route.durationDays > 5 ? ' o más' : ''}`,
      action: `Encadena ${Math.min(3, d.consecutiveDays)} días de marcha con mochila antes de la ruta.`,
    });
  }

  const totalWeight = items.reduce((sum, i) => sum + PHYSICAL_WEIGHTS[i.id], 0);
  const average = Math.round(items.reduce((sum, i) => sum + i.score * PHYSICAL_WEIGHTS[i.id], 0) / totalWeight);
  // Strengths offset a weak spot only partially, so one serious gap still shows in the result.
  const offset = Math.min(average, Math.min(...items.map((i) => i.score)) + MAX_OFFSET);
  const score = capIf(gainExceeds || hoursExceed, offset);
  return { score, level: levelFor(score), items };
}

// ── Technical experience: the weakest skill decides ─────────────────────────

function altitudeScore(p: MountainProfile, route: TrekRoute, required: number): number {
  const gap = required - p.sleptAltitudeM;
  let score = gap <= 0 ? 100 : gap <= 500 ? 80 : gap <= 1000 ? 60 : gap <= 1500 ? 45 : 20;
  if (route.maxAltitude < 3500) score = Math.max(score, 60);
  if (p.altitudeSymptoms === 'mild') score -= 10;
  if (p.altitudeSymptoms === 'severe') score = Math.min(score, 40);
  return score;
}

/** A guide required only for the summits does not make it mandatory for the whole route */
export const isGuideMandatory = (route: TrekRoute) =>
  route.permitsRequired.some((p) => /guía.*obligatori/i.test(p) && !/para cumbres/i.test(p));

const GUIDE_SOLVES = ['navigation', 'autonomy'];

function evaluateTechnical(p: MountainProfile, route: TrekRoute, d: Demands): ReadinessBlock {
  const terrainGap = d.terrain - p.terrain;
  const equipmentGap = d.equipment - p.equipment;
  // A guide covers navigation and decision-making, so a gap there never rules the route out.
  const guidedScore = (gap: number) => (gap <= 0 ? 100 : gap === 1 ? 60 : 45);

  const guideAction = isGuideMandatory(route) ? 'Reserva un guía: en esta ruta es obligatorio.' : null;

  const items: ReadinessItem[] = [
    {
      id: 'terrain', label: 'Terreno', score: terrainGap <= 0 ? 100 : terrainGap === 1 ? 55 : 20,
      yours: optionLabel(TERRAIN_OPTIONS, p.terrain), required: TERRAIN_OPTIONS[d.terrain].label,
      action: `Gana experiencia en terreno de tipo "${TERRAIN_OPTIONS[d.terrain].label.toLowerCase()}" en una ruta corta y acompañado.`,
    },
    {
      id: 'navigation', label: 'Navegación', score: guidedScore(d.navigation - p.navigation),
      yours: optionLabel(NAVIGATION_OPTIONS, p.navigation), required: NAVIGATION_OPTIONS[d.navigation].label,
      action: guideAction ?? (d.navigation === 2
        ? 'Ve con guía o aprende a orientarte con mapa y brújula sin visibilidad.'
        : 'Ve con guía o practica a seguir un track GPS en rutas conocidas.'),
    },
    {
      id: 'equipment', label: 'Material técnico',
      score: equipmentGap <= 0 ? 100 : equipmentGap === 1 ? (d.equipment === 2 ? 50 : 40) : 20,
      yours: optionLabel(EQUIPMENT_OPTIONS, p.equipment), required: EQUIPMENT_OPTIONS[d.equipment].label,
      action: d.equipment === 2
        ? 'Haz un curso de progresión en glaciar y ve con guía de alta montaña.'
        : 'Haz un curso de crampones, piolet y autodetención.',
    },
    {
      id: 'autonomy', label: 'Autonomía', score: guidedScore(d.autonomy - p.autonomy),
      yours: optionLabel(AUTONOMY_OPTIONS, p.autonomy), required: AUTONOMY_OPTIONS[d.autonomy].label,
      action: guideAction ?? 'Haz esta ruta con guía o con alguien que ya tenga experiencia en este terreno.',
    },
  ];

  if (d.sleptAltitude !== null) {
    items.push({
      id: 'altitude', label: 'Altitud', score: altitudeScore(p, route, d.sleptAltitude),
      yours: optionLabel(SLEPT_ALTITUDE_OPTIONS, p.sleptAltitudeM), required: `Dormir cerca de ${formatMeters(Math.round(d.sleptAltitude / 100) * 100)}`,
      action: p.altitudeSymptoms === 'severe'
        ? 'Consulta con un médico especializado en montaña antes de volver a subir en altitud.'
        : 'Reserva días de aclimatación y duerme antes a una altitud intermedia.',
    });
  }

  const score = Math.min(...items.map((i) => i.score));
  return { score, level: levelFor(score), items };
}

// ── Verdict ─────────────────────────────────────────────────────────────────

function buildVerdict(physical: ReadinessBlock, technical: ReadinessBlock): string {
  const p = physical.level;
  const t = technical.level;
  if (p === 'green' && t === 'green') return 'Preparado para esta ruta';
  if (p === 'red' && t === 'red') return 'Todavía no: te falta forma física y experiencia';
  if (t === 'red') return 'Todavía no: te falta experiencia técnica';
  if (p === 'red') return 'Todavía no: te falta forma física';

  const weak = technical.items.filter((i) => i.score < READY_SCORE);
  const guideIsEnough = weak.length > 0 && weak.every((i) => GUIDE_SOLVES.includes(i.id));
  if (p === 'green') return guideIsEnough ? 'Físicamente listo: ve con guía' : 'Físicamente listo, refuerza la parte técnica';
  if (t === 'green') return 'Técnicamente listo, mejora la forma física';
  return 'Cerca: refuerza forma física y técnica';
}

export function evaluateReadiness(profile: MountainProfile, route: TrekRoute): RouteReadiness {
  const demands = routeDemands(route);
  const physical = evaluatePhysical(profile, route, demands);
  const technical = evaluateTechnical(profile, route, demands);
  const score = Math.min(physical.score, technical.score);

  return {
    score,
    level: levelFor(score),
    verdict: buildVerdict(physical, technical),
    physical,
    technical,
    plan: buildPlan(physical.score, route, profile, demands),
  };
}

// ── Training plan ───────────────────────────────────────────────────────────

function buildPlan(physicalScore: number, route: TrekRoute, profile: MountainProfile, d: Demands): WeekBlock[] {
  const totalWeeks = physicalScore < ORANGE ? 12 : physicalScore < READY_SCORE ? 10 : 8;
  const w1End = Math.round(totalWeeks * 0.35);
  const w2End = Math.round(totalWeeks * 0.70);
  const isHard = route.physicalDifficulty >= 4;
  const gainAt = (share: number) => formatMeters(Math.max(200, Math.round((d.dailyGain * share) / 50) * 50));
  const recovery = profile.age >= 50 ? ' Deja 48 h entre sesiones intensas.' : '';

  return [
    {
      weekRange: `Semanas 1-${w1End}`,
      phase: 'Base',
      fuerza: isHard
        ? '3 veces/semana. Sentadillas, peso muerto, zancadas y subidas a cajón con carga progresiva'
        : '2 veces/semana. Sentadillas, bisagra de cadera, plancha y core',
      cardio: '3 veces/semana. 45-60 min a ritmo cómodo, en el que puedas hablar',
      desnivel: `1 salida/semana con mochila ligera y ${gainAt(0.5)} de subida`,
      nota: `Prioriza la constancia, sin intensidad alta todavía.${recovery}`,
    },
    {
      weekRange: `Semanas ${w1End + 1}-${w2End}`,
      phase: 'Desarrollo',
      fuerza: isHard
        ? '3 veces/semana. Subidas a cajón con mochila, zancadas búlgaras y bajadas lentas de escalón'
        : '2-3 veces/semana. Ejercicios a una pierna y bajadas lentas de escalón',
      cardio: 'Añade 1 sesión semanal de cuestas o intervalos y alarga la salida larga',
      desnivel: `1-2 salidas/semana con ${gainAt(0.8)} de subida y mochila con peso real`,
      nota: route.maxAltitude > 4000
        ? `Si puedes, pasa un fin de semana por encima de 2.500 m.${recovery}`
        : `Encadena dos días seguidos de marcha al menos una vez.${recovery}`,
    },
    {
      weekRange: `Semanas ${w2End + 1}-${totalWeeks}`,
      phase: 'Específico',
      fuerza: '2 veces/semana de mantenimiento, con menos volumen',
      cardio: `1 salida larga de unas ${Math.max(2, Math.round(d.dailyHours * 0.8))} h. El resto, suave o descanso`,
      desnivel: `Completa ${gainAt(1)} de subida en un día con el equipaje de la ruta`,
      nota: 'La última semana baja a la mitad el volumen y no estrenes material.',
    },
  ];
}
