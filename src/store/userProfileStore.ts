import { create } from 'zustand';
import { MountainProfile } from '../types';
import { isCompleteProfile } from '../utils/profileQuestions';

const PROFILE_KEY = 'summitos_profile';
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

interface UserProfileState {
  profile: MountainProfile | null;
  hasProfile: boolean;
  /** Answers from the previous questionnaire that are still valid, used to prefill the form */
  profileDraft: Partial<MountainProfile> | null;
  isLoading: boolean;
  favoriteRouteIds: string[];
  completedRouteIds: string[];

  setProfile: (p: MountainProfile) => void;
  clearProfile: () => void;
  loadAll: () => void;
  toggleFavorite: (routeId: string) => void;
  toggleCompleted: (routeId: string) => void;
}

export const useUserProfileStore = create<UserProfileState>()((set, get) => ({
  profile: null,
  hasProfile: false,
  profileDraft: null,
  isLoading: true,
  favoriteRouteIds: [],
  completedRouteIds: [],

  loadAll: () => {
    const rawProfile = getItem(PROFILE_KEY);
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
    const favoriteRouteIds = rawFavorites ? (JSON.parse(rawFavorites) as string[]) : [];
    const completedRouteIds = rawCompleted ? (JSON.parse(rawCompleted) as string[]) : [];
    set({ profile, hasProfile: !!profile, profileDraft, favoriteRouteIds, completedRouteIds, isLoading: false });
  },

  setProfile: (p) => {
    setItem(PROFILE_KEY, JSON.stringify(p));
    set({ profile: p, hasProfile: true, profileDraft: null });
  },

  clearProfile: () => {
    removeItem(PROFILE_KEY);
    set({ profile: null, hasProfile: false, profileDraft: null });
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
