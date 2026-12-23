import { useEffect, useRef, useState } from 'react';
import { MAX_QUESTION_LENGTH } from '../../supabase/functions/prep-assistant/contract';
import type { Analysis, Answer } from '../../supabase/functions/prep-assistant/contract';
import { findUnknownFigures } from '../ai/checkFigures';
import type { PrepAssistantState } from '../hooks/usePrepAssistant';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { ReadinessItem } from '../types';
import type { NextMountain } from '../utils/prepInsights';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

const EXPLAIN = 'Explícame mi caso';
const DEFAULT_QUESTIONS = [
  '¿Cuál es la etapa más dura para mí?',
  '¿Puedo hacerla en menos días?',
  '¿Necesito ir con guía?',
];

interface Props {
  assistant: PrepAssistantState;
  routeName: string;
  priorities: ReadinessItem[];
  next: NextMountain | null;
  needsDoctor: boolean;
  onClose: () => void;
}

/** Everything written by the AI is in this panel */
export function AssistantPanel({ assistant, routeName, priorities, next, needsDoctor, onClose }: Props) {
  const [question, setQuestion] = useState('');
  const [showsData, setShowsData] = useState(false);
  const lastRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const { analysis, exchanges, pending, error, needsCode } = assistant;

  const asked = exchanges.map((e) => e.question);
  const suggestions = (analysis?.suggestedQuestions.length ? analysis.suggestedQuestions : DEFAULT_QUESTIONS).filter((q) => !asked.includes(q));
  const isEmpty = !analysis && exchanges.length === 0 && !pending;

  // Keeps the start of the latest message in view, not its end: replies are long.
  const messages = (analysis ? 1 : 0) + exchanges.length + (pending ? 1 : 0);
  useEffect(() => { if (messages > 0) lastRef.current?.scrollIntoView({ block: 'start' }); }, [messages]);

  const focusMissingCode = () => { if (needsCode && !assistant.code.trim()) codeRef.current?.focus(); };
  const explain = () => { focusMissingCode(); void assistant.analyse(); };
  const ask = async (text: string) => {
    focusMissingCode();
    if (await assistant.ask(text)) setQuestion('');
  };

  return (
    <Sheet title="Asistente" subtitle={routeName} onClose={onClose} full>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '0 20px 20px', display: 'flex', flexDirection: 'column' }}>
        {isEmpty && (
          <p style={{ ...ui.h2, marginTop: 'auto', marginBottom: 20, fontSize: 24 }}>¿Qué quieres saber de esta ruta y de tu preparación?</p>
        )}
        <div aria-live="polite">
          {analysis && (
            <div ref={exchanges.length === 0 && !pending ? lastRef : undefined} style={styles.message}>
              <p style={styles.question}>{EXPLAIN}</p>
              <AnalysisText analysis={analysis} source={assistant.source} priorities={priorities} next={next} needsDoctor={needsDoctor} />
            </div>
          )}
          {exchanges.map((e, i) => (
            <div key={i} ref={i === exchanges.length - 1 && !pending ? lastRef : undefined} style={styles.message}>
              <p style={styles.question}>{e.question}</p>
              <Reply reply={e.reply} source={`${assistant.source} ${e.question}`} />
            </div>
          ))}
          {pending && (
            <div ref={lastRef} style={styles.message}>
              <p style={styles.question}>{pending.task === 'analysis' ? EXPLAIN : pending.question}</p>
              <p style={ui.body}>{pending.task === 'analysis' ? 'Analizando tu caso...' : 'Pensando...'}</p>
            </div>
          )}
        </div>
        {!pending && (
          <ul style={{ listStyle: 'none' }}>
            {!analysis && <li style={ui.listItem}><Suggestion text={EXPLAIN} onClick={explain} /></li>}
            {suggestions.map((q) => <li key={q} style={ui.listItem}><Suggestion text={q} onClick={() => void ask(q)} /></li>)}
          </ul>
        )}
      </div>

      <form noValidate onSubmit={(e) => { e.preventDefault(); void ask(question); }} style={styles.form}>
        {error && <p role="alert" style={{ ...ui.meta, color: Colors.danger, fontWeight: 600 }}>{error.text}</p>}
        {needsCode && (
          <label style={ui.meta}>
            Código de acceso. Solo se pide una vez en este dispositivo
            <input ref={codeRef} type="password" autoComplete="off" value={assistant.code}
              onChange={(e) => assistant.setCode(e.target.value)} style={{ ...ui.input, marginTop: 6 }} />
          </label>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" aria-label="Tu pregunta" placeholder="Escribe tu pregunta" maxLength={MAX_QUESTION_LENGTH} enterKeyHint="send"
            value={question} onChange={(e) => setQuestion(e.target.value)} style={{ ...ui.input, flex: 1 }} />
          <button type="submit" aria-label="Enviar" disabled={pending !== null}
            style={{ ...ui.primary, width: 52, padding: 0, flexShrink: 0, opacity: pending ? 0.6 : 1 }}>
            <Icon name="arrow_upward" />
          </button>
        </div>
        <p style={{ ...ui.meta, fontSize: 13 }}>
          Lo escribe una IA y puede equivocarse.{' '}
          <button type="button" aria-expanded={showsData} onClick={() => setShowsData(!showsData)} style={styles.inlineButton}>
            {showsData ? 'Ocultar qué datos se envían' : 'Qué datos se envían'}
          </button>
        </p>
        {showsData && (
          <p style={{ ...ui.meta, fontSize: 13 }}>
            Se envían a OpenAI los datos de la ruta y de tu próxima montaña, tu puntuación, tus respuestas en los puntos débiles,
            los nombres de los fuertes y qué etapas superan lo que has hecho. Si preguntas algo, también tu pregunta y las últimas respuestas.
            No se envían tu edad, tu peso, tus síntomas de altitud ni tus rutas completadas. En rutas altas, la nota de altitud sí los tiene en cuenta.
          </p>
        )}
      </form>
    </Sheet>
  );
}

