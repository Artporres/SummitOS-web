import { create } from 'zustand';
import type { AtlasFilters } from '../types';

export const EMPTY_FILTERS: AtlasFilters = {
  durationRange: null,
  distanceRange: null,
  elevationGainRange: null,
  technicalDifficulty: null,
  maxAltitude: null,
  type: null,
  showSuitableOnly: false,
};

interface AtlasState {
  filters: AtlasFilters;
  query: string;
  selectedId: string | null;
  view: { center: [number, number]; zoom: number };
}

/** Keeps the map as it was when coming back from a route. Lasts until the app is closed. */
export const useAtlasStore = create<AtlasState>()(() => ({
  filters: EMPTY_FILTERS,
  query: '',
  selectedId: null,
  view: { center: [20, 0], zoom: 3 },
}));
