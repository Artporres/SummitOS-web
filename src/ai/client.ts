import { sanitizeCriteria } from '../../supabase/functions/route-advisor/criteria';
import type { RouteCriteria } from '../../supabase/functions/route-advisor/criteria';

const URL_BASE: string | undefined = import.meta.env.VITE_AI_URL;
const API_KEY: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const CODE_KEY = 'summitos_ai_code';
const CACHE_KEY = 'summitos_ai_searches';
const MAX_CACHED = 20;
const TIMEOUT_MS = 25_000;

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

type Cache = [query: string, criteria: RouteCriteria][];

function readCache(): Cache {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export async function interpretQuery(text: string): Promise<RouteCriteria> {
  const query = text.trim();
  const cacheKey = query.toLowerCase();
  const cache = readCache();
  const hit = cache.find(([q]) => q === cacheKey);
  if (hit) return sanitizeCriteria(hit[1]);

  let res: Response;
  try {
    res = await fetch(`${URL_BASE}/route-advisor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-access-code': getAccessCode(),
        ...(API_KEY ? { apikey: API_KEY } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({ query }),
    });
  } catch {
    throw new AiError(navigator.onLine ? 'unavailable' : 'offline');
  }
  if (res.status === 401) throw new AiError('access');
  if (res.status === 429) throw new AiError('limit');
  if (!res.ok) throw new AiError('unavailable');

  const criteria = sanitizeCriteria((await res.json()).criteria);
  localStorage.setItem(CACHE_KEY, JSON.stringify([[cacheKey, criteria], ...cache].slice(0, MAX_CACHED)));
  return criteria;
}
