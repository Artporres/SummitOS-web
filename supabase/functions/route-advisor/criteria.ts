// Contract between the Edge Function and the web app. Keep it free of imports.

export const COUNTRIES = [
  'Albania',
  'Alemania',
  'Andorra',
  'Argentina',
  'Australia',
  'Austria',
  'Bolivia',
  'Bosnia y Herzegovina',
  'Brasil',
  'Bulgaria',
  'Bután',
  'Canadá',
  'Chile',
  'Colombia',
  'Corea del Sur',
  'Croacia',
  'Ecuador',
  'EE. UU.',
  'Eslovaquia',
  'Eslovenia',
  'España',
  'Etiopía',
  'Francia',
  'Georgia',
  'Grecia',
  'India',
  'Indonesia',
  'Irán',
  'Irlanda',
  'Islandia',
  'Islas Feroe',
  'Israel',
  'Italia',
  'Japón',
  'Jordania',
  'Kenia',
  'Kirguistán',
  'Lesoto',
  'Malasia',
  'Marruecos',
  'Montenegro',
  'Nepal',
  'Noruega',
  'Nueva Zelanda',
  'Omán',
  'Pakistán',
  'Perú',
  'Polonia',
  'Portugal',
  'Reino Unido',
  'Rumanía',
  'Rusia',
  'Sudáfrica',
  'Suecia',
  'Suiza',
  'Tanzania',
  'Tayikistán',
  'Tíbet',
  'Turquía',
  'Uganda',
  'Venezuela',
  'Vietnam',
] as const;

export const AREAS = [
  'Andes',
  'Patagonia',
  'Cordillera Blanca',
  'Sierra Nevada (California)',
  'Montañas Rocosas',
  'Cascadas (EE. UU.)',
  'Apalaches',
  'Alpes',
  'Dolomitas',
  'Pirineos',
  'Picos de Europa',
  'Cordillera Cantábrica',
  'Sierra de Gredos',
  'Sistema Central',
  'Camino de Santiago',
  'Balcanes',
  'Alpes Dináricos',
  'Cárpatos',
  'Tierras Altas de Escocia',
  'Cáucaso',
  'Atlas',
  'Himalaya',
  'Karakórum',
  'Pamir-Alái',
  'Tian Shan',
  'Drakensberg',
  'Montañas Simien',
  'Alpes del Sur',
  'Alpes Australianos',
] as const;

export const LANDSCAPES = [
  'lagos', 'glaciares', 'costa', 'desierto', 'selva', 'bosque', 'volcanes', 'cascadas', 'cañones', 'patrimonio',
] as const;

export const EFFORTS = ['suave', 'moderado', 'exigente', 'extremo'] as const;
export const DAILY_GAINS = ['bajo', 'moderado'] as const;
export const TECHNICAL_LEVELS = ['senderismo', 'montaña'] as const;

export type Country = (typeof COUNTRIES)[number];
export type Area = (typeof AREAS)[number];
export type Landscape = (typeof LANDSCAPES)[number];
export type Effort = (typeof EFFORTS)[number];
export type DailyGain = (typeof DAILY_GAINS)[number];
export type TechnicalLevel = (typeof TECHNICAL_LEVELS)[number];

export interface RouteCriteria {
  countries: Country[];
  areas: Area[];
  landscapes: Landscape[];
  months: number[];
  minDays: number | null;
  maxDays: number | null;
  efforts: Effort[];
  maxDailyGain: DailyGain | null;
  maxTechnical: TechnicalLevel | null;
  maxAltitudeM: number | null;
  /** Wishes the catalogue has no data for, shown to the user as ignored */
  notSupported: string[];
}

export const MAX_QUERY_LENGTH = 300;
const MAX_NOT_SUPPORTED = 4;
const MAX_NOT_SUPPORTED_LENGTH = 60;

const list = (values: readonly string[]) => ({ type: 'array', items: { type: 'string', enum: values } });
const nullable = (type: string) => ({ type: [type, 'null'] });
const nullableEnum = (values: readonly string[]) => ({ type: ['string', 'null'], enum: [...values, null] });

export const CRITERIA_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'countries', 'areas', 'landscapes', 'months', 'minDays', 'maxDays', 'efforts',
    'maxDailyGain', 'maxTechnical', 'maxAltitudeM', 'notSupported',
  ],
  properties: {
    countries: list(COUNTRIES),
    areas: list(AREAS),
    landscapes: list(LANDSCAPES),
    months: { type: 'array', items: { type: 'integer' } },
    minDays: nullable('integer'),
    maxDays: nullable('integer'),
    efforts: list(EFFORTS),
    maxDailyGain: nullableEnum(DAILY_GAINS),
    maxTechnical: nullableEnum(TECHNICAL_LEVELS),
    maxAltitudeM: nullable('integer'),
    notSupported: { type: 'array', items: { type: 'string' } },
  },
};

function pick<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  return Array.isArray(value) ? [...new Set(value.filter((v): v is T => allowed.includes(v as T)))] : [];
}

function pickOne<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  return allowed.includes(value as T) ? (value as T) : null;
}

function integer(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;
}

/** Drops anything outside the contract, so model output is never trusted as is. */
export function sanitizeCriteria(raw: unknown): RouteCriteria {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  let minDays = integer(r.minDays, 1, 100);
  let maxDays = integer(r.maxDays, 1, 100);
  if (minDays !== null && maxDays !== null && minDays > maxDays) [minDays, maxDays] = [maxDays, minDays];
  return {
    countries: pick(r.countries, COUNTRIES),
    areas: pick(r.areas, AREAS),
    landscapes: pick(r.landscapes, LANDSCAPES),
    months: Array.isArray(r.months)
      ? [...new Set(r.months.filter((m): m is number => integer(m, 1, 12) !== null))].sort((a, b) => a - b)
      : [],
    minDays,
    maxDays,
    efforts: pick(r.efforts, EFFORTS),
    maxDailyGain: pickOne(r.maxDailyGain, DAILY_GAINS),
    maxTechnical: pickOne(r.maxTechnical, TECHNICAL_LEVELS),
    maxAltitudeM: integer(r.maxAltitudeM, 100, 9000),
    notSupported: Array.isArray(r.notSupported)
      ? r.notSupported
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, MAX_NOT_SUPPORTED)
          .map((s) => s.trim().slice(0, MAX_NOT_SUPPORTED_LENGTH))
      : [],
  };
}
