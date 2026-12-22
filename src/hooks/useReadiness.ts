import { useMemo } from 'react';
import { MountainProfile, RouteReadiness, TrekRoute } from '../types';
import { evaluateReadiness } from '../utils/readiness';

export function useReadiness(profile: MountainProfile | null, route: TrekRoute | null): RouteReadiness | null {
  return useMemo(() => (profile && route ? evaluateReadiness(profile, route) : null), [profile, route]);
}
