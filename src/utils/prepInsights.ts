import { formatMeters } from './format';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import type { MountainProfile, ReadinessItem, RouteReadiness, Stage, TrekRoute } from '../types';
import { exceedsGain, exceedsHours } from './profileQuestions';
import { evaluateReadiness, levelFor, routeDemands } from './readiness';
import { getRouteFacets } from './routeSearch';

const MIN_PRIORITIES = 2;
const MAX_PRIORITIES = 3;

/** Items worth working on first, weakest first. Small shortfalls only fill the list up to the minimum. */
export function findPriorities(readiness: RouteReadiness): ReadinessItem[] {
  const improvable = [...readiness.technical.items, ...readiness.physical.items]
    .filter((i) => i.score < 100)
    .sort((a, b) => a.score - b.score);
  const gaps = improvable.filter((i) => levelFor(i.score) !== 'green').length;
  return improvable.slice(0, Math.min(MAX_PRIORITIES, Math.max(MIN_PRIORITIES, gaps)));
}

// ── Key stages ──────────────────────────────────────────────────────────────

export interface KeyStage {
  stage: Stage;
  exceedsGain: boolean | null;
  exceedsHours: boolean;
  /** Reaches the top of the route when altitude is one of the person's gaps */
  isAltitudeTest: boolean;
}

const averageHours = (stage: Stage) => (stage.estimatedHours[0] + stage.estimatedHours[1]) / 2;

export function rateStages(profile: MountainProfile, route: TrekRoute, readiness: RouteReadiness): KeyStage[] {
  const altitude = readiness.technical.items.find((i) => i.id === 'altitude');
  const altitudeIsGap = altitude !== undefined && levelFor(altitude.score) !== 'green';
  const stages = stagesByRoute[route.id] ?? [];
  const top = Math.max(0, ...stages.flatMap((s) => s.profile.map(([, altitudeM]) => altitudeM)));

  return stages.map((stage) => ({
    stage,
    exceedsGain: stage.elevationGain === null ? null : exceedsGain(profile, stage.elevationGain),
    exceedsHours: exceedsHours(profile, averageHours(stage)),
    isAltitudeTest: altitudeIsGap && top > 0 && stage.profile.some(([, altitudeM]) => altitudeM === top),
  }));
}

/** Why a stage is demanding for this person, or null when it is not */
export function stageReasons({ exceedsGain: gain, exceedsHours: hours, isAltitudeTest }: KeyStage): string | null {
  const reasons = [
    gain && 'más subida de la que has hecho en un día',
    hours && 'más horas que tu salida más larga',
    isAltitudeTest && 'el punto más alto de la ruta',
  ].filter(Boolean).join(', ');
  return reasons ? reasons[0].toUpperCase() + reasons.slice(1) : null;
}

/** The stages that will cost this person the most, in walking order */
export function findKeyStages(profile: MountainProfile, route: TrekRoute, readiness: RouteReadiness): KeyStage[] {
  const rated = rateStages(profile, route, readiness);
  const count = rated.length <= 2 ? 1 : rated.length <= 5 ? 2 : 3;
  const effort = (k: KeyStage) =>
    (k.stage.elevationGain ?? 0) / profile.maxDailyGainM
    + averageHours(k.stage) / profile.longestOutingHours
    + (k.isAltitudeTest ? 1 : 0);
  return [...rated].sort((a, b) => effort(b) - effort(a)).slice(0, count).sort((a, b) => a.stage.day - b.stage.day);
}

// ── Next mountain ───────────────────────────────────────────────────────────

type Demands = ReturnType<typeof routeDemands>;

/** Readiness items another route can train, and how much of each a route asks for */
const TRAINABLE: Record<string, (d: Demands) => number> = {
  gain: (d) => d.dailyGain,
  outing: (d) => d.dailyHours,
  consecutive: (d) => d.consecutiveDays,
  terrain: (d) => d.terrain,
  navigation: (d) => d.navigation,
  equipment: (d) => d.equipment,
  altitude: (d) => d.sleptAltitude ?? 0,
};

/** A route must ask for at least this share of the goal's demand to count as practice */
const MIN_PRACTICE = 0.5;
const NEARBY_BONUS = 1.25;

export interface NextMountain {
  route: TrekRoute;
  score: number;
  /** False when nothing useful is within reach yet and this is only the most accessible option */
  isWithinReach: boolean;
  practises: string[];
  comparison: { label: string; step: string; goal: string }[];
}

function compare(step: TrekRoute, goal: TrekRoute): NextMountain['comparison'] {
  const s = routeDemands(step);
  const g = routeDemands(goal);
  return [
    { label: 'Días', step: String(step.durationDays), goal: String(goal.durationDays) },
    { label: 'Mayor subida en un día', step: formatMeters(s.dailyGain), goal: formatMeters(g.dailyGain) },
    { label: 'Día más largo', step: `${s.dailyHours} h`, goal: `${g.dailyHours} h` },
    { label: 'Altitud máxima', step: formatMeters(step.maxAltitude), goal: formatMeters(goal.maxAltitude) },
  ];
}

/** A route out of reach is only suggested when it is clearly easier than the goal */
const MIN_IMPROVEMENT = 10;

/**
 * The catalogue route within reach today that best trains what the goal is missing.
 * When there is none, the most accessible one that trains it.
 */
export function findNextMountain(
  profile: MountainProfile, goal: TrekRoute, readiness: RouteReadiness, completedIds: string[],
): NextMountain | null {
  if (readiness.level === 'green') return null;
  const gaps = [...readiness.technical.items, ...readiness.physical.items]
    .filter((i) => levelFor(i.score) !== 'green' && i.id in TRAINABLE);
  const goalDemands = routeDemands(goal);
  const goalFacets = getRouteFacets(goal);

  let best: (Omit<NextMountain, 'comparison'> & { value: number }) | null = null;
  for (const route of routes) {
    if (route.id === goal.id || route.notice?.level === 'danger' || completedIds.includes(route.id)) continue;
    const { score, level } = evaluateReadiness(profile, route);
    const isWithinReach = level === 'green';
    if (level === 'red' || (!isWithinReach && score < readiness.score + MIN_IMPROVEMENT)) continue;
    const demands = routeDemands(route);
    const practice = gaps
      .map((gap) => ({ gap, share: Math.min(1, TRAINABLE[gap.id](demands) / TRAINABLE[gap.id](goalDemands)) }))
      .filter((p) => p.share >= MIN_PRACTICE);
    if (practice.length === 0) continue;
    const facets = getRouteFacets(route);
    const isNear = facets.areas.some((a) => goalFacets.areas.includes(a))
      || facets.countries.some((c) => goalFacets.countries.includes(c));
    // Larger gaps matter more; a nearby route wins between similar ones.
    const value = practice.reduce((sum, p) => sum + p.share * (100 - p.gap.score), 0) * (isNear ? NEARBY_BONUS : 1);
    const isBetter = !best
      || (isWithinReach !== best.isWithinReach ? isWithinReach
        : !isWithinReach && score !== best.score ? score > best.score
        : value > best.value);
    if (isBetter) best = { route, score, isWithinReach, practises: practice.map((p) => p.gap.label), value };
  }
  if (!best) return null;
  const { route, score, isWithinReach, practises } = best;
  return { route, score, isWithinReach, practises, comparison: compare(route, goal) };
}
