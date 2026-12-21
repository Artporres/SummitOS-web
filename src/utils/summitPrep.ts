import {
  SummitPrepInput,
  SummitPrepResult,
  WeekBlock,
  TrekRoute,
  ReadinessLevel,
} from '../types';

// ── Sub-scores (0–100 each) ────────────────────────────────────────────────

function ageScore(age: number): number {
  if (age < 18) return 55;
  if (age <= 30) return 100;
  if (age <= 40) return 92;
  if (age <= 50) return 78;
  if (age <= 60) return 62;
  return 46;
}

function fatScore(fat: number): number {
  if (fat < 7) return 65;    // too lean — performance risk
  if (fat <= 14) return 100;
  if (fat <= 20) return 88;
  if (fat <= 25) return 72;
  if (fat <= 30) return 52;
  return 30;
}

function trainingScore(days: number): number {
  const MAP: Record<number, number> = { 0: 5, 1: 22, 2: 42, 3: 62, 4: 80, 5: 92, 6: 98, 7: 100 };
  return MAP[Math.min(7, Math.max(0, days))] ?? 5;
}

function altitudeScore(exp: string, maxAlt: number): number {
  if (maxAlt < 2500) return 95; // altitude barely relevant
  const base = exp === 'experienced' ? 100 : exp === 'some' ? 62 : 22;
  // Very high routes punish inexperience harder
  if (maxAlt > 5000 && exp === 'none') return 8;
  if (maxAlt > 4000 && exp === 'none') return 16;
  return base;
}

function packScore(packKg: number, weightKg: number): number {
  const r = packKg / weightKg;
  if (r < 0.08) return 100;
  if (r < 0.12) return 92;
  if (r < 0.16) return 80;
  if (r < 0.20) return 65;
  if (r < 0.25) return 45;
  return 26;
}

// ── Experience bonus (completed routes) ─────────────────────────────────────

/**
 * Additive bonus (0–8 points) based on previously completed routes.
 * Volume provides up to 3 pts (sqrt diminishing returns).
 * Relevance to the target route provides up to 5 pts
 * (altitude similarity, difficulty match, terrain type, higher-altitude experience).
 *
 * Capped at 8 so it can nudge borderline scores but never override
 * the core sub-scores.
 */
export function experienceBonus(
  completedIds: string[],
  allRoutes: TrekRoute[],
  targetRoute: TrekRoute,
): number {
  if (completedIds.length === 0) return 0;
  const completed = allRoutes.filter((r) => completedIds.includes(r.id));
  if (completed.length === 0) return 0;

  // Volume: sqrt with diminishing returns, max 3 points
  const volumeBonus = Math.min(3, Math.sqrt(completed.length));

  // Relevance: similarity in altitude, difficulty, and type, max 5 points
  let relevance = 0;
  for (const cr of completed) {
    let sim = 0;
    if (Math.abs(cr.maxAltitude - targetRoute.maxAltitude) < 1000) sim += 1;
    if (Math.abs(cr.physicalDifficulty - targetRoute.physicalDifficulty) <= 1) sim += 1;
    if (cr.type === targetRoute.type) sim += 0.5;
    if (cr.maxAltitude >= targetRoute.maxAltitude) sim += 0.5;
    relevance += sim;
  }
  const relevanceBonus = Math.min(5, (relevance / 3) * 2);

  return Math.round(Math.min(8, volumeBonus + relevanceBonus));
}

// ── Main calculator ────────────────────────────────────────────────────────

export function calculateScore(
  input: SummitPrepInput,
  route: TrekRoute,
  completedIds: string[] = [],
  allRoutes: TrekRoute[] = [],
): SummitPrepResult {
  const aS  = ageScore(input.age);
  const fS  = fatScore(input.bodyFatPct);
  const tS  = trainingScore(input.trainingDaysPerWeek);
  const altS = altitudeScore(input.altitudeExperience, route.maxAltitude);
  const pS  = packScore(input.packWeightKg, input.weightKg);

  // Weighted average — training & altitude carry most weight
  const raw = aS * 0.12 + fS * 0.13 + tS * 0.38 + altS * 0.27 + pS * 0.10;

  // Harder routes reduce the score slightly (a 5-difficulty route is less forgiving)
  const diffAdj = 1 - (route.physicalDifficulty - 1) * 0.04;
  const expBonus = experienceBonus(completedIds, allRoutes, route);
  const score = Math.round(Math.min(100, Math.max(0, raw * diffAdj + expBonus)));

  const readiness: ReadinessLevel = score >= 70 ? 'green' : score >= 45 ? 'orange' : 'red';
  const readinessLabel = score >= 70 ? 'Listo para la ruta' : score >= 45 ? 'Con trabajo previo' : 'No recomendado aún';

  const risks = buildRisks(input, route, { tS, altS, fS, pS });
  const plan  = buildPlan(score, route, input);

  return { score, readiness, readinessLabel, risks, plan };
}

