import { TrekRoute } from '../types';

export type Season = 'primavera' | 'verano' | 'otoño' | 'invierno';
export type WeatherVerdict = 'ideal' | 'bueno' | 'difícil' | 'cerrado';

export interface SeasonWeather {
  emoji: string;
  tempLow: number;   // °C at ~base/trailhead altitude
  tempHigh: number;  // °C at ~base/trailhead altitude
  precip: string;
  wind: string;
  verdict: WeatherVerdict;
  notes: string;
}

export interface RouteWeather {
  seasons: Record<Season, SeasonWeather>;
  currentSeason: Season;
}

// ── Altitude lapse rate ─────────────────────────────────────────────────────
// Standard: -6.5°C per 1000m of altitude gain
export function tempAtAltitude(baseTempC: number, baseAltM: number, targetAltM: number): number {
  const delta = ((targetAltM - baseAltM) / 1000) * 6.5;
  return Math.round(baseTempC - delta);
}

// ── Current calendar season ──────────────────────────────────────────────────
export function getCurrentSeason(latitude: number): Season {
  const month = new Date().getMonth(); // 0-11
  const isNorthern = latitude >= 0;

  if (isNorthern) {
    if (month >= 2 && month <= 4) return 'primavera';
    if (month >= 5 && month <= 7) return 'verano';
    if (month >= 8 && month <= 10) return 'otoño';
    return 'invierno';
  } else {
    if (month >= 2 && month <= 4) return 'otoño';
    if (month >= 5 && month <= 7) return 'invierno';
    if (month >= 8 && month <= 10) return 'primavera';
    return 'verano';
  }
}

// ── Climate zone detection ───────────────────────────────────────────────────
type ClimateZone =
  | 'himalaya_monsoon'
  | 'tropical_mountain'
  | 'temperate_alpine'
  | 'nordic'
  | 'mediterranean'
  | 'central_asia_dry'
  | 'coastal_atlantic'
  | 'east_africa'
  | 'south_america_dry'
  | 'oceania'
  | 'jungle';

function detectZone(route: TrekRoute): ClimateZone {
  const { type, coordinates, maxAltitude } = route;
  const lat = coordinates.latitude;
  const lon = coordinates.longitude;

  if (type === 'jungle') return 'jungle';

  // Himalaya / Karakoram monsoon belt
  if (lat >= 26 && lat <= 38 && lon >= 70 && lon <= 98) return 'himalaya_monsoon';

  // Tropical / equatorial mountains (Andes tropics, East Africa, SE Asia)
  if (Math.abs(lat) <= 18) return 'tropical_mountain';

  // Scandinavia, Iceland, Alaska-like
  if (lat >= 60 || lat <= -54) return 'nordic';

  // British Isles + coastal Atlantic (Ireland, Scotland, Norway coast)
  if (lat >= 50 && lat <= 62 && lon >= -12 && lon <= 4) return 'coastal_atlantic';

  // East Africa (Kilimanjaro, Ruwenzori region)
  if (lat >= -12 && lat <= 16 && lon >= 28 && lon <= 44) return 'east_africa';

  // Mediterranean + Balkans + Turkey
  if (lat >= 35 && lat <= 47 && lon >= -5 && lon <= 37 && maxAltitude < 4000) return 'mediterranean';

  // Central Asia dry (Tian Shan, Pamir, Fann, Caucasus)
  if (lat >= 36 && lat <= 48 && lon >= 44 && lon <= 82) return 'central_asia_dry';

  // New Zealand + Tasmania
  if (lat <= -35 && lon >= 140) return 'oceania';

  // Andes dry (Bolivia, N Chile, Peru highlands)
  if (lon >= -82 && lon <= -58 && lat >= -40 && lat <= -8) return 'south_america_dry';

  // Default: temperate alpine (Alps, Pyrenees, Rockies, Canadian Rockies, etc.)
  return 'temperate_alpine';
}

// ── Weather templates ────────────────────────────────────────────────────────

