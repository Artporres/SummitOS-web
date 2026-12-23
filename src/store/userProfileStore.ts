import { create } from 'zustand';
import { MountainProfile, RouteStatus } from '../types';
import { fromLegacyLists, parseMyRoutes } from '../utils/myRoutes';
import type { MyRoutes } from '../utils/myRoutes';
import { isCompleteProfile } from '../utils/profileQuestions';

const PROFILE_KEY = 'summitos_profile';
const MY_ROUTES_KEY = 'summitos_my_routes';
// Written by previous versions. Read once to migrate, never deleted.
const LEGACY_FAVORITES_KEY = 'summitos_favorites';
const LEGACY_COMPLETED_KEY = 'summitos_completed';

function getItem(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function setItem(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* noop */ }
}
function removeItem(key: string) {
  try { localStorage.removeItem(key); } catch { /* noop */ }
}

function readJson(key: string): unknown {
  try { return JSON.parse(getItem(key) ?? 'null'); } catch { return null; }
}

function loadMyRoutes(): MyRoutes {
  const stored = readJson(MY_ROUTES_KEY);
  if (stored) return parseMyRoutes(stored);
  const migrated = fromLegacyLists(readJson(LEGACY_FAVORITES_KEY), readJson(LEGACY_COMPLETED_KEY));
  setItem(MY_ROUTES_KEY, JSON.stringify(migrated));
  return migrated;
}

interface UserProfileState {
  profile: MountainProfile | null;
  hasProfile: boolean;
  /** Answers from the previous questionnaire that are still valid, used to prefill the form */
  profileDraft: Partial<MountainProfile> | null;
  isLoading: boolean;
  myRoutes: MyRoutes;

  setProfile: (p: MountainProfile) => void;
  clearProfile: () => void;
  loadAll: () => void;
  /** null removes the route from the list */
  setRouteStatus: (routeId: string, status: RouteStatus | null) => void;
  /** YYYY or YYYY-MM, or null when unknown */
  setCompletedOn: (routeId: string, date: string | null) => void;
}

export const useUserProfileStore = create<UserProfileState>()((set, get) => ({
  profile: null,
  hasProfile: false,
  profileDraft: null,
  isLoading: true,
  myRoutes: {},

  loadAll: () => {
    const rawProfile = getItem(PROFILE_KEY);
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
    set({ profile, hasProfile: !!profile, profileDraft, myRoutes: loadMyRoutes(), isLoading: false });
  },

  setProfile: (p) => {
    setItem(PROFILE_KEY, JSON.stringify(p));
    set({ profile: p, hasProfile: true, profileDraft: null });
  },

  clearProfile: () => {
    removeItem(PROFILE_KEY);
    set({ profile: null, hasProfile: false, profileDraft: null });
  },

  setRouteStatus: (routeId, status) => {
    const { [routeId]: current, ...others } = get().myRoutes;
    // Re-adding at the end keeps the most recent change first in the lists.
    const myRoutes = status ? { ...others, [routeId]: { ...current, status } } : others;
    setItem(MY_ROUTES_KEY, JSON.stringify(myRoutes));
    set({ myRoutes });
  },

  setCompletedOn: (routeId, date) => {
    const current = get().myRoutes[routeId];
    if (!current) return;
    const myRoutes = { ...get().myRoutes, [routeId]: { status: current.status, ...(date ? { completedOn: date } : {}) } };
    setItem(MY_ROUTES_KEY, JSON.stringify(myRoutes));
    set({ myRoutes });
  },
}));
