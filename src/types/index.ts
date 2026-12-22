export type RouteType = 'alpine' | 'jungle' | 'volcanic' | 'glacier' | 'highland' | 'coastal';

export interface TrekRoute {
  id: string;
  name: string;
  country: string;
  region: string;
  coordinates: { latitude: number; longitude: number };
  maxAltitude: number;
  totalDistance: number;
  elevationGain: number;
  durationDays: number;
  physicalDifficulty: number;
  technicalDifficulty: number;
  type: RouteType;
  bestSeason: string;
  keyRisks: string[];
  permitsRequired: string[];
  shortDescription: string;
}

export type DurationRange = '1_day' | '2_3_days' | '4_6_days' | '7_plus_days';
export type DistanceRange = 'under_20km' | '20_50km' | '50_100km' | 'over_100km';
export type ElevationGainRange = 'under_1000' | '1000_3000' | '3000_6000' | 'over_6000';
export type TechnicalDifficultyFilter = 'easy' | 'moderate' | 'technical' | 'alpine';

export interface AtlasFilters {
  durationRange: DurationRange | null;
  distanceRange: DistanceRange | null;
  elevationGainRange: ElevationGainRange | null;
  technicalDifficulty: TechnicalDifficultyFilter | null;
  maxAltitude: number | null;
  type: RouteType | null;
  showFavoritesOnly: boolean;
  showCompletedOnly: boolean;
  showSuitableOnly: boolean;
}

export interface Stage {
  day: number;
  name: string;
  distanceKm: number;
  elevationGain: number;
  elevationLoss: number;
  estimatedHours: [number, number];
  accommodation: string;
  highlight: string;
  profile: Array<[number, number]>;
  waypoints: Array<[number, number]>;
}

export type TerrainLevel = 0 | 1 | 2 | 3;
export type NavigationLevel = 0 | 1 | 2;
export type EquipmentLevel = 0 | 1 | 2;
export type AutonomyLevel = 0 | 1 | 2;
export type AltitudeSymptoms = 'none' | 'mild' | 'severe';

export interface MountainProfile {
  age: number;
  weightKg: number;
  packWeightKg: number;

  trainingDaysPerWeek: number;
  longestOutingHours: number;
  maxDailyGainM: number;
  consecutiveDays: number;

  terrain: TerrainLevel;
  navigation: NavigationLevel;
  equipment: EquipmentLevel;
  sleptAltitudeM: number;
  altitudeSymptoms: AltitudeSymptoms;
  autonomy: AutonomyLevel;
}

export type ReadinessLevel = 'red' | 'orange' | 'green';

export interface WeekBlock {
  weekRange: string;
  phase: string;
  fuerza: string;
  cardio: string;
  desnivel: string;
  nota: string;
}

export interface ReadinessItem {
  id: string;
  label: string;
  score: number;
  yours: string;
  required: string;
  action: string;
}

export interface ReadinessBlock {
  score: number;
  level: ReadinessLevel;
  items: ReadinessItem[];
}

export interface RouteReadiness {
  score: number;
  level: ReadinessLevel;
  verdict: string;
  physical: ReadinessBlock;
  technical: ReadinessBlock;
  actions: string[];
  plan: WeekBlock[];
}