const HIMALAYA_MONSOON: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌤',
    tempLow: 5, tempHigh: 18,
    precip: 'Precipitación baja · Pre-monzón', wind: 'Moderado en cimas',
    verdict: 'ideal',
    notes: 'Mejor ventana: marzo-mayo. Cielos despejados y trails accesibles.',
  },
  verano: {
    emoji: '🌧',
    tempLow: 10, tempHigh: 22,
    precip: 'Monzón · Lluvias intensas diarias', wind: 'Suave en valles',
    verdict: 'difícil',
    notes: 'Monzón activo. Rutas con lodo, riesgo de aludes de barro y crecidas.',
  },
  otoño: {
    emoji: '🌟',
    tempLow: 2, tempHigh: 16,
    precip: 'Escasa · Post-monzón', wind: 'Moderado',
    verdict: 'ideal',
    notes: 'Post-monzón: visibilidad excepcional. Segunda mejor ventana del año.',
  },
  invierno: {
    emoji: '❄️',
    tempLow: -15, tempHigh: 2,
    precip: 'Nevada en alta montaña', wind: 'Fuerte en altitud',
    verdict: 'cerrado',
    notes: 'La mayoría de pasos de alta montaña están nevados o cerrados.',
  },
};

const TROPICAL_MOUNTAIN: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌦',
    tempLow: 8, tempHigh: 20,
    precip: 'Lluvias moderadas', wind: 'Suave',
    verdict: 'bueno',
    notes: 'Temporada húmeda en transición. Tardes con chubascos frecuentes.',
  },
  verano: {
    emoji: '☀️',
    tempLow: 6, tempHigh: 22,
    precip: 'Época seca relativa', wind: 'Suave a moderado',
    verdict: 'ideal',
    notes: 'Mejor época para la mayoría de cumbres tropicales. Amaneceres espectaculares.',
  },
  otoño: {
    emoji: '🌧',
    tempLow: 9, tempHigh: 20,
    precip: 'Lluvias frecuentes', wind: 'Suave',
    verdict: 'bueno',
    notes: 'Inicio de lluvias. Paisajes verdes pero trails resbaladizos.',
  },
  invierno: {
    emoji: '🌧',
    tempLow: 7, tempHigh: 18,
    precip: 'Temporada húmeda principal', wind: 'Moderado',
    verdict: 'difícil',
    notes: 'Alta pluviosidad. Pasos pueden estar inundados en zonas bajas.',
  },
};

const TEMPERATE_ALPINE: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌸',
    tempLow: 0, tempHigh: 14,
    precip: 'Intermitente · Posible nieve tardía', wind: 'Moderado',
    verdict: 'bueno',
    notes: 'Nieve en cotas altas hasta mayo-junio. Ríos con mucho caudal por deshielo.',
  },
  verano: {
    emoji: '☀️',
    tempLow: 8, tempHigh: 22,
    precip: 'Tormentas de tarde ocasionales', wind: 'Suave',
    verdict: 'ideal',
    notes: 'Ventana principal. Días largos, refugios abiertos, trails despejados.',
  },
  otoño: {
    emoji: '🍂',
    tempLow: 2, tempHigh: 14,
    precip: 'Lluvias y primera nieve posible', wind: 'Moderado a fuerte',
    verdict: 'bueno',
    notes: 'Colores espectaculares. Menos gente. Temperaturas más exigentes al amanecer.',
  },
  invierno: {
    emoji: '🌨',
    tempLow: -12, tempHigh: 2,
    precip: 'Nevada frecuente', wind: 'Fuerte en crestas',
    verdict: 'cerrado',
    notes: 'Rutas de alta montaña cerradas. Solo viable con equipo de invierno especializado.',
  },
};

const NORDIC: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌤',
    tempLow: -4, tempHigh: 8,
    precip: 'Nieve en zonas altas', wind: 'Moderado a fuerte',
    verdict: 'difícil',
    notes: 'Días alargándose. Terreno variable: nieve y barro. Equipamiento de invierno necesario.',
  },
  verano: {
    emoji: '🌞',
    tempLow: 4, tempHigh: 18,
    precip: 'Ocasional', wind: 'Moderado',
    verdict: 'ideal',
    notes: 'Sol de medianoche. Ventana corta pero espectacular. Insectos activos en zonas bajas.',
  },
  otoño: {
    emoji: '🍁',
    tempLow: -2, tempHigh: 10,
    precip: 'Lluvia y nieve posible', wind: 'Fuerte',
    verdict: 'difícil',
    notes: 'Otoño ártico llega rápido. Planifica con margen de tiempo extra.',
  },
  invierno: {
    emoji: '❄️',
    tempLow: -25, tempHigh: -5,
    precip: 'Nevada intensa', wind: 'Fuerte · Ventiscas',
    verdict: 'cerrado',
    notes: 'Sólo para expediciones con equipo polar específico.',
  },
};