function Suggestion({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ ...ui.row, minHeight: 52, fontSize: 16, fontWeight: 600 }}>
      <span style={{ flex: 1 }}>{text}</span>
      <Icon name="chevron_right" size={20} color={Colors.text_secondary} />
    </button>
  );
}

/** Text written by the AI, with a warning when it states measurements the app cannot find in its data */
function AiText({ text, source }: { text: string; source: string }) {
  const unknown = findUnknownFigures(text, source);
  return (
    <>
      <p style={ui.body}>{text}</p>
      {unknown.length > 0 && (
        <p style={{ ...ui.meta, color: Colors.danger }}>
          No está en los datos de la ruta: {unknown.join(', ')}. Compruébalo antes de fiarte.
        </p>
      )}
    </>
  );
}

/** Follows the order the app decided; anything the AI adds outside of it is ignored */
function AnalysisText({ analysis, source, priorities, next, needsDoctor }: {
  analysis: Analysis; source: string; priorities: ReadinessItem[]; next: NextMountain | null; needsDoctor: boolean;
}) {
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <AiText text={analysis.summary} source={source} />
      {priorities.map((item) => {
        const challenge = analysis.challenges.find((c) => c.id === item.id);
        // Someone with severe symptoms needs a doctor, not training advice about altitude.
        const step = needsDoctor && item.id === 'altitude' ? undefined : analysis.plan.find((p) => p.id === item.id);
        if (!challenge && !step) return null;
        return (
          <section key={item.id}>
            <h3 style={ui.h3}>{item.label}</h3>
            {challenge && <AiText text={challenge.explanation} source={source} />}
            {step && <p style={{ ...ui.body, marginTop: 8 }}>{step.how}</p>}
            {step?.goal && <p style={{ ...ui.meta, marginTop: 6 }}><b>Lo tienes cuando:</b> {step.goal}</p>}
          </section>
        );
      })}
      {analysis.stages.map((s) => (
        <section key={s.day}>
          <h3 style={ui.h3}>Etapa {s.day}</h3>
          <AiText text={s.reason} source={source} />
        </section>
      ))}
      {next && analysis.nextMountain && (
        <section>
          <h3 style={ui.h3}>Antes, {next.route.name}</h3>
          <AiText text={analysis.nextMountain} source={source} />
        </section>
      )}
    </div>
  );
}

function Reply({ reply, source }: { reply: Answer; source: string }) {
  // A fact with a figure that is not in the data is shown as an estimate, whatever the AI called it.
  const isBacked = (fact: string) => findUnknownFigures(fact, source).length === 0;
  const estimates = [...reply.estimates, ...reply.facts.filter((f) => !isBacked(f))];
  return (
    <>
      <AiText text={reply.answer} source={`${source} ${reply.estimates.join(' ')}`} />
      <ReplyList title="Datos de la ruta y de tu evaluación" items={reply.facts.filter(isBacked)} />
      <ReplyList title="Estimación de la IA" items={estimates} />
      <ReplyList title="Falta por confirmar" items={reply.unknowns} />
    </>
  );
}

function ReplyList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div style={{ marginTop: 12 }}>
      <p style={{ ...ui.meta, fontWeight: 700 }}>{title}</p>
      <ul style={{ paddingLeft: 18 }}>{items.map((item) => <li key={item} style={ui.meta}>{item}</li>)}</ul>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  message: { padding: '16px 0 20px' },
  question: { ...ui.h2, fontSize: 18, marginBottom: 8 },
  form: {
    flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 16px',
    paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))', background: Colors.surface, borderTop: `1px solid ${Colors.border}`,
  },
  inlineButton: { border: 'none', background: 'none', padding: '6px 0', color: Colors.text_primary, fontSize: 13, textDecoration: 'underline', cursor: 'pointer' },
};
