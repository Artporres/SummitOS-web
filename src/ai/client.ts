import type { Analysis, AssistantRequest, Exchange } from '../../supabase/functions/prep-assistant/contract';
import { MAX_HISTORY, sanitizeAnalysis, sanitizeAnswer } from '../../supabase/functions/prep-assistant/contract';
import type { PrepContext } from './prepContext';

const URL_BASE: string | undefined = import.meta.env.VITE_AI_URL;
const API_KEY: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const CODE_KEY = 'summitos_ai_code';
const CACHE_KEY = 'summitos_ai_prep';
const MAX_CACHED = 20;
const TIMEOUT_MS = 50_000;

export const isAiAvailable = Boolean(URL_BASE);

export type AiErrorKind = 'access' | 'limit' | 'offline' | 'unavailable';

export class AiError extends Error {
  kind: AiErrorKind;
  constructor(kind: AiErrorKind) {
    super(kind);
    this.kind = kind;
  }
}

export const getAccessCode = () => localStorage.getItem(CODE_KEY) ?? '';
export const setAccessCode = (code: string) => localStorage.setItem(CODE_KEY, code.trim());

async function send(request: AssistantRequest): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(`${URL_BASE}/prep-assistant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-access-code': getAccessCode(),
        ...(API_KEY ? { apikey: API_KEY } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify(request),
    });
  } catch {
    throw new AiError(navigator.onLine ? 'unavailable' : 'offline');
  }
  if (res.status === 401) throw new AiError('access');
  if (res.status === 429) throw new AiError('limit');
  if (!res.ok) throw new AiError('unavailable');
  return res.json();
}

/** What was asked about one route. `context` tells whether the profile or the route changed since. */
export interface SavedPrep {
  routeId: string;
  context: string;
  analysis: Analysis | null;
  exchanges: Exchange[];
}

function readSaved(): SavedPrep[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function loadPrep(routeId: string, context: PrepContext): SavedPrep {
  const serialized = JSON.stringify(context);
  return readSaved().find((s) => s.routeId === routeId && s.context === serialized)
    ?? { routeId, context: serialized, analysis: null, exchanges: [] };
}

function savePrep(prep: SavedPrep): SavedPrep {
  const others = readSaved().filter((s) => s.routeId !== prep.routeId);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify([prep, ...others].slice(0, MAX_CACHED)));
  } catch { /* the answer is still shown, only not kept */ }
  return prep;
}

export async function requestAnalysis(prep: SavedPrep, context: PrepContext): Promise<SavedPrep> {
  const { analysis } = await send({ task: 'analysis', context });
  return savePrep({ ...prep, analysis: sanitizeAnalysis(analysis) });
}

export async function askQuestion(prep: SavedPrep, context: PrepContext, question: string): Promise<SavedPrep> {
  const { analysis, exchanges } = prep;
  const shown = analysis && { summary: analysis.summary, challenges: analysis.challenges, plan: analysis.plan };
  const { reply } = await send({
    task: 'question', context: { ...context, analisisMostrado: shown }, question, history: exchanges.slice(-MAX_HISTORY),
  });
  return savePrep({ ...prep, exchanges: [...exchanges, { question, reply: sanitizeAnswer(reply) }] });
}
