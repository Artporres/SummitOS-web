import type { Stage, TrekRoute } from '../types';

// Spanish drops the thousands dot in four-digit numbers by default; here 2556 must read like 10.000.
const numbers = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
export const formatNumber = (n: number) => numbers.format(n);
export const formatMeters = (m: number | null) => (m === null ? 'sin dato' : `${formatNumber(m)} m`);
export const formatHours = ([min, max]: Stage['estimatedHours']) =>
  (min === max ? `${formatNumber(min)} h` : `${formatNumber(min)}-${formatNumber(max)} h`);
export const formatDays = (days: number) => (days === 1 ? '1 día' : `${days} días`);
export const formatRoute = (route: TrekRoute) => `${formatDays(route.durationDays)}, ${formatNumber(route.totalDistance)} km`;
export const formatList = (items: string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(items);
export const formatCountries = (route: TrekRoute) => formatList(route.country.split(' / '));
