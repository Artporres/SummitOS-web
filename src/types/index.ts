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

export type AltitudeExperience = 'none' | 'some' | 'experienced';
export type BiologicalSex = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type CardioLevel = '<30' | '30-60' | '60-120' | '120-180' | '180+';
export type CardioType = 'running' | 'hiking' | 'mixed';

export interface SummitPrepInput {
  age: number;
  weightKg: number;
  bodyFatPct: number;
  trainingDaysPerWeek: number;
  altitudeExperience: AltitudeExperience;
  packWeightKg: number;
  biologicalSex?: BiologicalSex;
  heightCm?: number;
  continuousCardioMinutes?: CardioLevel;
  cardioType?: CardioType;
  fiveKmTimeMinutes?: number;
  ascent500mTimeMinutes?: number;
  trainedAtAltitude?: boolean;
  stepUpsWithPack?: number;
  maxBodyweightSquats?: number;
  eccentricTraining?: boolean;
  maxAltitudeReached?: number;
  altitudeSymptoms?: boolean;
  daysAbove3000m?: number;
}

export type ReadinessLevel = 'red' | 'orange' | 'green';

export interface WeekBlock {
  weekRange: string;
  phase: string;
  emoji: string;
  fuerza: string;
  cardio: string;
  desnivel: string;
  nota: string;
}

export interface SummitPrepResult {
  score: number;
  readiness: ReadinessLevel;
  readinessLabel: string;
  risks: string[];
  plan: WeekBlock[];
}

export interface SubScores {
  endurance: number;
  strength: number;
  altitude: number;
}

export interface SummitPrepSubResult {
  finalScore: number;
  subScores: SubScores;
  weights: SubScores;
  diagnosis: string;
  readiness: ReadinessLevel;
  readinessLabel: string;
}
