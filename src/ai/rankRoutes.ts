import type { Effort, RouteCriteria } from '../../supabase/functions/route-advisor/criteria';
import type { TrekRoute } from '../types';
import { getRouteFacets } from '../utils/routeSearch';

export interface RankedRoute {
  route: TrekRoute;
  matches: string[];
  mismatches: string[];
}

export interface Ranking {
  results: RankedRoute[];
  /** Routes left out because of a safety or closure notice */
  withheld: TrekRoute[];
}

const EFFORT_BY_DIFFICULTY: Record<number, Effort> = { 1: 'suave', 2: 'suave', 3: 'moderado', 4: 'exigente', 5: 'extremo' };
const EFFORT_ORDER: Effort[] = ['suave', 'moderado', 'exigente', 'extremo'];
export const DAILY_GAIN_LIMITS = { bajo: 500, moderado: 900 } as const;
const TECHNICAL_LIMITS = { senderismo: 1, montaña: 2 } as const;
export const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const days = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
const meters = (n: number) => `${Math.round(n).toLocaleString('es-ES')} m`;

export function hasCriteria(c: RouteCriteria): boolean {
  return c.countries.length + c.areas.length + c.landscapes.length + c.months.length + c.efforts.length > 0
    || [c.minDays, c.maxDays, c.maxDailyGain, c.maxTechnical, c.maxAltitudeM].some((v) => v !== null);
}

/** Place is a hard filter; everything else lowers the ranking and is reported as a mismatch. */
export function rankRoutes(routes: TrekRoute[], c: RouteCriteria, limit = 5): Ranking {
  const ranked: (RankedRoute & { penalty: number })[] = [];
  const withheld: TrekRoute[] = [];

  for (const route of routes) {
    const facets = getRouteFacets(route);
    if (c.countries.length && !c.countries.some((x) => facets.countries.includes(x))) continue;
    if (c.areas.length && !c.areas.some((x) => facets.areas.includes(x))) continue;
    // Far longer than asked is not a useful alternative.
    if (c.maxDays !== null && route.durationDays > c.maxDays + Math.max(2, c.maxDays)) continue;
    if (route.notice?.level === 'danger') {
      withheld.push(route);
      continue;
    }

    const matches: string[] = [];
    const mismatches: string[] = [];
    let penalty = 0;
    const check = (ok: boolean, text: string, cost: number) => {
      (ok ? matches : mismatches).push(text);
      if (!ok) penalty += cost;
    };

    if (c.minDays !== null || c.maxDays !== null) {
      const over = c.maxDays !== null ? Math.max(0, route.durationDays - c.maxDays) : 0;
      const under = c.minDays !== null ? Math.max(0, c.minDays - route.durationDays) : 0;
      check(over + under === 0, days(route.durationDays), 2 + over + under * 0.5);
    }
    if (c.efforts.length) {
      const effort = EFFORT_BY_DIFFICULTY[route.physicalDifficulty];
      const distance = Math.min(...c.efforts.map((e) => Math.abs(EFFORT_ORDER.indexOf(e) - EFFORT_ORDER.indexOf(effort))));
      check(distance === 0, `esfuerzo ${effort}`, distance * 2);
    }
    if (c.maxDailyGain) {
      const daily = route.elevationGain / route.durationDays;
      const allowed = DAILY_GAIN_LIMITS[c.maxDailyGain];
      check(daily <= allowed, `${meters(daily)} de subida al día`, 1 + (daily - allowed) / 300);
    }
    if (c.maxTechnical) {
      const allowed = TECHNICAL_LIMITS[c.maxTechnical];
      check(route.technicalDifficulty <= allowed, `dificultad técnica ${route.technicalDifficulty} de 5`, (route.technicalDifficulty - allowed) * 2);
    }
    if (c.maxAltitudeM !== null) {
      check(route.maxAltitude <= c.maxAltitudeM, `cota máxima ${meters(route.maxAltitude)}`, 1 + (route.maxAltitude - c.maxAltitudeM) / 500);
    }
    if (c.months.length) {
      const inSeason = c.months.filter((m) => facets.months.includes(m));
      check(inSeason.length > 0, inSeason.length ? `buena época en ${MONTH_NAMES[inSeason[0] - 1]}` : `mejor época: ${route.bestSeason}`, 4);
    }
    for (const landscape of c.landscapes) {
      check(facets.landscapes.includes(landscape), facets.landscapes.includes(landscape) ? landscape : `sin ${landscape}`, 1);
    }

    ranked.push({ route, matches, mismatches, penalty });
  }

  const confidence = { high: 0, medium: 1, low: 2 };
  const results = ranked
    .sort((a, b) => a.penalty - b.penalty || confidence[a.route.dataConfidence] - confidence[b.route.dataConfidence])
    .slice(0, limit)
    .map(({ route, matches, mismatches }) => ({ route, matches, mismatches }));
  return { results, withheld };
}
