import { create } from 'zustand';
import { MountainProfile } from '../types';
import { isCompleteProfile } from '../utils/profileQuestions';

const PROFILE_KEY = 'summitos_profile';
const ACTIVE_ROUTE_KEY = 'summitos_active_route';
const FAVORITES_KEY = 'summitos_favorites';
const COMPLETED_KEY = 'summitos_completed';

function getItem(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function setItem(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* noop */ }
}
function removeItem(key: string) {
  try { localStorage.removeItem(key); } catch { /* noop */ }
}

interface ActiveRoute {
  routeId: string;
  currentDay: number;
  startedAt: string;
}

interface UserProfileState {
  profile: MountainProfile | null;
  hasProfile: boolean;
  /** Answers from the previous questionnaire that are still valid, used to prefill the form */
  profileDraft: Partial<MountainProfile> | null;
  isLoading: boolean;
  activeRoute: ActiveRoute | null;
  favoriteRouteIds: string[];
  completedRouteIds: string[];

  setProfile: (p: MountainProfile) => void;
  clearProfile: () => void;
  loadAll: () => void;
  startRoute: (routeId: string) => void;
  advanceDay: (maxDays: number) => void;
  previousDay: () => void;
  endRoute: () => void;
  toggleFavorite: (routeId: string) => void;
  toggleCompleted: (routeId: string) => void;
}

export const useUserProfileStore = create<UserProfileState>()((set, get) => ({
  profile: null,
  hasProfile: false,
  profileDraft: null,
  isLoading: true,
  activeRoute: null,
  favoriteRouteIds: [],
  completedRouteIds: [],

  loadAll: () => {
    const rawProfile = getItem(PROFILE_KEY);
    const rawRoute = getItem(ACTIVE_ROUTE_KEY);
    const rawFavorites = getItem(FAVORITES_KEY);
    const rawCompleted = getItem(COMPLETED_KEY);
    const stored = rawProfile ? (JSON.parse(rawProfile) as Partial<MountainProfile>) : null;
    const profile = stored && isCompleteProfile(stored) ? stored : null;
    const profileDraft = stored && !profile
      ? {
          age: stored.age,
          weightKg: stored.weightKg,
          packWeightKg: stored.packWeightKg,
          trainingDaysPerWeek: stored.trainingDaysPerWeek,
        }
      : null;
    const activeRoute = rawRoute ? (JSON.parse(rawRoute) as ActiveRoute) : null;
    const favoriteRouteIds = rawFavorites ? (JSON.parse(rawFavorites) as string[]) : [];
    const completedRouteIds = rawCompleted ? (JSON.parse(rawCompleted) as string[]) : [];
    set({ profile, hasProfile: !!profile, profileDraft, activeRoute, favoriteRouteIds, completedRouteIds, isLoading: false });
  },

  setProfile: (p) => {
    setItem(PROFILE_KEY, JSON.stringify(p));
    set({ profile: p, hasProfile: true, profileDraft: null });
  },

  clearProfile: () => {
    removeItem(PROFILE_KEY);
    set({ profile: null, hasProfile: false, profileDraft: null });
  },

  startRoute: (routeId) => {
    const ar: ActiveRoute = { routeId, currentDay: 1, startedAt: new Date().toISOString() };
    setItem(ACTIVE_ROUTE_KEY, JSON.stringify(ar));
    set({ activeRoute: ar });
  },

  advanceDay: (maxDays) => {
    const { activeRoute } = get();
    if (!activeRoute) return;
    const next = Math.min(activeRoute.currentDay + 1, maxDays);
    const updated = { ...activeRoute, currentDay: next };
    setItem(ACTIVE_ROUTE_KEY, JSON.stringify(updated));
    set({ activeRoute: updated });
  },

  previousDay: () => {
    const { activeRoute } = get();
    if (!activeRoute) return;
    const prev = Math.max(activeRoute.currentDay - 1, 1);
    const updated = { ...activeRoute, currentDay: prev };
    setItem(ACTIVE_ROUTE_KEY, JSON.stringify(updated));
    set({ activeRoute: updated });
  },

  endRoute: () => {
    removeItem(ACTIVE_ROUTE_KEY);
    set({ activeRoute: null });
  },

  toggleFavorite: (routeId) => {
    const { favoriteRouteIds } = get();
    const updated = favoriteRouteIds.includes(routeId)
      ? favoriteRouteIds.filter((id) => id !== routeId)
      : [...favoriteRouteIds, routeId];
    setItem(FAVORITES_KEY, JSON.stringify(updated));
    set({ favoriteRouteIds: updated });
  },

  toggleCompleted: (routeId) => {
    const { completedRouteIds } = get();
    const updated = completedRouteIds.includes(routeId)
      ? completedRouteIds.filter((id) => id !== routeId)
      : [...completedRouteIds, routeId];
    setItem(COMPLETED_KEY, JSON.stringify(updated));
    set({ completedRouteIds: updated });
  },
}));