const MEDITERRANEAN: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌺',
    tempLow: 8, tempHigh: 22,
    precip: 'Lluvias primaverales moderadas', wind: 'Suave',
    verdict: 'ideal',
    notes: 'Excelente época. Flores silvestres, temperaturas agradables y poca gente.',
  },
  verano: {
    emoji: '☀️',
    tempLow: 18, tempHigh: 38,
    precip: 'Muy seco', wind: 'Calima posible',
    verdict: 'difícil',
    notes: 'Calor extremo en cotas bajas. Si es alpino, mejor madrugar. Riesgo de incendio.',
  },
  otoño: {
    emoji: '🌤',
    tempLow: 10, tempHigh: 24,
    precip: 'Lluvias de otoño posibles', wind: 'Suave a moderado',
    verdict: 'ideal',
    notes: 'Segunda mejor ventana del año. Temperaturas perfectas para senderismo.',
  },
  invierno: {
    emoji: '🌦',
    tempLow: 2, tempHigh: 14,
    precip: 'Lluvia frecuente en zonas bajas · Nieve en cimas', wind: 'Moderado',
    verdict: 'bueno',
    notes: 'Viable en rutas costeras o de media montaña. Cimas altas pueden estar nevadas.',
  },
};

const COASTAL_ATLANTIC: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌦',
    tempLow: 6, tempHigh: 14,
    precip: 'Lluvia frecuente', wind: 'Moderado a fuerte',
    verdict: 'bueno',
    notes: 'Paisajes verdes intensos. Chubascos rápidos intercalados con sol. Equipo impermeable imprescindible.',
  },
  verano: {
    emoji: '⛅',
    tempLow: 12, tempHigh: 20,
    precip: 'Moderada', wind: 'Suave a moderado',
    verdict: 'ideal',
    notes: 'Mejor época del año. Días largos, sin extremos de temperatura.',
  },
  otoño: {
    emoji: '🌧',
    tempLow: 7, tempHigh: 15,
    precip: 'Lluviosa', wind: 'Fuerte · Vendavales posibles',
    verdict: 'bueno',
    notes: 'Otoño atlántico: hermoso pero impredecible. Llevar chubasquero siempre.',
  },
  invierno: {
    emoji: '🌪',
    tempLow: 2, tempHigh: 10,
    precip: 'Muy lluviosa · Tormentas', wind: 'Fuerte · Vendavales',
    verdict: 'difícil',
    notes: 'Condiciones más duras pero senderos abiertos. Solo para caminantes experimentados.',
  },
};

const EAST_AFRICA: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌧',
    tempLow: 8, tempHigh: 20,
    precip: 'Temporada de lluvias larga', wind: 'Suave',
    verdict: 'difícil',
    notes: 'Lluvias de marzo a mayo. Terreno muy resbaladizo en las laderas inferiores.',
  },
  verano: {
    emoji: '☀️',
    tempLow: 5, tempHigh: 22,
    precip: 'Época seca principal', wind: 'Moderado',
    verdict: 'ideal',
    notes: 'Mejor ventana: junio-octubre. Cielos despejados y buen acceso a las cimas.',
  },
  otoño: {
    emoji: '🌦',
    tempLow: 9, tempHigh: 22,
    precip: 'Lluvias cortas del este', wind: 'Suave',
    verdict: 'bueno',
    notes: 'Lluvias breves. Generalmente no impiden el ascenso si se planifica bien.',
  },
  invierno: {
    emoji: '☀️',
    tempLow: 4, tempHigh: 22,
    precip: 'Época seca', wind: 'Moderado a fuerte en cimas',
    verdict: 'ideal',
    notes: 'Diciembre-febrero también es buena ventana. Fríos nocturnos intensos en cimas.',
  },
};

