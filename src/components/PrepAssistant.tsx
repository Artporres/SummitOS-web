import { useState } from 'react';
import { MAX_QUESTION_LENGTH } from '../../supabase/functions/prep-assistant/contract';
import type { Answer } from '../../supabase/functions/prep-assistant/contract';
import { findUnknownFigures } from '../ai/checkFigures';
import type { PrepAssistantState } from '../hooks/usePrepAssistant';
import { Colors } from '../theme/colors';

const DEFAULT_QUESTIONS = [
  '¿Cuál es la etapa más dura para mí?',
  '¿Puedo hacerla en menos días?',
  '¿Necesito ir con guía?',
];

/** Text written by the AI, with a warning when it states measurements the app cannot find in its data */
export function AiText({ text, source }: { text: string; source: string }) {
  const unknown = findUnknownFigures(text, source);
  return (
    <>
      <p style={styles.body}>{text}</p>
      {unknown.length > 0 && (
        <p style={{ ...styles.small, color: Colors.danger }}>
          No está en los datos de la ruta: {unknown.join(', ')}. Compruébalo antes de fiarte.
        </p>
      )}
    </>
  );
}

function CodeField({ assistant }: { assistant: PrepAssistantState }) {
  if (!assistant.needsCode) return null;
  return (
    <label style={styles.small}>
      Código de acceso
      <input type="password" autoComplete="off" value={assistant.code}
        onChange={(e) => assistant.setCode(e.target.value)} style={styles.input} />
    </label>
  );
}

function ErrorText({ assistant, task }: { assistant: PrepAssistantState; task: 'analysis' | 'question' }) {
  if (assistant.error?.task !== task) return null;
  return <p role="alert" style={{ ...styles.small, color: Colors.danger, fontWeight: 600 }}>{assistant.error.text}</p>;
}

/** Offers the analysis, or shows its summary once there is one */
export function AssistantIntro({ assistant }: { assistant: PrepAssistantState }) {
  if (assistant.analysis) {
    return (
      <div style={styles.card} aria-live="polite">
        <AiText text={assistant.analysis.summary} source={assistant.source} />
        <p style={styles.small}>
          Las explicaciones las escribe una IA con los datos de la ruta y pueden contener errores. Confirma lo importante antes de salir.
        </p>
      </div>
    );
  }
  const isLoading = assistant.pending?.task === 'analysis';
  return (
    <form onSubmit={(e) => { e.preventDefault(); assistant.analyse(); }} style={styles.card} noValidate>
      <p style={styles.body}>Pide a tu asistente que te explique estos datos: qué te costará en esta ruta y cómo prepararlo.</p>
      <CodeField assistant={assistant} />
      <button type="submit" disabled={assistant.pending !== null} style={{ ...styles.submit, opacity: assistant.pending ? 0.6 : 1 }}>
        {isLoading ? 'Analizando tu caso...' : 'Explícame mi caso'}
      </button>
      <ErrorText assistant={assistant} task="analysis" />
      <details style={styles.small}>
        <summary style={{ cursor: 'pointer', minHeight: 24 }}>Qué datos se envían</summary>
        <p style={{ marginTop: 6 }}>
          Se envían a OpenAI los datos de la ruta y de tu próxima montaña, tu puntuación, tus respuestas en los puntos débiles,
          los nombres de los fuertes y qué etapas superan lo que has hecho. Si preguntas algo, también tu pregunta y las últimas respuestas.
        </p>
        <p style={{ marginTop: 6 }}>
          No se envían tu edad, tu peso, tus síntomas de altitud ni tus rutas completadas. En rutas altas, la nota de altitud sí los tiene en cuenta.
        </p>
      </details>
    </form>
  );
}

