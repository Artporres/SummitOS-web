import {
  SummitPrepInput,
  TrekRoute,
  SubScores,
  SummitPrepSubResult,
  ReadinessLevel,
} from '../types';
import { experienceBonus } from './summitPrep';

// ── Endurance score (0–100) ──────────────────────────────────────────────────

/** Multiplicador aplicado al componente de cardio según tipo de actividad */
export const CARDIO_TYPE_MULTIPLIERS: Record<string, number> = {
  running: 1.0,
  hiking:  0.9,
  mixed:   0.95,
};

const CARDIO_LEVEL_SCORES: Record<string, number> = {
  '<30':    15,
  '30-60':  45,
  '60-120': 78,
  '120-180': 92,
  '180+':   100,
};

function scoreCardioLevel(level: string | undefined): number {
  return level !== undefined ? (CARDIO_LEVEL_SCORES[level] ?? 45) : 45;
}

function scoreFiveKm(minutes: number | undefined): number {
  if (!minutes) return 50; // 0 or undefined → not specified, return neutral
  if (minutes < 20) return 100;
  if (minutes < 25) return 82;
  if (minutes < 30) return 65;
  if (minutes < 40) return 45;
  return 25;
}

function scoreAscent500m(minutes: number | undefined): number {
  if (!minutes) return 50;
  if (minutes < 25) return 100;
  if (minutes < 35) return 82;
  if (minutes < 45) return 65;
  if (minutes < 60) return 48;
  return 30;
}

function scoreTrainingDaysEndurance(days: number): number {
  const MAP: Record<number, number> = {
    0: 5, 1: 20, 2: 40, 3: 60, 4: 78, 5: 90, 6: 97, 7: 100,
  };
  return MAP[Math.min(7, Math.max(0, days))] ?? 5;
}

export function calculateEnduranceScore(user: SummitPrepInput, _route: TrekRoute): number {
  const cardioMultiplier = CARDIO_TYPE_MULTIPLIERS[user.cardioType ?? 'running'] ?? 1.0;
  const cardio   = scoreCardioLevel(user.continuousCardioMinutes) * cardioMultiplier;
  const fiveKm   = scoreFiveKm(user.fiveKmTimeMinutes);
  const ascent   = scoreAscent500m(user.ascent500mTimeMinutes);
  const training = scoreTrainingDaysEndurance(user.trainingDaysPerWeek);

  const hasDetailedData =
    user.continuousCardioMinutes !== undefined ||
    !!user.fiveKmTimeMinutes ||
    !!user.ascent500mTimeMinutes;

  if (hasDetailedData) {
    const raw = cardio * 0.35 + fiveKm * 0.20 + ascent * 0.30 + training * 0.15;
    return Math.round(Math.min(100, Math.max(0, raw)));
  }

  // Fallback: training days only
  return Math.round(training);
}

// ── Strength score (0–100) ───────────────────────────────────────────────────

function scoreStepUps(reps: number | undefined): number {
  if (reps === undefined) return 50;
  if (reps >= 60) return 100;
  if (reps >= 40) return 80;
  if (reps >= 25) return 58;
  if (reps >= 15) return 38;
  return 20;
}

function scoreSquats(reps: number | undefined): number {
  if (reps === undefined) return 50;
  if (reps >= 60) return 100;
  if (reps >= 40) return 80;
  if (reps >= 25) return 60;
  if (reps >= 15) return 40;
  return 22;
}

function scorePackRatio(packKg: number, weightKg: number): number {
  const r = packKg / weightKg;
  if (r < 0.08) return 100;
  if (r < 0.12) return 88;
  if (r < 0.16) return 74;
  if (r < 0.20) return 58;
  if (r < 0.25) return 38;
  return 22;
}

function scoreTrainingDaysStrength(days: number): number {
  const MAP: Record<number, number> = {
    0: 10, 1: 25, 2: 45, 3: 62, 4: 76, 5: 88, 6: 95, 7: 100,
  };
  return MAP[Math.min(7, Math.max(0, days))] ?? 10;
}

export function calculateStrengthScore(user: SummitPrepInput, _route: TrekRoute): number {
  const packRatio = scorePackRatio(user.packWeightKg, user.weightKg);
  const eccBonus  = user.eccentricTraining ? 8 : 0;

  const hasStrengthData =
    user.stepUpsWithPack !== undefined || user.maxBodyweightSquats !== undefined;

  if (hasStrengthData) {
    const stepUps = scoreStepUps(user.stepUpsWithPack);
    const squats  = scoreSquats(user.maxBodyweightSquats);
    const raw = stepUps * 0.45 + squats * 0.30 + packRatio * 0.25 + eccBonus;
    return Math.round(Math.min(100, Math.max(0, raw)));
  }

  // Fallback: pack ratio + training days
  const training = scoreTrainingDaysStrength(user.trainingDaysPerWeek);
  const raw = packRatio * 0.50 + training * 0.50;
  return Math.round(Math.min(100, Math.max(0, raw)));
}

// ── Altitude score (0–100) ───────────────────────────────────────────────────

function scoreMaxAltitudeReached(reached: number | undefined, routeMax: number): number {
  if (!reached) return 40; // 0 or undefined → neutral/low
  const ratio = reached / routeMax;
  if (ratio >= 1.0) return 100;
  if (ratio >= 0.85) return 85;
  if (ratio >= 0.70) return 68;
  if (ratio >= 0.50) return 50;
  if (ratio >= 0.30) return 35;
  return 18;
}