const CENTRAL_ASIA_DRY: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌷',
    tempLow: 5, tempHigh: 18,
    precip: 'Lluvias moderadas de primavera', wind: 'Moderado',
    verdict: 'bueno',
    notes: 'Deshielo y flores silvestres. Ríos con caudal alto. Buen acceso a valles bajos.',
  },
  verano: {
    emoji: '☀️',
    tempLow: 10, tempHigh: 28,
    precip: 'Muy seco', wind: 'Moderado · Tormentas eléctricas ocasionales',
    verdict: 'ideal',
    notes: 'Ventana principal: julio-agosto. Cielos azules intensos y trails secos.',
  },
  otoño: {
    emoji: '🍂',
    tempLow: 2, tempHigh: 16,
    precip: 'Escasa', wind: 'Moderado a fuerte',
    verdict: 'bueno',
    notes: 'Buena visibilidad. Comienza el frío nocturno. Nieve posible en pasos altos en octubre.',
  },
  invierno: {
    emoji: '❄️',
    tempLow: -20, tempHigh: -2,
    precip: 'Nevada moderada', wind: 'Fuerte',
    verdict: 'cerrado',
    notes: 'Pasos de alta montaña inaccesibles. Temperaturas extremas en zonas continentales.',
  },
};

const OCEANIA: Record<Season, SeasonWeather> = {
  primavera: {  // Sep-Nov in southern hemisphere
    emoji: '🌱',
    tempLow: 5, tempHigh: 16,
    precip: 'Lluvia frecuente', wind: 'Moderado a fuerte',
    verdict: 'bueno',
    notes: 'Senderos abriendo después del invierno. Tiempo muy cambiante en la South Island.',
  },
  verano: {  // Dec-Feb
    emoji: '☀️',
    tempLow: 10, tempHigh: 22,
    precip: 'Moderada', wind: 'Moderado',
    verdict: 'ideal',
    notes: 'Temporada principal. Los Great Walks más famosos requieren reserva anticipada.',
  },
  otoño: {  // Mar-May
    emoji: '🍂',
    tempLow: 4, tempHigh: 18,
    precip: 'Moderada a alta', wind: 'Moderado',
    verdict: 'bueno',
    notes: 'Menos masificado. Colores de otoño espectaculares. Clima variable.',
  },
  invierno: {  // Jun-Aug
    emoji: '❄️',
    tempLow: -5, tempHigh: 10,
    precip: 'Nevada en altitud', wind: 'Fuerte',
    verdict: 'cerrado',
    notes: 'La mayoría de Great Walks cerrados o con condiciones de invierno exigentes.',
  },
};

const SOUTH_AMERICA_DRY: Record<Season, SeasonWeather> = {
  primavera: {  // Sep-Nov
    emoji: '💨',
    tempLow: -5, tempHigh: 14,
    precip: 'Seco · Posibles vientos fuertes', wind: 'Fuerte en altiplano',
    verdict: 'bueno',
    notes: 'Temporada seca en el altiplano. Vientos del Pacífico pueden ser intensos.',
  },
  verano: {  // Dec-Feb
    emoji: '🌧',
    tempLow: 5, tempHigh: 18,
    precip: 'Temporada de lluvias (altiplano)', wind: 'Moderado',
    verdict: 'difícil',
    notes: 'Lluvias de verano en Andes centrales. Mejor en el sur de Patagonia en cambio.',
  },
  otoño: {  // Mar-May
    emoji: '🌤',
    tempLow: -2, tempHigh: 16,
    precip: 'Moderada', wind: 'Moderado',
    verdict: 'ideal',
    notes: 'Excelente ventana. Menos calor, menos lluvia, cielos despejados en Andes.',
  },
  invierno: {  // Jun-Aug
    emoji: '☀️',
    tempLow: -12, tempHigh: 10,
    precip: 'Época seca (Andes centrales)', wind: 'Moderado a fuerte',
    verdict: 'ideal',
    notes: 'Paradoja andina: invierno = época seca en Bolivia y Perú. Cielos perfectos, temperaturas extremas.',
  },
};

