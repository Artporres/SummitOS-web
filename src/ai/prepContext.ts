import type { MountainProfile, ReadinessItem, RouteReadiness, TrekRoute } from '../types';
import { findKeyStages, findPriorities, rateStages } from '../utils/prepInsights';
import type { NextMountain } from '../utils/prepInsights';
import { EQUIPMENT_OPTIONS, NAVIGATION_OPTIONS, optionLabel } from '../utils/profileQuestions';
import { isGuideMandatory, levelFor } from '../utils/readiness';

/** Actions whose on-screen text would reveal body weight or altitude symptoms */
const NEUTRAL_ACTIONS: Record<string, string> = {
  pack: 'Aligera la mochila hasta el 20% de tu peso.',
  altitude: 'Reserva días de aclimatación y duerme antes a una altitud intermedia.',
};

const describeItem = (i: ReadinessItem) => ({ id: i.id, apartado: i.label, nota: i.score, tiene: i.yours, pideLaRuta: i.required });

/**
 * Everything sent to the AI provider. Leaves out age, weight, altitude symptoms and completed routes;
 * for what the person already does well, only the name of the item is sent.
 */
export function buildPrepContext(
  profile: MountainProfile, route: TrekRoute, readiness: RouteReadiness, next: NextMountain | null,
) {
  const stages = rateStages(profile, route, readiness);
  const priorities = findPriorities(readiness);
  const items = [...readiness.technical.items, ...readiness.physical.items];
  const isWeak = (i: ReadinessItem) => levelFor(i.score) !== 'green' || priorities.includes(i);
  const isLong = stages.length > 20;

  return {
    ruta: {
      nombre: route.name,
      pais: route.country,
      zona: route.region,
      dias: route.durationDays,
      km: route.totalDistance,
      desnivelTotalM: route.elevationGain,
      desnivelEsMinimo: Boolean(route.gainIsMinimum),
      altitudMaximaM: route.maxAltitude,
      temporada: route.bestSeason,
      materialNecesario: optionLabel(EQUIPMENT_OPTIONS, route.requirements.equipment),
      orientacion: optionLabel(NAVIGATION_OPTIONS, route.requirements.navigation),
      zonaRemota: route.requirements.remote,
      riesgos: route.keyRisks,
      permisos: route.permitsRequired,
      guiaObligatorio: isGuideMandatory(route),
      descripcion: route.shortDescription,
      aviso: route.notice ? { nivel: route.notice.level, texto: route.notice.text, revisado: route.notice.checkedAt } : null,
      confianzaDatos: route.dataConfidence,
      etapasSoloDelTramo: route.stagesSection ?? null,
    },
    etapas: stages.map(({ stage, exceedsGain, exceedsHours }) => ({
      dia: stage.day,
      nombre: stage.name,
      km: stage.distanceKm,
      subidaM: stage.elevationGain,
      bajadaM: stage.elevationLoss,
      horas: stage.estimatedHours.join('-'),
      superaTuDesnivel: exceedsGain,
      superaTusHoras: exceedsHours,
      // Long trails leave out the notes to keep the request small.
      ...(isLong ? {} : { noche: stage.accommodation, nota: stage.highlight }),
    })),
    etapasClave: findKeyStages(profile, route, readiness).map((k) => ({
      dia: k.stage.day, superaTuDesnivel: k.exceedsGain, superaTusHoras: k.exceedsHours, pruebaDeAltitud: k.isAltitudeTest,
    })),
    evaluacion: {
      puntuacion: readiness.score,
      veredicto: readiness.verdict,
      puntosDebiles: items.filter(isWeak).map(describeItem),
      puntosFuertes: items.filter((i) => !isWeak(i)).map((i) => i.label),
    },
    prioridades: priorities.map((i) => ({ id: i.id, apartado: i.label, accion: NEUTRAL_ACTIONS[i.id] ?? i.action })),
    proximaMontana: next && {
      nombre: next.route.name,
      pais: next.route.country,
      puntuacionDeLaPersona: next.score,
      aSuAlcance: next.isWithinReach,
      practica: next.practises,
      comparacion: next.comparison.map((c) => ({ dato: c.label, proximaMontana: c.step, rutaObjetivo: c.goal })),
    },
  };
}

export type PrepContext = ReturnType<typeof buildPrepContext>;