function scoreDaysAbove3000(days: number | undefined): number {
  if (days === undefined) return 40;
  if (days >= 30) return 100;
  if (days >= 15) return 82;
  if (days >= 7)  return 65;
  if (days >= 3)  return 48;
  if (days >= 1)  return 32;
  return 15;
}

function scoreAltExpFallback(exp: string, routeMax: number): number {
  if (routeMax < 2500) return 90;
  if (exp === 'experienced') return 90;
  if (exp === 'some') return routeMax > 4800 ? 42 : 58;
  // 'none'
  if (routeMax > 5000) return 8;
  if (routeMax > 4000) return 16;
  return 22;
}

export function calculateAltitudeScore(user: SummitPrepInput, route: TrekRoute): number {
  const trainBonus  = user.trainedAtAltitude ? 8 : 0;
  const symPenalty  = user.altitudeSymptoms  ? -15 : 0;

  const hasAltData =
    (user.maxAltitudeReached !== undefined && user.maxAltitudeReached > 0) ||
    user.daysAbove3000m !== undefined;

  if (hasAltData) {
    const altReached = scoreMaxAltitudeReached(user.maxAltitudeReached, route.maxAltitude);
    const daysAbove  = scoreDaysAbove3000(user.daysAbove3000m);
    const raw = altReached * 0.55 + daysAbove * 0.45 + symPenalty + trainBonus;
    return Math.round(Math.min(100, Math.max(0, raw)));
  }

  const base = scoreAltExpFallback(user.altitudeExperience, route.maxAltitude);
  return Math.round(Math.min(100, Math.max(0, base + trainBonus + symPenalty)));
}

// ── Dynamic weights ──────────────────────────────────────────────────────────

function computeWeights(route: TrekRoute): SubScores {
  let altW = route.maxAltitude         > 4000 ? 0.40 : 0.20;
  let endW = route.elevationGain       > 4000 ? 0.40 : 0.30;
  let strW = route.technicalDifficulty >= 3   ? 0.35 : 0.25;

  const total = altW + endW + strW;
  return {
    altitude:  altW / total,
    endurance: endW / total,
    strength:  strW / total,
  };
}

// ── Diagnosis text (deterministic) ───────────────────────────────────────────

const DIAGNOSIS_TEXTS = {
  endurance: {
    critical: 'Tu limitación principal es resistencia en desnivel prolongado. Aumenta el volumen cardiovascular con desnivel real antes de esta ruta.',
    low:      'La resistencia aeróbica en desnivel es tu punto débil. Incrementa las salidas largas con mochila y desnivel.',
    moderate: 'Resistencia aeróbica mejorable. Incorpora más salidas largas con desnivel continuo en tus semanas de entrenamiento.',
  },
  strength: {
    critical: 'Riesgo elevado en etapas con fuerte descenso. La fuerza excéntrica en piernas es insuficiente para esta ruta.',
    low:      'La fuerza específica para montaña necesita desarrollo. Prioriza step-ups con mochila y sentadillas excéntricas.',
    moderate: 'Mejora la fuerza funcional con ejercicios unilaterales y carga progresiva. Incluye trabajo excéntrico.',
  },
  altitude: {
    critical: 'Adaptación a altura insuficiente para esta ruta. Considera rutas de aclimatación previas y exposición progresiva.',
    low:      'Experiencia insuficiente en altitud. Planifica exposiciones graduales a mayor altitud en los meses previos.',
    moderate: 'Adaptación a la altitud limitada. Programa salidas a mayor altura antes de este objetivo.',
  },
} as const;

const DIAGNOSIS_GOOD =
  'Perfil sólido. Ejecuta el plan de entrenamiento, respeta la aclimatación en ruta y gestiona la hidratación.';

function generateDiagnosis(subScores: SubScores, weights: SubScores): string {
  const weighted = {
    endurance: subScores.endurance * weights.endurance,
    strength:  subScores.strength  * weights.strength,
    altitude:  subScores.altitude  * weights.altitude,
  };

  const keys = ['endurance', 'strength', 'altitude'] as const;
  const weakest = keys.reduce((a, b) => weighted[a] < weighted[b] ? a : b);
  const score = subScores[weakest];

  if (score < 30) return DIAGNOSIS_TEXTS[weakest].critical;
  if (score < 55) return DIAGNOSIS_TEXTS[weakest].low;
  if (score < 70) return DIAGNOSIS_TEXTS[weakest].moderate;
  return DIAGNOSIS_GOOD;
}

// ── Final score ──────────────────────────────────────────────────────────────

export function calculateFinalScore(
  user: SummitPrepInput,
  route: TrekRoute,
  completedIds: string[] = [],
  allRoutes: TrekRoute[] = [],
): SummitPrepSubResult {
  const endurance = calculateEnduranceScore(user, route);
  const strength  = calculateStrengthScore(user, route);
  const altitude  = calculateAltitudeScore(user, route);

  const subScores: SubScores = { endurance, strength, altitude };
  const weights = computeWeights(route);

  const expBonus = experienceBonus(completedIds, allRoutes, route);
  const finalScore = Math.round(Math.min(100,
    endurance * weights.endurance +
    strength  * weights.strength  +
    altitude  * weights.altitude  +
    expBonus,
  ));

  const readiness: ReadinessLevel =
    finalScore >= 70 ? 'green' : finalScore >= 45 ? 'orange' : 'red';
  const readinessLabel =
    finalScore >= 70 ? 'Listo para la ruta' :
    finalScore >= 45 ? 'Con trabajo previo' : 'No recomendado aún';

  const diagnosis = generateDiagnosis(subScores, weights);

  return { finalScore, subScores, weights, diagnosis, readiness, readinessLabel };
}