export function AssistantChat({ assistant }: { assistant: PrepAssistantState }) {
  const [question, setQuestion] = useState('');
  const { exchanges, pending, analysis } = assistant;
  const asked = exchanges.map((e) => e.question);
  const suggestions = (analysis?.suggestedQuestions.length ? analysis.suggestedQuestions : DEFAULT_QUESTIONS)
    .filter((q) => !asked.includes(q));

  return (
    <div style={styles.card}>
      <div aria-live="polite">
        {exchanges.map((e, i) => (
          <div key={i} style={styles.exchange}>
            <p style={styles.question}>{e.question}</p>
            <Reply reply={e.reply} source={`${assistant.source} ${e.question}`} />
          </div>
        ))}
        {pending?.task === 'question' && (
          <div style={styles.exchange}>
            <p style={styles.question}>{pending.question}</p>
            <p style={styles.body}>Pensando...</p>
          </div>
        )}
      </div>
      {!pending && suggestions.map((q) => (
        <button key={q} onClick={() => assistant.ask(q)} style={styles.suggestion}>{q}</button>
      ))}
      <form noValidate style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        onSubmit={async (e) => { e.preventDefault(); if (await assistant.ask(question)) setQuestion(''); }}>
        <textarea aria-label="Tu pregunta" rows={2} maxLength={MAX_QUESTION_LENGTH} value={question}
          onChange={(e) => setQuestion(e.target.value)} placeholder="Escribe tu pregunta" style={styles.input} />
        <CodeField assistant={assistant} />
        <button type="submit" disabled={pending !== null} style={{ ...styles.submit, opacity: pending ? 0.6 : 1 }}>
          Preguntar
        </button>
        <ErrorText assistant={assistant} task="question" />
      </form>
    </div>
  );
}

function Reply({ reply, source }: { reply: Answer; source: string }) {
  // A fact with a figure that is not in the data is shown as an estimate, whatever the AI called it.
  const isBacked = (fact: string) => findUnknownFigures(fact, source).length === 0;
  const estimates = [...reply.estimates, ...reply.facts.filter((f) => !isBacked(f))];
  const backing = `${source} ${reply.estimates.join(' ')}`;
  return (
    <>
      <AiText text={reply.answer} source={backing} />
      <ReplyList title="Datos de la ruta y de tu evaluación" items={reply.facts.filter(isBacked)} />
      <ReplyList title="Estimación de la IA" items={estimates} />
      <ReplyList title="Falta por confirmar" items={reply.unknowns} />
    </>
  );
}

function ReplyList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <p style={{ ...styles.small, fontWeight: 700 }}>{title}</p>
      <ul style={{ paddingLeft: 18, margin: 0 }}>
        {items.map((item) => <li key={item} style={styles.small}>{item}</li>)}
      </ul>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    display: 'flex', flexDirection: 'column', gap: 12, padding: 16, marginBottom: 12,
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16,
  },
  exchange: { paddingBottom: 14, marginBottom: 14, borderBottom: `1px solid ${Colors.border}` },
  question: { fontSize: 14, fontWeight: 700, lineHeight: 1.4, color: Colors.text_primary, marginBottom: 4 },
  body: { fontSize: 14, lineHeight: 1.55, color: Colors.text_primary },
  small: { fontSize: 13, lineHeight: 1.5, color: Colors.text_secondary },
  input: {
    width: '100%', padding: '12px 14px', borderRadius: 12, border: `1px solid ${Colors.border}`, background: Colors.canvas,
    fontSize: 16, lineHeight: 1.4, color: Colors.text_primary, resize: 'none',
  },
  submit: {
    minHeight: 48, border: 'none', borderRadius: 12, background: Colors.tertiary_container, color: Colors.on_primary,
    fontSize: 15, fontWeight: 700, cursor: 'pointer',
  },
  suggestion: {
    minHeight: 44, padding: '10px 12px', borderRadius: 12, border: `1px solid ${Colors.border}`,
    background: Colors.surface_subtle, color: Colors.text_primary, fontSize: 14, lineHeight: 1.4, textAlign: 'left', cursor: 'pointer',
  },
};
