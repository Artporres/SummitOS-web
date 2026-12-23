// Shared by the Edge Function and the app. Keep it free of imports.

export const MAX_QUESTION_LENGTH = 300;
export const MAX_CONTEXT_LENGTH = 24_000;
export const MAX_HISTORY = 4;

/** Explains choices the app has already made: ids, days and the next mountain all come from the context */
export interface Analysis {
  summary: string;
  challenges: { id: string; explanation: string }[];
  stages: { day: number; reason: string }[];
  plan: { id: string; how: string; goal: string }[];
  nextMountain: string | null;
  suggestedQuestions: string[];
}

export interface Answer {
  answer: string;
  facts: string[];
  estimates: string[];
  unknowns: string[];
}

export interface Exchange {
  question: string;
  reply: Answer;
}

export type AssistantRequest =
  | { task: 'analysis'; context: unknown }
  | { task: 'question'; context: unknown; question: string; history: Exchange[] };

const text = { type: 'string' };
const listOf = (items: unknown) => ({ type: 'array', items });
const object = (properties: Record<string, unknown>) => ({
  type: 'object', additionalProperties: false, required: Object.keys(properties), properties,
});

export const ANALYSIS_SCHEMA = object({
  summary: text,
  challenges: listOf(object({ id: text, explanation: text })),
  stages: listOf(object({ day: { type: 'integer' }, reason: text })),
  plan: listOf(object({ id: text, how: text, goal: text })),
  nextMountain: { type: ['string', 'null'] },
  suggestedQuestions: listOf(text),
});

export const ANSWER_SCHEMA = object({
  answer: text, facts: listOf(text), estimates: listOf(text), unknowns: listOf(text),
});

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null;
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const objects = (value: unknown) => (Array.isArray(value) ? value.filter(isObject) : []);
const texts = (value: unknown, count: number, max: number) =>
  (Array.isArray(value) ? value : []).map((t) => clean(t, max)).filter(Boolean).slice(0, count);

/** Throws when the reply has no usable summary */
export function sanitizeAnalysis(value: unknown): Analysis {
  const raw: Loose = isObject(value) ? value : {};
  const summary = clean(raw.summary, 900);
  if (!summary) throw new Error('empty analysis');
  return {
    summary,
    challenges: objects(raw.challenges)
      .map((c) => ({ id: clean(c.id, 40), explanation: clean(c.explanation, 500) }))
      .filter((c) => c.id && c.explanation).slice(0, 3),
    stages: objects(raw.stages)
      .map((s) => ({ day: Number(s.day), reason: clean(s.reason, 400) }))
      .filter((s) => Number.isInteger(s.day) && s.reason).slice(0, 3),
    plan: objects(raw.plan)
      .map((p) => ({ id: clean(p.id, 40), how: clean(p.how, 500), goal: clean(p.goal, 300) }))
      .filter((p) => p.id && p.how).slice(0, 3),
    nextMountain: clean(raw.nextMountain, 700) || null,
    suggestedQuestions: texts(raw.suggestedQuestions, 3, 120),
  };
}

/** Throws when the reply is empty */
export function sanitizeAnswer(value: unknown): Answer {
  const raw: Loose = isObject(value) ? value : {};
  const answer = clean(raw.answer, 1200);
  if (!answer) throw new Error('empty answer');
  return {
    answer,
    facts: texts(raw.facts, 4, 250),
    estimates: texts(raw.estimates, 3, 250),
    unknowns: texts(raw.unknowns, 3, 250),
  };
}

export function sanitizeHistory(value: unknown): Exchange[] {
  return objects(value).slice(-MAX_HISTORY).flatMap((e) => {
    const question = clean(e.question, MAX_QUESTION_LENGTH);
    try {
      return question ? [{ question, reply: sanitizeAnswer(e.reply) }] : [];
    } catch {
      return [];
    }
  });
}
