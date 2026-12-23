import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAiAvailable } from '../ai/client';
import { usePrepAssistant } from '../hooks/usePrepAssistant';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import type { MountainProfile, ReadinessBlock, ReadinessLevel, RouteReadiness, TrekRoute, WeekBlock } from '../types';
import { findKeyStages, findNextMountain, findPriorities } from '../utils/prepInsights';
import type { KeyStage, NextMountain } from '../utils/prepInsights';
import { idsWithStatus } from '../utils/myRoutes';
import { levelFor } from '../utils/readiness';
import { AiText, AssistantChat, AssistantIntro } from './PrepAssistant';

const RING_SIZE = 160;
const STROKE = 12;
const R = (RING_SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

const LEVEL_COLORS: Record<ReadinessLevel, string> = {
  green: Colors.success, orange: Colors.warning, red: Colors.danger,
};

interface Props {
  profile: MountainProfile;
  route: TrekRoute;
  readiness: RouteReadiness;
}

/** The app decides every fact on this screen; the assistant only adds explanations next to them. */
export function RoutePrep({ profile, route, readiness }: Props) {
  const myRoutes = useUserProfileStore((s) => s.myRoutes);
  const next = useMemo(
    () => findNextMountain(profile, route, readiness, idsWithStatus(myRoutes, 'completed')),
    [profile, route, readiness, myRoutes],
  );
  const priorities = useMemo(() => findPriorities(readiness), [readiness]);
  const keyStages = useMemo(() => findKeyStages(profile, route, readiness), [profile, route, readiness]);
  const assistant = usePrepAssistant(profile, route, readiness, next);
  const { analysis, source } = assistant;

  const { score, level, verdict, physical, technical, plan } = readiness;
  const isReady = level === 'green';
  const rColor = LEVEL_COLORS[level];
  const filled = (score / 100) * CIRC;
  const altitudeMatters = technical.items.some((i) => i.id === 'altitude');
  const needsDoctor = altitudeMatters && profile.altitudeSymptoms === 'severe';

  return (
    <>
      <SectionTitle>Tu preparación</SectionTitle>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 0', gap: 12 }}>
        <div style={{ position: 'relative', width: RING_SIZE, height: RING_SIZE }}>
          <svg width={RING_SIZE} height={RING_SIZE} style={{ position: 'absolute' }}>
            <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={R}
              stroke={Colors.outline_variant} strokeWidth={STROKE} fill="none" />
            <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={R}
              stroke={rColor} strokeWidth={STROKE} fill="none"
              strokeDasharray={`${filled} ${CIRC - filled}`}
              strokeLinecap="round"
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: 42, fontFamily: 'var(--font-display)', fontWeight: 700, color: rColor }}>
              {score}
            </span>
            <span style={{ fontSize: 14, color: Colors.text_secondary }}>/100</span>
          </div>
        </div>
        <div style={{ fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700, textAlign: 'center', color: rColor }}>
          {verdict}
        </div>
      </div>
      {isAiAvailable && <AssistantIntro assistant={assistant} />}
      <Disclosure title="Ver cómo se calcula tu nota">
        <BlockCard title="Condición física" block={physical} />
        <BlockCard title="Experiencia técnica" block={technical} />
        <p style={styles.note}>
          El resultado es la nota más baja de los dos bloques. En la parte técnica manda la habilidad más floja.
        </p>
      </Disclosure>

      <SectionTitle>Tus mayores retos</SectionTitle>
      <div style={styles.card}>
        {priorities.length === 0 && <p style={styles.body}>Cumples todo lo que pide esta ruta.</p>}
        {priorities.map((item, i) => {
          const challenge = analysis?.challenges.find((c) => c.id === item.id);
          return (
            <div key={item.id} style={i > 0 ? styles.divided : undefined}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <h3 style={styles.itemTitle}>{item.label}</h3>
                <span style={{ ...styles.itemTitle, color: LEVEL_COLORS[levelFor(item.score)] }}>{item.score}</span>
              </div>
              <p style={styles.facts}>Tú: {item.yours}. La ruta pide: {item.required}.</p>
              {challenge && <AiText text={challenge.explanation} source={source} />}
            </div>
          );
        })}
      </div>
      {keyStages.length > 0 && (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>{keyStages.length === 1 ? 'Tu etapa clave' : 'Tus etapas clave'}</h3>
          {keyStages.map((k) => (
            <StageRow key={k.stage.day} keyStage={k}>
              {analysis?.stages.filter((s) => s.day === k.stage.day).slice(0, 1)
                .map((s) => <AiText key={s.day} text={s.reason} source={source} />)}
            </StageRow>
          ))}
        </div>
      )}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Riesgos de la ruta</h3>
        {route.keyRisks.map((risk) => <p key={risk} style={{ ...styles.facts, padding: '4px 0' }}>{risk}</p>)}
      </div>

      <SectionTitle>Tu plan de preparación</SectionTitle>
      {needsDoctor && (
        <div role="note" style={{ ...styles.card, borderColor: Colors.danger }}>
          <p style={styles.body}>
            Has tenido síntomas graves de altitud. Consulta con un médico especializado en montaña antes de volver a subir.
          </p>
        </div>
      )}
      <div style={styles.card}>
        {priorities.length === 0 && <p style={styles.body}>Mantén tu actividad habitual y llega descansado.</p>}
        {priorities.map((item, i) => {
          // Someone with severe symptoms needs a doctor, not training advice about altitude.
          const step = needsDoctor && item.id === 'altitude' ? undefined : analysis?.plan.find((p) => p.id === item.id);
          return (
            <div key={item.id} style={{ display: 'flex', gap: 12, ...(i > 0 ? styles.divided : {}) }}>
              <span style={styles.number}>{i + 1}</span>
              <div style={{ flex: 1 }}>
                <h3 style={styles.itemTitle}>{item.action}</h3>
                {step && <p style={styles.body}>{step.how}</p>}
                {step?.goal && <p style={{ ...styles.facts, marginTop: 4 }}><b>Lo tienes cuando:</b> {step.goal}</p>}
              </div>
            </div>
          );
        })}
      </div>
      <Disclosure title="Ver ejemplo de entrenamiento por semanas">
        {plan.map((block) => <WeekCard key={block.weekRange} block={block} />)}
      </Disclosure>

      {!isReady && (
        <>
          <SectionTitle>Tu próxima montaña</SectionTitle>
          {next
            ? <NextMountainCard next={next} goal={route}>
                {analysis?.nextMountain && <AiText text={analysis.nextMountain} source={source} />}
              </NextMountainCard>
            : (
              <div style={styles.card}>
                <p style={styles.body}>
                  Ninguna ruta del catálogo sirve ahora como paso intermedio para lo que te falta. Empieza por tu plan de preparación.
                </p>
              </div>
            )}
        </>
      )}

      {isAiAvailable && (
        <>
          <SectionTitle>Pregunta a tu asistente</SectionTitle>
          <AssistantChat assistant={assistant} />
        </>
      )}

      <p style={styles.note}>
        Orientación basada en tus respuestas, no una garantía de seguridad. Consulta condiciones, parte meteorológico y profesionales locales antes de salir.
      </p>
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 style={styles.sectionTitle}>{children}</h2>;
}

