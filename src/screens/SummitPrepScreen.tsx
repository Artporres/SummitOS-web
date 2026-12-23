import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { routes } from '../data/routes';
import { Colors, Difficulty } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import { isAiAvailable } from '../ai/client';
import { RouteAdvisor } from '../components/RouteAdvisor';
import { RouteNoticeCard } from '../components/RouteNoticeCard';
import { levelFor } from '../utils/readiness';
import { searchRoutes } from '../utils/routeSearch';
import { useReadiness } from '../hooks/useReadiness';
import type { ReadinessBlock, ReadinessLevel, WeekBlock } from '../types';

const RING_SIZE = 160;
const STROKE = 12;
const R = (RING_SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

const LEVEL_COLORS: Record<ReadinessLevel, string> = {
  green: Colors.success, orange: Colors.warning, red: Colors.danger,
};

export default function SummitPrepScreen() {
  const { routeId } = useParams<{ routeId?: string }>();
  const navigate = useNavigate();
  const { profile, hasProfile, profileDraft } = useUserProfileStore();

  const [searchQuery, setSearchQuery] = useState('');
  const selectedRoute = routeId ? routes.find((r) => r.id === routeId) ?? null : null;

  const searchResults = useMemo(() => searchRoutes(routes, searchQuery).slice(0, 20), [searchQuery]);

  const evalResult = useReadiness(profile, selectedRoute);

  if (!selectedRoute) {
    return (
      <div style={styles.page}>
        <div style={styles.hero}>
          <div style={styles.heroLabel}>SUMMIT PREP</div>
          <div style={styles.heroTitle}>¿Estás preparado?</div>
          <div style={styles.heroSub}>Selecciona una ruta para evaluar tu nivel</div>
        </div>
        <div style={styles.searchSection}>
          {isAiAvailable && (
            <>
              <RouteAdvisor />
              <SectionTitle>O busca directamente</SectionTitle>
            </>
          )}
          <input
            type="text"
            placeholder="Busca por nombre, país, cordillera o paisaje"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
          {searchResults.length === 0 && (
            <p style={styles.note}>No hay rutas que coincidan. Prueba con menos palabras.</p>
          )}
          <div style={styles.routeList}>
            {searchResults.map((route) => (
              <button
                key={route.id}
                onClick={() => navigate(`/prep/${route.id}`)}
                style={styles.routeCard}
              >
                <div style={{ flex: 1 }}>
                  <div style={styles.routeName}>{route.name}</div>
                  <div style={styles.routeMeta}>
                    {route.country} · {route.region}
                  </div>
                  <div style={styles.routeStats}>
                    <span>{route.totalDistance} km</span>
                    <span>+{route.elevationGain.toLocaleString()} m</span>
                    <span style={{ color: Difficulty.color(route.physicalDifficulty) }}>
                      {Difficulty.label(route.physicalDifficulty)}
                    </span>
                  </div>
                </div>
                <span className="material-symbols-outlined" style={{ color: Colors.text_secondary, fontSize: 18 }}>chevron_right</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!hasProfile || !profile) {
    return (
      <div style={styles.page}>
        <div style={styles.hero}>
          <div style={styles.heroLabel}>SUMMIT PREP</div>
          <div style={styles.heroTitle}>{selectedRoute.name}</div>
        </div>
        <div style={styles.emptySection}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: Colors.text_secondary }}>landscape</span>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>
            {profileDraft ? 'Actualiza tu perfil' : 'Sin perfil de montaña'}
          </div>
          <div style={{ color: Colors.text_secondary, textAlign: 'center', lineHeight: 1.5 }}>
            {profileDraft
              ? 'El cuestionario ha cambiado. Complétalo para ver tu preparación para esta ruta.'
              : 'Responde 10 preguntas para ver tu preparación para esta ruta.'}
          </div>
          <button onClick={() => navigate('/profile/edit')} style={styles.ctaBtn}>
            {profileDraft ? 'Actualizar perfil' : 'Crear perfil'}
          </button>
          <button onClick={() => navigate('/prep')} style={styles.backLink}>
            Elegir otra ruta
          </button>
        </div>
      </div>
    );
  }

  if (!evalResult) return null;

  const { score, level, verdict, physical, technical, actions, plan } = evalResult;
  const rColor = LEVEL_COLORS[level];
  const filled = (score / 100) * CIRC;

  return (
    <div style={styles.page}>
      <div style={styles.hero}>
        <div style={styles.heroLabel}>SUMMIT PREP</div>
        <div style={styles.heroTitle}>{selectedRoute.name}</div>
        <div style={styles.heroSub}>
          {selectedRoute.maxAltitude.toLocaleString()} m · {Difficulty.label(selectedRoute.physicalDifficulty)}
        </div>
      </div>

      <div style={styles.content}>
        <button onClick={() => navigate('/prep')} style={styles.backLink}>
          Elegir otra ruta
        </button>

        {selectedRoute.notice && <RouteNoticeCard notice={selectedRoute.notice} />}

        {/* Score Ring */}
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

        <BlockCard title="Condición física" block={physical} />
        <BlockCard title="Experiencia técnica" block={technical} />
        <p style={styles.note}>
          El resultado es la nota más baja de los dos bloques. En la parte técnica manda la habilidad más floja.
        </p>

        {actions.length > 0 && (
          <>
            <SectionTitle>Qué te falta</SectionTitle>
            <div style={styles.card}>
              {actions.map((action) => (
                <div key={action} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0' }}>
                  <div style={{ width: 6, height: 6, borderRadius: 3, marginTop: 7, flexShrink: 0, background: Colors.tertiary_container }} />
                  <span style={{ fontSize: 14, color: Colors.text_primary, lineHeight: 1.5, flex: 1 }}>{action}</span>
                </div>
              ))}
            </div>
          </>
        )}

        <SectionTitle>Riesgos de la ruta</SectionTitle>
        <div style={styles.card}>
          {selectedRoute.keyRisks.map((risk) => (
            <span key={risk} style={{ fontSize: 14, color: Colors.text_secondary, lineHeight: 1.5, padding: '6px 0' }}>{risk}</span>
          ))}
        </div>

        {/* Training Plan */}
        <SectionTitle>Plan de entrenamiento</SectionTitle>
        {plan.map((block, i) => (
          <WeekCard key={i} block={block} />
        ))}

        <p style={styles.note}>
          Orientación basada en tus respuestas, no una garantía de seguridad. Consulta condiciones, parte meteorológico y profesionales locales antes de salir.
        </p>
        <div style={{ height: 32 }} />
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 16, fontFamily: 'var(--font-display)', fontWeight: 700,
      color: Colors.text_primary, margin: '20px 0 8px',
    }}>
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
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.canvas, overflow: 'hidden' },
  hero: {
    background: `linear-gradient(180deg, #061b0e 0%, #041208 50%, #061b0e 100%)`,
    padding: '24px 20px 20px',
    paddingTop: 'max(24px, env(safe-area-inset-top, 24px))',
    flexShrink: 0,
  },
  heroLabel: {
    fontSize: 11, fontWeight: 700, color: Colors.tertiary_container,
    letterSpacing: '0.12em', marginBottom: 6, textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 800,
    color: Colors.on_primary, letterSpacing: '-0.5px', marginBottom: 4,
  },
  heroSub: { fontSize: 13, color: Colors.on_primary, opacity: 0.75 },
  content: { flex: 1, overflowY: 'auto', padding: '0 16px' },
  searchSection: { flex: 1, overflowY: 'auto', padding: '12px 16px' },
  searchInput: {
    width: '100%', padding: '14px 16px', borderRadius: 12, border: `1px solid ${Colors.border}`,
    background: Colors.surface, fontSize: 14,
    color: Colors.text_primary, outline: 'none', marginBottom: 12,
  },
  routeList: { display: 'flex', flexDirection: 'column', gap: 6 },
  routeCard: {
    display: 'flex', alignItems: 'center', gap: 12, padding: 14,
    background: Colors.surface, borderRadius: 16, border: `1px solid ${Colors.border}`,
    cursor: 'pointer', textAlign: 'left', width: '100%',
  },
  routeName: { fontSize: 14, fontWeight: 700, color: Colors.text_primary, marginBottom: 2 },
  routeMeta: { fontSize: 12, color: Colors.text_secondary, marginBottom: 4 },
  routeStats: { display: 'flex', gap: 8, fontSize: 12, color: Colors.secondary },
  emptySection: {
    flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', gap: 14, padding: 32,
  },
  ctaBtn: {
    marginTop: 8, background: Colors.tertiary_container, color: Colors.on_primary,
    border: 'none', borderRadius: 12, padding: '14px 32px',
    fontSize: 14, fontWeight: 700, cursor: 'pointer',
  },
  backLink: {
    background: 'none', border: 'none', color: Colors.secondary,
    fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '12px 0',
    textDecoration: 'underline', textDecorationColor: Colors.outline,
  },
  note: { fontSize: 12, lineHeight: 1.5, color: Colors.text_secondary, margin: '4px 4px 12px' },
  card: {
    background: Colors.surface, borderRadius: 16, border: `1px solid ${Colors.border}`,
    padding: 14, marginBottom: 4, display: 'flex', flexDirection: 'column',
  },
};
