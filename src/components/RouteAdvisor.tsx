import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MAX_QUERY_LENGTH } from '../../supabase/functions/route-advisor/criteria';
import type { RouteCriteria } from '../../supabase/functions/route-advisor/criteria';
import { AiError, getAccessCode, interpretQuery, setAccessCode } from '../ai/client';
import type { AiErrorKind } from '../ai/client';
import { DAILY_GAIN_LIMITS, MONTH_NAMES, hasCriteria, rankRoutes } from '../ai/rankRoutes';
import { routes } from '../data/routes';
import { Colors } from '../theme/colors';

const ERROR_TEXTS: Record<AiErrorKind, string> = {
  access: 'El código de acceso no es válido.',
  limit: 'Se ha alcanzado el límite de consultas de hoy. Usa el buscador normal o vuelve mañana.',
  offline: 'No tienes conexión. El buscador normal sigue funcionando.',
  unavailable: 'El asistente no responde ahora. El buscador normal sigue funcionando.',
};

const EXAMPLE = '2-3 días en los Pirineos, moderada y sin demasiado desnivel';

interface Chip {
  label: string;
  remove: (c: RouteCriteria) => RouteCriteria;
}

function buildChips(c: RouteCriteria): Chip[] {
  const chips: Chip[] = [];
  const addList = <K extends 'areas' | 'countries' | 'landscapes' | 'efforts'>(key: K, prefix = '') => {
    for (const value of c[key]) {
      chips.push({ label: prefix + value, remove: (x) => ({ ...x, [key]: (x[key] as string[]).filter((v) => v !== value) }) });
    }
  };
  addList('areas');
  addList('countries');
  if (c.minDays !== null || c.maxDays !== null) {
    const label = c.minDays === c.maxDays ? `${c.minDays} días`
      : c.minDays === null ? `Hasta ${c.maxDays} días`
      : c.maxDays === null ? `Desde ${c.minDays} días`
      : `${c.minDays}-${c.maxDays} días`;
    chips.push({ label, remove: (x) => ({ ...x, minDays: null, maxDays: null }) });
  }
  addList('efforts', 'Esfuerzo ');
  if (c.maxDailyGain) {
    chips.push({ label: `Máx. ${DAILY_GAIN_LIMITS[c.maxDailyGain]} m de subida al día`, remove: (x) => ({ ...x, maxDailyGain: null }) });
  }
  if (c.maxTechnical) {
    chips.push({ label: c.maxTechnical === 'senderismo' ? 'Sendero fácil' : 'Sin trepadas ni cuerda', remove: (x) => ({ ...x, maxTechnical: null }) });
  }
  if (c.maxAltitudeM !== null) {
    chips.push({ label: `Por debajo de ${c.maxAltitudeM.toLocaleString('es-ES')} m`, remove: (x) => ({ ...x, maxAltitudeM: null }) });
  }
  if (c.months.length) {
    chips.push({ label: c.months.map((m) => MONTH_NAMES[m - 1]).join(', '), remove: (x) => ({ ...x, months: [] }) });
  }
  addList('landscapes');
  return chips;
}