function Disclosure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details style={{ marginBottom: 12 }}>
      <summary style={styles.disclosure}>{title}</summary>
      <div style={{ paddingTop: 8 }}>{children}</div>
    </details>
  );
}

function StageRow({ keyStage, children }: { keyStage: KeyStage; children: React.ReactNode }) {
  const { stage, exceedsGain, exceedsHours, isAltitudeTest } = keyStage;
  const reasons = [
    exceedsGain && 'más subida de la que has hecho en un día',
    exceedsHours && 'más horas que tu salida más larga',
    isAltitudeTest && 'el punto más alto de la ruta',
  ].filter(Boolean).join(', ');
  return (
    <div style={styles.divided}>
      <h4 style={styles.itemTitle}>Etapa {stage.day}: {stage.name}</h4>
      <p style={styles.facts}>
        {stage.distanceKm.toLocaleString('es-ES')} km
        {stage.elevationGain !== null && ` · ${stage.elevationGain.toLocaleString('es-ES')} m de subida`}
        {` · ${stage.estimatedHours.join('-')} h`}
      </p>
      {reasons && <p style={{ ...styles.facts, color: Colors.text_primary, fontWeight: 600 }}>{reasons[0].toUpperCase() + reasons.slice(1)}</p>}
      {children}
    </div>
  );
}

