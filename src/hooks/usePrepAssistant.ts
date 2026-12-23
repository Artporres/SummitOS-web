import { useMemo, useState } from 'react';
import { AiError, askQuestion, getAccessCode, loadPrep, requestAnalysis, setAccessCode } from '../ai/client';
import type { AiErrorKind, SavedPrep } from '../ai/client';
import { buildPrepContext } from '../ai/prepContext';
import type { MountainProfile, RouteReadiness, TrekRoute } from '../types';
import type { NextMountain } from '../utils/prepInsights';

const ERROR_TEXTS: Record<AiErrorKind, string> = {
  access: 'El código de acceso no es válido.',
  limit: 'Se ha alcanzado el límite de consultas de hoy. Vuelve a intentarlo mañana.',
  offline: 'No tienes conexión. El resto de tu preparación sigue disponible.',
  unavailable: 'El asistente no responde ahora. El resto de tu preparación sigue disponible.',
};

type Task = 'analysis' | 'question';

/** State belongs to one route: mount the component that uses it with key={route.id} */
export function usePrepAssistant(
  profile: MountainProfile, route: TrekRoute, readiness: RouteReadiness, next: NextMountain | null,
) {
  const context = useMemo(() => buildPrepContext(profile, route, readiness, next), [profile, route, readiness, next]);
  const [prep, setPrep] = useState<SavedPrep>(() => loadPrep(route.id, context));
  const [pending, setPending] = useState<{ task: Task; question: string } | null>(null);
  const [error, setError] = useState<{ task: Task; text: string } | null>(null);
  const [needsCode, setNeedsCode] = useState(() => !getAccessCode());
  const [code, setCode] = useState('');

  /** Resolves to whether the request succeeded */
  const run = async (task: Task, question: string, request: () => Promise<SavedPrep>): Promise<boolean> => {
    if (pending) return false;
    if (needsCode) {
      if (!code.trim()) {
        setError({ task, text: 'Escribe tu código de acceso para continuar.' });
        return false;
      }
      setAccessCode(code);
    }
    setPending({ task, question });
    setError(null);
    try {
      setPrep(await request());
      setNeedsCode(false);
      return true;
    } catch (e) {
      const kind = e instanceof AiError ? e.kind : 'unavailable';
      setError({ task, text: ERROR_TEXTS[kind] });
      if (kind === 'access') setNeedsCode(true);
      return false;
    } finally {
      setPending(null);
    }
  };

  return {
    analysis: prep.analysis,
    exchanges: prep.exchanges,
    source: prep.context,
    pending,
    error,
    needsCode,
    code,
    setCode,
    analyse: () => run('analysis', '', () => requestAnalysis(prep, context)),
    ask: async (text: string) => {
      const question = text.trim();
      if (question.length < 3) {
        setError({ task: 'question', text: 'Escribe tu pregunta para continuar.' });
        return false;
      }
      return run('question', question, () => askQuestion(prep, context, question));
    },
  };
}

export type PrepAssistantState = ReturnType<typeof usePrepAssistant>;
