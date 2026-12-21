import { SummitPrepInput } from '../types';

const OPTIONAL_KEYS: (keyof SummitPrepInput)[] = [
  'biologicalSex',
  'heightCm',
  'continuousCardioMinutes',
  'cardioType',
  'fiveKmTimeMinutes',
  'ascent500mTimeMinutes',
  'trainedAtAltitude',
  'stepUpsWithPack',
  'maxBodyweightSquats',
  'eccentricTraining',
  'maxAltitudeReached',
  'altitudeSymptoms',
  'daysAbove3000m',
];

const CORE_COUNT = 6;
const TOTAL = CORE_COUNT + OPTIONAL_KEYS.length; // 19

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'boolean') return true;
  if (typeof value === 'string') return value.length > 0;
  return false;
}

export function computeProfileCompletion(profile: SummitPrepInput): number {
  let filled = CORE_COUNT;
  for (const key of OPTIONAL_KEYS) {
    if (isFilled(profile[key])) filled++;
  }
  return Math.round((filled / TOTAL) * 100);
}