function NextMountainCard({ next, goal, children }: { next: NextMountain; goal: TrekRoute; children: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <div style={styles.card}>
      <button onClick={() => navigate(`/route/${next.route.id}`)} style={styles.routeLink}>
        <span>{next.route.name}</span>
        <span className="material-symbols-outlined" aria-hidden style={{ fontSize: 20 }}>chevron_right</span>
      </button>
      <p style={styles.facts}>{next.route.country} · Tu preparación: {next.score}/100</p>
      <p style={styles.facts}>Practicas: {next.practises.join(', ').toLowerCase()}</p>
      {!next.isWithinReach && (
        <p style={{ ...styles.body, marginTop: 8 }}>
          Todavía no estás listo para ella, pero es la más asequible del catálogo que entrena lo que te falta. Empieza por tu plan.
        </p>
      )}
      <table style={styles.table}>
        <thead>
          <tr><td /><th style={styles.th}>{next.route.name}</th><th style={styles.th}>{goal.name}</th></tr>
        </thead>
        <tbody>
          {next.comparison.map((row) => (
            <tr key={row.label}>
              <th scope="row" style={{ ...styles.td, textAlign: 'left', paddingLeft: 0, fontWeight: 400, color: Colors.text_secondary }}>{row.label}</th>
              <td style={styles.td}>{row.step}</td>
              <td style={styles.td}>{row.goal}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {children}
    </div>
  );
}

function BlockCard({ title, block }: { title: string; block: ReadinessBlock }) {
  return (
    <div style={{ ...styles.card, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', color: Colors.text_primary }}>{title}</h2>
        <span style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-display)', color: LEVEL_COLORS[block.level] }}>{block.score}</span>
      </div>
      {block.items.map((item) => {
        const color = LEVEL_COLORS[levelFor(item.score)];
        return (
          <div key={item.id} style={{ padding: '10px 0', borderTop: `1px solid ${Colors.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 600 }}>
              <span style={{ color: Colors.text_primary }}>{item.label}</span>
              <span style={{ color, fontVariantNumeric: 'tabular-nums' }}>{item.score}</span>
            </div>
            <div style={{ height: 4, borderRadius: 2, background: Colors.surface_subtle, margin: '6px 0', overflow: 'hidden' }}>
              <div style={{ width: `${item.score}%`, height: '100%', background: color }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, color: Colors.text_secondary }}>
              <span>Tú: {item.yours}</span>
              <span style={{ textAlign: 'right' }}>Ruta: {item.required}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WeekCard({ block }: { block: WeekBlock }) {
  const [expanded, setExpanded] = useState(false);
  const phaseColor = block.phase === 'Base' ? Colors.secondary : block.phase === 'Desarrollo' ? Colors.warning : Colors.primary;

  return (
    <div style={{ ...styles.card, marginBottom: 8, padding: 0, overflow: 'hidden', cursor: 'pointer' }}
      onClick={() => setExpanded(e => !e)}>
      <div style={{ display: 'flex', alignItems: 'center', padding: 14, gap: 10 }}>
        <span style={{
          background: `${phaseColor}20`, color: phaseColor, borderRadius: 8,
          padding: '4px 10px', fontSize: 13, fontFamily: 'var(--font-display)',
        }}>
          {block.phase}
        </span>
        <span style={{ flex: 1, fontSize: 13, color: Colors.text_secondary }}>{block.weekRange}</span>
        <span className="material-symbols-outlined" style={{ fontSize: 16, color: Colors.text_secondary }}>{expanded ? 'expand_less' : 'expand_more'}</span>
      </div>
      {expanded && (
        <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <DetailRow label="Fuerza" value={block.fuerza} />
          <DetailRow label="Cardio" value={block.cardio} />
          <DetailRow label="Desnivel" value={block.desnivel} />
          <div style={{
            background: Colors.surface_subtle, borderRadius: 8, padding: 10,
            fontSize: 12, color: Colors.text_secondary, lineHeight: 1.4,
          }}>
            {block.nota}
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{
          fontSize: 10, color: Colors.text_secondary, fontWeight: 700,
          textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2,
        }}>{label}</div>
        <div style={{ fontSize: 13, color: Colors.text_primary, lineHeight: 1.5 }}>{value}</div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: Colors.surface, borderRadius: 16, border: `1px solid ${Colors.border}`,
    padding: 16, marginBottom: 12, display: 'flex', flexDirection: 'column',
  },
  sectionTitle: {
    fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.text_primary, margin: '28px 0 10px',
  },
  cardTitle: { fontSize: 15, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.text_primary, marginBottom: 6 },
  itemTitle: { fontSize: 14, fontWeight: 700, lineHeight: 1.4, color: Colors.text_primary, margin: 0 },
  divided: { borderTop: `1px solid ${Colors.border}`, marginTop: 12, paddingTop: 12 },
  body: { fontSize: 14, lineHeight: 1.55, color: Colors.text_primary },
  facts: { fontSize: 13, lineHeight: 1.5, color: Colors.text_secondary },
  note: { fontSize: 12, lineHeight: 1.5, color: Colors.text_secondary, margin: '4px 4px 12px' },
  number: {
    width: 24, height: 24, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: Colors.primary, color: Colors.on_primary, fontSize: 13, fontWeight: 700,
  },
  disclosure: { fontSize: 14, fontWeight: 600, color: Colors.secondary, cursor: 'pointer', padding: '12px 4px' },
  routeLink: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', minHeight: 44, padding: 0,
    border: 'none', background: 'none', color: Colors.text_primary, fontSize: 16, fontWeight: 700, textAlign: 'left', cursor: 'pointer',
  },
  table: { width: '100%', borderCollapse: 'collapse', margin: '12px 0', fontVariantNumeric: 'tabular-nums' },
  th: { fontSize: 12, lineHeight: 1.3, fontWeight: 700, color: Colors.text_primary, textAlign: 'right', verticalAlign: 'bottom', padding: '0 0 6px 8px', width: '34%' },
  td: { fontSize: 13, color: Colors.text_primary, textAlign: 'right', padding: '8px 0 8px 8px', borderTop: `1px solid ${Colors.border}` },
};
