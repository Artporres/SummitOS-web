import { TrekRoute } from '../types';
import { routeAreas, routeLandscapes } from '../data/routeFacets';
import type { Area, Landscape } from '../../supabase/functions/route-advisor/criteria';

export interface RouteFacets {
  countries: string[];
  areas: Area[];
  /** 1-12, months in the recommended season */
  months: number[];
  landscapes: Landscape[];
}

const MONTHS: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12,
};

const COUNTRY_ALIASES: Record<string, string> = {
  'EE. UU.': 'estados unidos usa',
  'Reino Unido': 'gran bretana uk',
  'Tíbet': 'china',
};

const STOPWORDS = new Set(['en', 'de', 'del', 'el', 'la', 'los', 'las', 'con', 'por', 'y', 'ruta', 'rutas']);

const normalize = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function parseSeasonMonths(season: string): number[] {
  const months = new Set<number>();
  for (const part of normalize(season).split(/[,/]|\sy\s/)) {
    const found = (part.match(/[a-z]+/g) ?? []).map((w) => MONTHS[w.slice(0, 3)]).filter(Boolean);
    if (found.length === 0) continue;
    const end = found[found.length - 1];
    for (let m = found[0]; ; m = (m % 12) + 1) {
      months.add(m);
      if (m === end) break;
    }
  }
  return [...months].sort((a, b) => a - b);
}

export function getRouteFacets(route: TrekRoute): RouteFacets {
  return {
    countries: route.country.split(' / '),
    areas: (Object.keys(routeAreas) as Area[]).filter((area) => routeAreas[area].includes(route.id)),
    months: parseSeasonMonths(route.bestSeason),
    landscapes: routeLandscapes[route.id] ?? [],
  };
}

const searchTexts = new Map<string, string>();

function searchText(route: TrekRoute): string {
  let text = searchTexts.get(route.id);
  if (text === undefined) {
    const { countries, areas, landscapes } = getRouteFacets(route);
    const aliases = countries.map((c) => COUNTRY_ALIASES[c] ?? '');
    text = normalize([route.name, route.country, route.region, ...aliases, ...areas, ...landscapes].join(' '));
    searchTexts.set(route.id, text);
  }
  return text;
}

/** Every word must match somewhere; routes whose name matches come first. */
export function searchRoutes(routes: TrekRoute[], query: string): TrekRoute[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const terms = words.filter((w) => !STOPWORDS.has(w));
  if (terms.length === 0) return routes;
  const matches = routes.filter((r) => terms.every((t) => searchText(r).includes(t)));
  const nameHit = (r: TrekRoute) => (terms.every((t) => normalize(r.name).includes(t)) ? 0 : 1);
  return matches.sort((a, b) => nameHit(a) - nameHit(b));
}
