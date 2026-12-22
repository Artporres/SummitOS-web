import {
  TrekRoute,
  AtlasFilters,
  DurationRange,
  DistanceRange,
  ElevationGainRange,
  TechnicalDifficultyFilter,
  MountainProfile,
} from '../types';
import { evaluateReadiness } from './readiness';

export function matchDuration(route: TrekRoute, range: DurationRange): boolean {
  switch (range) {
    case '1_day':      return route.durationDays === 1;
    case '2_3_days':   return route.durationDays >= 2 && route.durationDays <= 3;
    case '4_6_days':   return route.durationDays >= 4 && route.durationDays <= 6;
    case '7_plus_days':return route.durationDays >= 7;
  }
}

export function matchDistance(route: TrekRoute, range: DistanceRange): boolean {
  switch (range) {
    case 'under_20km': return route.totalDistance < 20;
    case '20_50km':    return route.totalDistance >= 20 && route.totalDistance <= 50;
    case '50_100km':   return route.totalDistance > 50 && route.totalDistance <= 100;
    case 'over_100km': return route.totalDistance > 100;
  }
}

export function matchElevation(route: TrekRoute, range: ElevationGainRange): boolean {
  switch (range) {
    case 'under_1000':  return route.elevationGain < 1000;
    case '1000_3000':   return route.elevationGain >= 1000 && route.elevationGain <= 3000;
    case '3000_6000':   return route.elevationGain > 3000 && route.elevationGain <= 6000;
    case 'over_6000':   return route.elevationGain > 6000;
  }
}

export function matchAltitude(route: TrekRoute, maxAltitude: number): boolean {
  return route.maxAltitude <= maxAltitude;
}

export function matchDifficulty(route: TrekRoute, difficulty: TechnicalDifficultyFilter): boolean {
  switch (difficulty) {
    case 'easy':      return route.technicalDifficulty === 1;
    case 'moderate':  return route.technicalDifficulty === 2;
    case 'technical': return route.technicalDifficulty === 3;
    case 'alpine':    return route.technicalDifficulty >= 4;
  }
}

export function filterRoutes(
  routes: TrekRoute[],
  filters: AtlasFilters,
  favoriteIds: string[],
  profile: MountainProfile | null,
  completedIds: string[] = [],
): TrekRoute[] {
  return routes.filter((route) => {
    if (filters.durationRange && !matchDuration(route, filters.durationRange)) return false;
    if (filters.distanceRange && !matchDistance(route, filters.distanceRange)) return false;
    if (filters.elevationGainRange && !matchElevation(route, filters.elevationGainRange)) return false;
    if (filters.technicalDifficulty && !matchDifficulty(route, filters.technicalDifficulty)) return false;
    if (filters.maxAltitude !== null && !matchAltitude(route, filters.maxAltitude)) return false;
    if (filters.type !== null && route.type !== filters.type) return false;
    if (filters.showFavoritesOnly && !favoriteIds.includes(route.id)) return false;
    if (filters.showCompletedOnly && !completedIds.includes(route.id)) return false;
    if (filters.showSuitableOnly && route.notice?.level === 'danger') return false;
    if (filters.showSuitableOnly && profile && evaluateReadiness(profile, route).level !== 'green') return false;
    return true;
  });
}

// ── Mock example ──────────────────────────────────────────────────────────────
// import { routes } from '../data/routes';
// const result = filterRoutes(routes, {
//   durationRange: '4_6_days',
//   distanceRange: '50_100km',
//   elevationGainRange: '1000_3000',
//   technicalDifficulty: 'moderate',
//   showFavoritesOnly: false,
//   showSuitableOnly: false,
// }, [], null);
// → Rutas de 4-6 días, 50-100 km, 1000-3000 m desnivel y dificultad técnica moderada
