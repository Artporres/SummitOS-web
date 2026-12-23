import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { isAiAvailable } from '../ai/client';
import { stagesByRoute } from '../data/stages';
import { usePrepAssistant } from '../hooks/usePrepAssistant';
import { useReadiness } from '../hooks/useReadiness';
import { useSheet } from '../hooks/useSheet';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors, LEVEL_COLORS, LEVEL_TEXT_COLORS } from '../theme/colors';
import { ui } from '../theme/ui';
import type { MountainProfile, ReadinessBlock, ReadinessItem, RouteReadiness, TrekRoute, WeekBlock } from '../types';
import { formatCountries, formatDays, formatList } from '../utils/format';
import { idsWithStatus } from '../utils/myRoutes';
import { findKeyStages, findNextMountain, findPriorities, stageReasons } from '../utils/prepInsights';
import type { NextMountain } from '../utils/prepInsights';
import { READY_SCORE, levelFor } from '../utils/readiness';
import { AssistantPanel } from './AssistantPanel';
import { Icon } from './Icon';
import { RouteNoticeCard } from './RouteNoticeCard';
import { LinkRow, ScoreFigure } from './RouteRow';
import { RouteShape } from './RouteShape';
import { Sheet } from './Sheet';

export function RoutePrep({ route }: { route: TrekRoute }) {
  const { profile, profileDraft } = useUserProfileStore();
  const readiness = useReadiness(profile, route);
  if (profile && readiness) return <Prep profile={profile} route={route} readiness={readiness} />;
  return (
    <>
      <div style={{ ...ui.content, gap: 10 }}>
        <h2 style={ui.h2}>{profileDraft ? 'Actualiza tu perfil' : '¿Estás preparado para esta ruta?'}</h2>
        <p style={ui.body}>
          {profileDraft
            ? 'El cuestionario ha cambiado. Complétalo para ver qué te falta para esta ruta.'
            : 'Responde 10 preguntas sobre lo que ya has hecho y verás qué te falta y cómo prepararlo.'}
        </p>
      </div>
      <div style={ui.footer}>
        <Link to="/profile/edit" style={ui.primary}>{profileDraft ? 'Actualizar perfil' : 'Crear perfil'}</Link>
      </div>
    </>
  );
}