const JUNGLE: Record<Season, SeasonWeather> = {
  primavera: {
    emoji: '🌿',
    tempLow: 18, tempHigh: 30,
    precip: 'Alta · Lluvias tropicales', wind: 'Calma',
    verdict: 'difícil',
    notes: 'Humedad extrema. Trails resbaladizos. Solo para expediciones preparadas.',
  },
  verano: {
    emoji: '☀️',
    tempLow: 20, tempHigh: 34,
    precip: 'Moderada · Temporada más seca', wind: 'Brisa',
    verdict: 'ideal',
    notes: 'Mejor ventana en selva. Menos lluvia pero calor intenso. Hidratación crítica.',
  },
  otoño: {
    emoji: '🌧',
    tempLow: 18, tempHigh: 28,
    precip: 'Alta', wind: 'Calma',
    verdict: 'bueno',
    notes: 'Lluvias frecuentes pero paisajes exuberantes. Temperatura más tolerable.',
  },
  invierno: {
    emoji: '🌦',
    tempLow: 16, tempHigh: 28,
    precip: 'Moderada a alta', wind: 'Calma a brisa',
    verdict: 'bueno',
    notes: 'Relativa mejora en algunas regiones tropicales. Consultar temporada local específica.',
  },
};

// ── Main export ──────────────────────────────────────────────────────────────

export function getWeatherProfile(route: TrekRoute): RouteWeather {
  const zone = detectZone(route);
  const currentSeason = getCurrentSeason(route.coordinates.latitude);

  const seasonMap: Record<ClimateZone, Record<Season, SeasonWeather>> = {
    himalaya_monsoon: HIMALAYA_MONSOON,
    tropical_mountain: TROPICAL_MOUNTAIN,
    temperate_alpine: TEMPERATE_ALPINE,
    nordic: NORDIC,
    mediterranean: MEDITERRANEAN,
    coastal_atlantic: COASTAL_ATLANTIC,
    east_africa: EAST_AFRICA,
    central_asia_dry: CENTRAL_ASIA_DRY,
    oceania: OCEANIA,
    south_america_dry: SOUTH_AMERICA_DRY,
    jungle: JUNGLE,
  };

  return {
    seasons: seasonMap[zone],
    currentSeason,
  };
}

// ── Stage altitude weather description ───────────────────────────────────────
export interface StageWeatherInfo {
  emoji: string;
  tempRangeStr: string;    // e.g. "-3°C a +4°C"
  risk: string | null;     // e.g. "⚠️ Hipotermia nocturna posible"
  windNote: string | null;
}

export function getStageWeather(
  route: TrekRoute,
  stageAltM: number,
): StageWeatherInfo {
  const { seasons, currentSeason } = getWeatherProfile(route);
  const base = seasons[currentSeason];

  // Adjust temperatures for stage altitude vs trailhead (~1500m assumed)
  const baseAlt = 1500;
  const adjustedLow = tempAtAltitude(base.tempLow, baseAlt, stageAltM);
  const adjustedHigh = tempAtAltitude(base.tempHigh, baseAlt, stageAltM);

  const tempStr = `${adjustedLow}°C a ${adjustedHigh > 0 ? '+' : ''}${adjustedHigh}°C`;

  let risk: string | null = null;
  if (adjustedLow < -10) risk = '🥶 Riesgo de hipotermia · Aislamiento imprescindible';
  else if (adjustedLow < 0) risk = '⚠️ Temperaturas bajo cero en la noche';
  else if (stageAltM > 5000) risk = '🫁 Hipoxia severa · Aclimatación estricta';
  else if (stageAltM > 4000) risk = '🫧 Altitud elevada · Vigila síntomas de AMS';
  else if (stageAltM > 3000) risk = '💧 Hidratación más importante en altitud';

  let windNote: string | null = null;
  if (stageAltM > 4500) windNote = '💨 Viento fuerte probable en cresta/cima';
  else if (base.wind.toLowerCase().includes('fuerte')) windNote = `💨 ${base.wind}`;

  return {
    emoji: base.emoji,
    tempRangeStr: tempStr,
    risk,
    windNote,
  };
}