export function RouteAdvisor() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<RouteCriteria | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AiErrorKind | null>(null);
  const [needsCode, setNeedsCode] = useState(() => !getAccessCode());
  const [code, setCode] = useState('');

  const canSubmit = !loading && query.trim().length >= 3 && (!needsCode || code.trim().length > 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    if (needsCode) setAccessCode(code);
    setLoading(true);
    setError(null);
    try {
      setCriteria(await interpretQuery(query));
      setNeedsCode(false);
    } catch (e) {
      const kind = e instanceof AiError ? e.kind : 'unavailable';
      setError(kind);
      setCriteria(null);
      if (kind === 'access') setNeedsCode(true);
    } finally {
      setLoading(false);
    }
  };

  const chips = criteria ? buildChips(criteria) : [];
  const { results, withheld } = criteria && hasCriteria(criteria)
    ? rankRoutes(routes, criteria)
    : { results: [], withheld: [] };
  const showWithheld = withheld.length > 0 && results.length === 0;
  const hasExact = results.some((r) => r.mismatches.length === 0);

  return (
    <div>
      <form onSubmit={submit} style={styles.card}>
        <label htmlFor="advisor-query" style={styles.title}>Describe la ruta que buscas</label>
        <textarea id="advisor-query" value={query} onChange={(e) => setQuery(e.target.value)} rows={3}
          maxLength={MAX_QUERY_LENGTH} placeholder={EXAMPLE} style={styles.input} />
        {needsCode && (
          <label style={styles.small}>
            Código de acceso
            <input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} style={styles.input} />
          </label>
        )}
        <button type="submit" disabled={!canSubmit} style={{ ...styles.submit, opacity: canSubmit ? 1 : 0.5 }}>
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
        <p style={styles.small}>Tu texto se envía a un servicio de IA para interpretarlo. No incluyas datos personales.</p>
        {error && <p role="alert" style={{ ...styles.small, color: Colors.danger, fontWeight: 600 }}>{ERROR_TEXTS[error]}</p>}
      </form>

      {criteria && (
        <section aria-live="polite">
          {chips.length > 0 && (
            <>
              <h2 style={styles.heading}>He entendido</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {chips.map((chip) => (
                  <button key={chip.label} onClick={() => setCriteria(chip.remove(criteria))} aria-label={`Quitar ${chip.label}`} style={styles.chip}>
                    {chip.label}
                    <span className="material-symbols-outlined" aria-hidden style={{ fontSize: 16 }}>close</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {criteria.notSupported.length > 0 && (
            <p style={{ ...styles.small, marginTop: 8 }}>No tengo datos para filtrar por: {criteria.notSupported.join(', ')}.</p>
          )}

          <h2 style={styles.heading}>
            {!hasCriteria(criteria) ? 'Necesito algo más concreto'
              : results.length === 0 ? 'No tengo una ruta que recomendarte'
              : hasExact ? 'Rutas recomendadas' : 'Ninguna cumple todo; estas son las más parecidas'}
          </h2>
          {!hasCriteria(criteria) && <p style={styles.small}>Prueba a decir la zona, los días o el esfuerzo que quieres.</p>}
          {hasCriteria(criteria) && results.length === 0 && (
            <p style={styles.small}>
              {showWithheld && `No recomiendo ${withheld.map((r) => r.name).join(', ')} porque tiene un aviso importante. `}
              Quita algún criterio para ver otras opciones.
            </p>
          )}

          {results.map(({ route, matches, mismatches }) => (
            <button key={route.id} onClick={() => navigate(`/route/${route.id}`)} style={{ ...styles.card, ...styles.result }}>
              <strong style={{ fontSize: 15, color: Colors.text_primary }}>{route.name}</strong>
              <span style={styles.small}>{route.country} · {route.region}</span>
              {matches.length > 0 && <Reason icon="check" color={Colors.success} text={matches.join(' · ')} label="Cumple" />}
              {mismatches.length > 0 && <Reason icon="close" color={Colors.danger} text={mismatches.join(' · ')} label="No cumple" />}
            </button>
          ))}
        </section>
      )}
    </div>
  );
}

function Reason({ icon, color, text, label }: { icon: string; color: string; text: string; label: string }) {
  return (
    <span style={{ display: 'flex', gap: 6, fontSize: 13, lineHeight: 1.4, color: Colors.text_primary }}>
      <span className="material-symbols-outlined" aria-hidden style={{ fontSize: 16, color }}>{icon}</span>
      <span><b style={{ color }}>{label}:</b> {text}</span>
    </span>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    display: 'flex', flexDirection: 'column', gap: 10, padding: 16, marginBottom: 12,
    background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16,
  },
  result: { width: '100%', gap: 6, textAlign: 'left', cursor: 'pointer' },
  title: { fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', color: Colors.text_primary },
  heading: { fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', color: Colors.text_primary, margin: '16px 0 8px' },
  input: {
    width: '100%', padding: '12px 14px', borderRadius: 12, border: `1px solid ${Colors.border}`, background: Colors.canvas,
    fontSize: 16, lineHeight: 1.4, color: Colors.text_primary, resize: 'none',
  },
  submit: {
    minHeight: 48, border: 'none', borderRadius: 12, background: Colors.tertiary_container, color: Colors.on_primary,
    fontSize: 15, fontWeight: 700, cursor: 'pointer',
  },
  small: { fontSize: 13, lineHeight: 1.5, color: Colors.text_secondary },
  chip: {
    display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 36, padding: '6px 10px', borderRadius: 4,
    border: `1px solid ${Colors.border}`, background: Colors.surface_subtle, color: Colors.text_primary,
    fontSize: 13, fontWeight: 600, cursor: 'pointer',
  },
};