/** The app decides every fact here. What the AI writes stays inside its own panel. */
function Prep({ profile, route, readiness }: { profile: MountainProfile; route: TrekRoute; readiness: RouteReadiness }) {
  const myRoutes = useUserProfileStore((s) => s.myRoutes);
  const { openSheet, open, close } = useSheet();
  const next = useMemo(
    () => findNextMountain(profile, route, readiness, idsWithStatus(myRoutes, 'completed')),
    [profile, route, readiness, myRoutes],
  );
  const priorities = useMemo(() => findPriorities(readiness), [readiness]);
  const keyStages = useMemo(() => findKeyStages(profile, route, readiness), [profile, route, readiness]);
  const assistant = usePrepAssistant(profile, route, readiness, next);
  const isReady = readiness.level === 'green';
  const needsDoctor = profile.altitudeSymptoms === 'severe' && readiness.technical.items.some((i) => i.id === 'altitude');

  return (
    <>
      <div style={ui.content}>
        {route.notice && <RouteNoticeCard notice={route.notice} />}
        <Score readiness={readiness} onExplain={() => open('score')} />

        <section>
          <h2 style={ui.h2}>{isReady ? 'Qué puedes reforzar' : 'Qué te falta'}</h2>
          {needsDoctor && (
            <p role="note" style={{ ...ui.body, marginTop: 12, padding: 16, borderRadius: 16, border: `1px solid ${Colors.danger}`, background: Colors.surface }}>
              Has tenido síntomas graves de altitud. Consulta con un médico especializado en montaña antes de volver a subir.
            </p>
          )}
          {priorities.length === 0 && (
            <p style={{ ...ui.body, marginTop: 8 }}>Cumples todo lo que pide esta ruta. Mantén tu actividad habitual y llega descansado.</p>
          )}
          <ul style={ui.list}>
            {priorities.map((item) => <Gap key={item.id} item={item} />)}
            <li style={ui.listItem}>
              <button onClick={() => open('weeks')} style={{ ...ui.row, minHeight: 52, fontSize: 15, fontWeight: 600 }}>
                <span style={{ flex: 1 }}>Plan por semanas</span>
                <Icon name="chevron_right" size={20} color={Colors.text_secondary} />
              </button>
            </li>
          </ul>
        </section>

        {keyStages.length > 0 && (
          <section>
            <h2 style={{ ...ui.h2, marginBottom: 14 }}>{keyStages.length === 1 ? 'Tu etapa clave' : 'Tus etapas clave'}</h2>
            <RouteShape stages={stagesByRoute[route.id] ?? []} height={92} highlight={keyStages.map((k) => k.stage.day)} />
            <ul style={ui.list}>
              {keyStages.map((k) => (
                <li key={k.stage.day} style={ui.listItem}>
                  <LinkRow to={`/route/${route.id}/stages/${k.stage.day}`} title={`${k.stage.day}. ${k.stage.name}`}
                    meta={stageReasons(k) ?? 'De las más exigentes de la ruta'} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {!isReady && <NextStep next={next} />}

        <p style={ui.meta}>
          Orientación basada en tus respuestas, no una garantía de seguridad. Consulta condiciones, parte meteorológico y profesionales locales antes de salir.
        </p>
      </div>

      {isAiAvailable && (
        <div style={ui.footer}>
          <button onClick={() => open('assistant')} style={ui.primary}><Icon name="chat" size={20} /> Preguntar al asistente</button>
        </div>
      )}

      {openSheet === 'score' && (
        <Sheet title="Cómo se calcula" onClose={close}>
          <p style={ui.body}>Tu nota es la más baja de los dos bloques. En la parte técnica manda la habilidad más floja.</p>
          <Block title="Condición física" block={readiness.physical} />
          <Block title="Experiencia técnica" block={readiness.technical} />
        </Sheet>
      )}
      {openSheet === 'weeks' && (
        <Sheet title="Plan por semanas" subtitle="Un ejemplo para adaptar a tu ritmo" onClose={close}>
          {readiness.plan.map((block) => <Weeks key={block.weekRange} block={block} />)}
        </Sheet>
      )}
      {isAiAvailable && openSheet === 'assistant' && (
        <AssistantPanel assistant={assistant} routeName={route.name} priorities={priorities} next={next} needsDoctor={needsDoctor} onClose={close} />
      )}
    </>
  );
}

function Score({ readiness, onExplain }: { readiness: RouteReadiness; onExplain: () => void }) {
  const { score, level, verdict, physical, technical } = readiness;
  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span aria-label={`${score} de 100`} style={{ ...ui.figure, fontSize: 72, lineHeight: 1, letterSpacing: '-0.05em' }}>{score}</span>
        <p style={{ ...ui.h2, flex: 1 }}>{verdict}</p>
      </div>
      <div style={{ position: 'relative', height: 10, marginTop: 20, borderRadius: 5, background: Colors.surface_variant }}>
        <div style={{ width: `${score}%`, height: '100%', borderRadius: 5, background: LEVEL_COLORS[level] }} />
        <div style={{ position: 'absolute', left: `${READY_SCORE}%`, top: -5, width: 2, height: 20, background: Colors.text_primary }} />
      </div>
      <div style={{ ...ui.meta, position: 'relative', marginTop: 10 }}>
        Física {physical.score}, técnica {technical.score}
        <span style={{ position: 'absolute', left: `${READY_SCORE}%`, transform: 'translateX(-9px)', whiteSpace: 'nowrap', fontWeight: 600, color: Colors.text_primary }}>
          {READY_SCORE}, listo
        </span>
      </div>
      <button onClick={onExplain} style={{ ...ui.textButton, marginTop: 6 }}>Cómo se calcula <Icon name="chevron_right" size={18} /></button>
    </section>
  );
}

/** What the person has done against what the route asks for, with the way to close the distance right below */
function Gap({ item }: { item: ReadinessItem }) {
  return (
    <li style={{ ...ui.listItem, padding: '16px 0 18px' }}>
      <h3 style={ui.h3}>{item.label}</h3>
      <Comparison item={item} />
      <p style={{ ...ui.body, marginTop: 10 }}>{item.action}</p>
    </li>
  );
}

function Comparison({ item }: { item: ReadinessItem }) {
  const level = levelFor(item.score);
  return (
    <>
      <div style={{ height: 8, margin: '10px 0 8px', borderRadius: 4, background: Colors.surface_variant }}>
        <div style={{ width: `${item.score}%`, height: '100%', borderRadius: 4, background: LEVEL_COLORS[level] }} />
      </div>
      <dl style={{ display: 'flex', justifyContent: 'space-between', gap: 20, fontSize: 14, lineHeight: 1.4 }}>
        <div><dt style={{ color: Colors.text_secondary }}>Tú</dt><dd style={{ fontWeight: 600 }}>{item.yours}</dd></div>
        <div style={{ textAlign: 'right' }}><dt style={{ color: Colors.text_secondary }}>La ruta pide</dt><dd style={{ fontWeight: 600 }}>{item.required}</dd></div>
      </dl>
    </>
  );
}

function NextStep({ next }: { next: NextMountain | null }) {
  if (!next) {
    return (
      <section>
        <h2 style={ui.h2}>Prueba antes con</h2>
        <p style={{ ...ui.body, marginTop: 8 }}>
          Ninguna ruta del catálogo sirve ahora como paso intermedio para lo que te falta. Empieza por los puntos de arriba.
        </p>
      </section>
    );
  }
  const { route, score, practises, isWithinReach } = next;
  return (
    <section>
      <h2 style={{ ...ui.h2, marginBottom: 14 }}>Prueba antes con</h2>
      <div style={{ padding: '4px 16px', borderRadius: 16, border: `1px solid ${Colors.border}`, background: Colors.surface }}>
        <LinkRow to={`/route/${route.id}`} title={route.name} trailing={<ScoreFigure score={score} />}
          meta={`${formatDays(route.durationDays)} en ${formatCountries(route)}. Practicas ${formatList(practises).toLowerCase()}.`}>
          {!isWithinReach && (
            <span style={{ ...ui.meta, display: 'block', marginTop: 6 }}>
              Todavía no estás listo para ella, pero es la más asequible que entrena lo que te falta.
            </span>
          )}
        </LinkRow>
      </div>
    </section>
  );
}

function Block({ title, block }: { title: string; block: ReadinessBlock }) {
  return (
    <section style={{ marginTop: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h3 style={{ ...ui.h2, fontSize: 18 }}>{title}</h3>
        <span style={{ ...ui.figure, fontSize: 22, color: LEVEL_TEXT_COLORS[block.level] }}>{block.score}</span>
      </div>
      <ul style={ui.list}>
        {block.items.map((item) => (
          <li key={item.id} style={{ ...ui.listItem, padding: '14px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h4 style={ui.h3}>{item.label}</h4>
              <span style={{ ...ui.figure, fontSize: 16 }}>{item.score}</span>
            </div>
            <Comparison item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Weeks({ block }: { block: WeekBlock }) {
  const lines = [['Fuerza', block.fuerza], ['Cardio', block.cardio], ['Desnivel', block.desnivel]];
  return (
    <section style={{ ...ui.listItem, padding: '18px 0' }}>
      <h3 style={{ ...ui.h2, fontSize: 18 }}>{block.weekRange}</h3>
      <p style={ui.meta}>{block.phase}</p>
      <dl style={{ marginTop: 12, display: 'grid', gap: 10 }}>
        {lines.map(([label, value]) => (
          <div key={label}><dt style={{ ...ui.meta, fontWeight: 600 }}>{label}</dt><dd style={ui.body}>{value}</dd></div>
        ))}
      </dl>
      <p style={{ ...ui.body, marginTop: 10 }}>{block.nota}</p>
    </section>
  );
}
