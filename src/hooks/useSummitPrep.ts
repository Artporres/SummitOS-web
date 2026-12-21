import { useMemo } from 'react';
import {
  SummitPrepInput,
  TrekRoute,
  WeekBlock,
  SummitPrepSubResult,
} from '../types';
import { calculateScore } from '../utils/summitPrep';
import { calculateFinalScore } from '../utils/summitPrepScoring';

export interface SummitPrepEval {
  /** Detailed sub-score breakdown (endurance, strength, altitude) */
  sub: SummitPrepSubResult;
  /** Risk list (Spanish) */
  risks: string[];
  /** 3-phase training plan */
  plan: WeekBlock[];
}

/**
 * Shared hook that runs both scoring systems for a given profile+route.
 * Returns null when any input is missing.
 */
export function useSummitPrep(
  profile: SummitPrepInput | null,
  route: TrekRoute | null,
  completedRouteIds: string[],
  allRoutes: TrekRoute[],
): SummitPrepEval | null {
  return useMemo(() => {
    if (!profile || !route) return null;

    const sub = calculateFinalScore(profile, route, completedRouteIds, allRoutes);
    const legacy = calculateScore(profile, route, completedRouteIds, allRoutes);

    return { sub, risks: legacy.risks, plan: legacy.plan };
  }, [profile, route, completedRouteIds, allRoutes]);
}