// ── Risk detector ──────────────────────────────────────────────────────────

function buildRisks(
  input: SummitPrepInput,
  route: TrekRoute,
  scores: { tS: number; altS: number; fS: number; pS: number },
): string[] {
  const r: string[] = [];

  if (scores.tS < 45) {
    r.push('Entrenamiento insuficiente — riesgo elevado de lesión muscular o articular');
  }
  if (input.altitudeExperience === 'none' && route.maxAltitude > 3500) {
    r.push(
      `Sin experiencia en altitud. Esta ruta llega a ${route.maxAltitude.toLocaleString('es-ES')} m — riesgo real de Mal Agudo de Montaña (AMS)`,
    );
  }
  if (input.altitudeExperience === 'some' && route.maxAltitude > 4800) {
    r.push('Experiencia en altitud limitada para una ruta que supera los 4.800 m');
  }
  if (input.age > 55) {
    r.push('Recuperación más lenta — planifica días de descanso adicionales y reduce ritmo');
  }
  if (scores.fS < 55) {
    r.push('Composición corporal con alto % grasa — mayor demanda cardiovascular sostenida');
  }
  if (scores.pS < 50) {
    r.push('Mochila muy pesada en relación al peso corporal — evalúa reducir equipaje');
  }
  if (r.length === 0 && scores.tS < 75) {
    r.push('Mantén la consistencia de entrenamiento hasta el día de la salida');
  }
  if (r.length === 0) {
    r.push('Perfil sólido. Ejecuta el plan, respeta la aclimatación en ruta y gestiona la hidratación');
  }

  return r;
}

// ── Training plan generator ────────────────────────────────────────────────

function buildPlan(
  score: number,
  route: TrekRoute,
  input: SummitPrepInput,
): WeekBlock[] {
  const totalWeeks = score < 40 ? 12 : score < 65 ? 10 : 8;
  const w1End   = Math.round(totalWeeks * 0.35);
  const w2Start = w1End + 1;
  const w2End   = Math.round(totalWeeks * 0.70);
  const w3Start = w2End + 1;

  const needsAlt  = route.maxAltitude > 3000;
  const highAlt   = route.maxAltitude > 4500;
  const isHard    = route.physicalDifficulty >= 4;
  const simDist   = Math.max(20, Math.round(route.totalDistance * 0.25));

  const blocks: WeekBlock[] = [
    {
      weekRange: `Semanas 1–${w1End}`,
      phase: 'Base',
      emoji: '🌱',
      fuerza: isHard
        ? '3×/semana · Sentadillas, peso muerto, lunges con carga progresiva, step-ups'
        : '2×/semana · Sentadillas, hip hinge, plancha y core funcional',
      cardio: score < 50
        ? 'Zona 2 · 3×/semana · Caminatas largas con desnivel progresivo (45-60 min)'
        : 'Zona 2 · 3×/semana · Carrera suave o bicicleta 45-60 min',
      desnivel: '1 salida/semana con mochila ligera · Desnivel objetivo: +400-600 m',
      nota: needsAlt
        ? 'Trabaja la respiración diafragmática. Introduce caminatas en altitud si tienes acceso'
        : 'Prioridad: construir base aeróbica. Sin intensidad alta todavía',
    },
    {
      weekRange: `Semanas ${w2Start}–${w2End}`,
      phase: 'Build',
      emoji: '📈',
      fuerza: isHard
        ? '3-4×/semana · Step-ups con mochila, split squats pesados, carries, tracción'
        : '3×/semana · Aumenta cargas. Añade ejercicios unilaterales y carga excéntrica',
      cardio: score < 50
        ? 'Aumenta a 4×/semana · 1 sesión de umbral (30 min zona 3-4) + volumen base'
        : 'Añade 1 sesión de intervalos/semana. Aumenta duración de salida larga',
      desnivel: '2 salidas/semana · +800-1.200 m por salida · Introduce mochila con peso real',
      nota: highAlt
        ? 'Si es posible, pasa 1 fin de semana por encima de 2.500 m para estimular adaptación fisiológica'
        : `Simula etapas de la ruta: encadena km y desnivel de los días más duros`,
    },
    {
      weekRange: `Semanas ${w3Start}–${totalWeeks}`,
      phase: 'Peak',
      emoji: '🎯',
      fuerza: '2×/semana · Mantenimiento. Reduce volumen un 40%, mantén intensidad',
      cardio: '1 salida larga/semana replicando la etapa más dura. El resto: zona 1-2 o descanso',
      desnivel: `1 salida de ${simDist} km con el equipaje real completo · Confirma que nada molesta`,
      nota:
        'Última semana: taper al 50% del volumen. Duerme 8h, hidratación óptima, no estrenes nada nuevo',
    },
  ];

  return blocks;
}
