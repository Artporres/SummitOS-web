import type { TrekRoute } from '../types';
import { MONTHS, parseSeasonMonths } from './routeSearch';

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** 'Mar–May, Oct–Nov' -> 'Marzo a mayo y octubre a noviembre' */
export function seasonLabel(route: TrekRoute): string {
  const text = route.bestSeason
    .replace(/(\d+)\s+(?=[a-z])/gi, '$1 de ')
    .replace(/[a-z]+/gi, (word) => {
      const month = word.length === 3 ? MONTHS[word.toLowerCase()] : undefined;
      return month ? MONTH_NAMES[month - 1] : word.toLowerCase();
    })
    .replace(/\s*–\s*/g, ' a ')
    .replace(/\s*[,/]\s*/g, ' y ');
  return text[0].toUpperCase() + text.slice(1);
}

export const isInSeason = (route: TrekRoute, date: Date) =>
  parseSeasonMonths(route.bestSeason).includes(date.getMonth() + 1);
