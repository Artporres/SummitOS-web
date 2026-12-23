import { routes } from '../data/routes';
import type { MyRoute, RouteStatus, TrekRoute } from '../types';

export const STATUS_OPTIONS: { value: RouteStatus; label: string; hint: string }[] = [
  { value: 'saved', label: 'Guardada', hint: 'Me interesa para más adelante' },
  { value: 'planned', label: 'Preparando', hint: 'Es mi próximo objetivo' },
  { value: 'completed', label: 'Hecha', hint: 'Ya la he terminado' },
];

export type MyRoutes = Record<string, MyRoute>;

const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(value);

/** Keeps only routes that exist and values the app understands */
export function parseMyRoutes(value: unknown): MyRoutes {
  if (typeof value !== 'object' || value === null) return {};
  const result: MyRoutes = {};
  for (const [id, raw] of Object.entries(value as Record<string, Partial<MyRoute> | null>)) {
    const status = STATUS_OPTIONS.find((o) => o.value === raw?.status)?.value;
    if (!status || !routes.some((r) => r.id === id)) continue;
    result[id] = { status, ...(isDate(raw?.completedOn) ? { completedOn: raw.completedOn } : {}) };
  }
  return result;
}

/** Previous versions kept two independent lists. A route in both counts as completed. */
export function fromLegacyLists(favorites: unknown, completed: unknown): MyRoutes {
  const ids = (list: unknown) => (Array.isArray(list) ? list.filter((id) => typeof id === 'string') : []);
  return parseMyRoutes({
    ...Object.fromEntries(ids(favorites).map((id) => [id, { status: 'saved' }])),
    ...Object.fromEntries(ids(completed).map((id) => [id, { status: 'completed' }])),
  });
}

export const idsWithStatus = (myRoutes: MyRoutes, status: RouteStatus) =>
  Object.keys(myRoutes).filter((id) => myRoutes[id].status === status);

/** Last added first; completed routes by date, with undated ones at the end */
export function routesWithStatus(myRoutes: MyRoutes, status: RouteStatus): TrekRoute[] {
  const list = idsWithStatus(myRoutes, status).reverse().flatMap((id) => routes.find((r) => r.id === id) ?? []);
  if (status !== 'completed') return list;
  return list.sort((a, b) => (myRoutes[b.id].completedOn ?? '').localeCompare(myRoutes[a.id].completedOn ?? ''));
}

export interface CompletedStats {
  count: number;
  distanceKm: number;
  gainM: number;
  /** Some routes only have a minimum climb, so the total is a minimum too */
  gainIsMinimum: boolean;
  countries: number;
  longest: TrekRoute;
  highest: TrekRoute;
}

export function completedStats(completed: TrekRoute[]): CompletedStats | null {
  if (completed.length === 0) return null;
  return {
    count: completed.length,
    distanceKm: Math.round(completed.reduce((sum, r) => sum + r.totalDistance, 0)),
    gainM: completed.reduce((sum, r) => sum + r.elevationGain, 0),
    gainIsMinimum: completed.some((r) => r.gainIsMinimum),
    countries: new Set(completed.flatMap((r) => r.country.split(' / '))).size,
    longest: completed.reduce((best, r) => (r.totalDistance > best.totalDistance ? r : best)),
    highest: completed.reduce((best, r) => (r.maxAltitude > best.maxAltitude ? r : best)),
  };
}
