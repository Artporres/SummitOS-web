import { MountainProfile } from '../types';

export interface Option<T> {
  value: T;
  label: string;
  hint?: string;
}

type Options<K extends keyof MountainProfile> = Option<MountainProfile[K]>[];

// Range options store one representative value inside the range, used for scoring.

export const TRAINING_OPTIONS: Options<'trainingDaysPerWeek'> =
  [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }));

export const OUTING_OPTIONS: Options<'longestOutingHours'> = [
  { value: 1, label: 'Menos de 2 h' },
  { value: 3, label: '2-4 h' },
  { value: 5, label: '4-6 h' },
  { value: 7, label: '6-8 h' },
  { value: 9, label: 'Más de 8 h' },
];

export const GAIN_OPTIONS: Options<'maxDailyGainM'> = [
  { value: 150, label: 'Menos de 300 m' },
  { value: 450, label: '300-600 m' },
  { value: 800, label: '600-1.000 m' },
  { value: 1250, label: '1.000-1.500 m' },
  { value: 1700, label: 'Más de 1.500 m' },
];

export const CONSECUTIVE_OPTIONS: Options<'consecutiveDays'> = [
  { value: 0, label: 'Nunca' },
  { value: 1, label: '1 día' },
  { value: 2, label: '2-3 días' },
  { value: 4, label: '4-6 días' },
  { value: 7, label: '7 o más' },
];

export const TERRAIN_OPTIONS: Options<'terrain'> = [
  { value: 0, label: 'Sendero marcado', hint: 'Caminos claros, sin pasos difíciles' },
  { value: 1, label: 'Montaña pedregosa', hint: 'Pedreras, pendiente fuerte, algún paso expuesto' },
  { value: 2, label: 'Trepada o cables', hint: 'Uso de manos, crestas, vía ferrata' },
  { value: 3, label: 'Glaciar o cuerda', hint: 'Progresión encordada sobre hielo o nieve' },
];

export const NAVIGATION_OPTIONS: Options<'navigation'> = [
  { value: 0, label: 'Sigo las señales', hint: 'Necesito que la ruta esté marcada' },
  { value: 1, label: 'Uso un track GPS', hint: 'Sigo un track y sé volver si me salgo' },
  { value: 2, label: 'Mapa y brújula', hint: 'Me oriento con niebla y sin sendero' },
];

export const EQUIPMENT_OPTIONS: Options<'equipment'> = [
  { value: 0, label: 'Ninguno', hint: 'Solo bastones y botas' },
  { value: 1, label: 'Crampones y piolet', hint: 'Los he usado y sé autodetenerme' },
  { value: 2, label: 'Cuerda y rescate en grietas', hint: 'Sé encordarme y sacar a un compañero' },
];

export const SLEPT_ALTITUDE_OPTIONS: Options<'sleptAltitudeM'> = [
  { value: 1000, label: 'Menos de 2.000 m' },
  { value: 2500, label: '2.000-3.000 m' },
  { value: 3500, label: '3.000-4.000 m' },
  { value: 4500, label: '4.000-5.000 m' },
  { value: 5200, label: 'Más de 5.000 m' },
];

export const SYMPTOM_OPTIONS: Options<'altitudeSymptoms'> = [
  { value: 'none', label: 'No, o nunca he subido tanto' },
  { value: 'mild', label: 'Leves', hint: 'Dolor de cabeza, mal sueño o náuseas que pasaron' },
  { value: 'severe', label: 'Graves', hint: 'Tuve que descender o recibir atención médica' },
];

export const AUTONOMY_OPTIONS: Options<'autonomy'> = [
  { value: 0, label: 'Con guía o grupo organizado' },
  { value: 1, label: 'Con alguien más experto' },
  { value: 2, label: 'Por mi cuenta', hint: 'Planifico, leo el parte meteorológico y sé gestionar una emergencia' },
];

/** Upper end of each range; the last option has no upper end */
const GAIN_TOPS = [300, 600, 1000, 1500, Infinity];
const OUTING_TOPS = [2, 4, 6, 8, Infinity];

/** Route figures are estimates, so only a clear excess counts */
const EXCESS_MARGIN = 1.1;

const topOf = (options: Option<number>[], tops: number[], value: number) =>
  tops[options.findIndex((o) => o.value === value)] ?? Infinity;

/** Whether a day's climb is clearly more than the person has ever done */
export const exceedsGain = (profile: MountainProfile, gainM: number) =>
  gainM > topOf(GAIN_OPTIONS, GAIN_TOPS, profile.maxDailyGainM) * EXCESS_MARGIN;

/** Whether a day is clearly longer than the person has ever walked */
export const exceedsHours = (profile: MountainProfile, hours: number) =>
  hours > topOf(OUTING_OPTIONS, OUTING_TOPS, profile.longestOutingHours) * EXCESS_MARGIN;

export const NUMBER_LIMITS = {
  age: { min: 14, max: 90 },
  weightKg: { min: 35, max: 200 },
  packWeightKg: { min: 0, max: 40 },
} as const;

const REQUIRED_KEYS: (keyof MountainProfile)[] = [
  'age', 'weightKg', 'packWeightKg',
  'trainingDaysPerWeek', 'longestOutingHours', 'maxDailyGainM', 'consecutiveDays',
  'terrain', 'navigation', 'equipment', 'sleptAltitudeM', 'altitudeSymptoms', 'autonomy',
];

export function isAnswered(form: Partial<MountainProfile>, key: keyof MountainProfile): boolean {
  const value = form[key];
  if (value === undefined || value === null) return false;
  if (key === 'age' || key === 'weightKg' || key === 'packWeightKg') {
    const { min, max } = NUMBER_LIMITS[key];
    return typeof value === 'number' && value >= min && value <= max;
  }
  return true;
}

export function missingAnswers(form: Partial<MountainProfile>): (keyof MountainProfile)[] {
  return REQUIRED_KEYS.filter((key) => !isAnswered(form, key));
}

export function isCompleteProfile(form: Partial<MountainProfile>): form is MountainProfile {
  return missingAnswers(form).length === 0;
}

export function optionLabel<T>(options: Option<T>[], value: T): string {
  return options.find((o) => o.value === value)?.label ?? String(value);
}
