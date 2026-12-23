import { useEffect, useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackButton } from '../components/BackButton';
import { Icon } from '../components/Icon';
import { RouteShape } from '../components/RouteShape';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { useReadiness } from '../hooks/useReadiness';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { Stage } from '../types';
import { formatHours, formatMeters, formatNumber } from '../utils/format';
import { rateStages, stageReasons } from '../utils/prepInsights';
import NotFound from './NotFound';

export default function StageScreen() {
  const { routeId = '', day } = useParams();
  const profile = useUserProfileStore((s) => s.profile);
  const route = routes.find((r) => r.id === routeId) ?? null;
  const readiness = useReadiness(profile, route);
  const stages = stagesByRoute[routeId] ?? [];
  const index = stages.findIndex((s) => String(s.day) === day);
  const stage = stages[index];
  const reasons = useMemo(() => {
    const rated = profile && route && readiness ? rateStages(profile, route, readiness).find((k) => String(k.stage.day) === day) : undefined;
    return rated ? stageReasons(rated) : null;
  }, [profile, route, readiness, day]);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [day]);

  if (!route || !stage) return <NotFound />;

  return (
    <div ref={scrollRef} style={ui.screen}>
      <header style={{ flexShrink: 0, padding: '4px 20px 22px 8px', paddingTop: 'max(4px, env(safe-area-inset-top, 4px))', background: Colors.primary, color: Colors.on_primary }}>
        <BackButton fallback={`/route/${route.id}/stages`} />
        <p style={{ ...ui.meta, padding: '4px 0 4px 12px', color: Colors.on_primary_muted }}>{route.name}, etapa {stage.day} de {stages.length}</p>
        <h1 style={{ ...ui.h1, paddingLeft: 12 }}>{stage.name}</h1>
      </header>
      <div style={ui.content}>
        <div>
          <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '18px 16px' }}>
            <Fact label="Distancia" value={`${formatNumber(stage.distanceKm)} km`} />
            <Fact label="Tiempo estimado" value={formatHours(stage.estimatedHours)} />
            <Fact label="Subida" value={formatMeters(stage.elevationGain)} />
            <Fact label="Bajada" value={formatMeters(stage.elevationLoss)} />
          </dl>
          {reasons && <p style={{ ...ui.body, marginTop: 18, fontWeight: 600, color: Colors.warning_text }}>{reasons}</p>}
        </div>
        {stage.profile.length > 1 && <Altitudes stage={stage} />}
        <p style={{ fontSize: 16, lineHeight: 1.6 }}>{stage.highlight}</p>
        {stage.accommodation && (
          <section>
            <h2 style={ui.h2}>Dónde dormir</h2>
            <p style={{ ...ui.body, marginTop: 8 }}>{stage.accommodation}</p>
          </section>
        )}
      </div>
      {stages.length > 1 && (
        <nav aria-label="Etapas" style={{ ...ui.footer, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
          <StageLink routeId={route.id} stage={stages[index - 1]} direction="previous" />
          <StageLink routeId={route.id} stage={stages[index + 1]} direction="next" />
        </nav>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column-reverse' }}>
      <dt style={ui.meta}>{label}</dt>
      <dd style={{ ...ui.figure, fontSize: 22 }}>{value}</dd>
    </div>
  );
}

function Altitudes({ stage }: { stage: Stage }) {
  const altitudes = stage.profile.map(([, m]) => m);
  const points = [
    { label: 'Salida', value: altitudes[0] },
    { label: 'Punto más alto', value: Math.max(...altitudes) },
    { label: 'Llegada', value: altitudes[altitudes.length - 1] },
  ];
  return (
    <section aria-label="Altitud de la etapa">
      <RouteShape stages={[stage]} height={120} />
      <dl style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
        {points.map(({ label, value }, i) => (
          <div key={label} style={{ textAlign: i === 0 ? 'left' : i === 1 ? 'center' : 'right' }}>
            <dt style={ui.meta}>{label}</dt>
            <dd style={{ ...ui.figure, fontSize: 16 }}>{formatMeters(value)}</dd>
          </div>
        ))}
      </dl>
      <p style={{ ...ui.meta, marginTop: 10 }}>Perfil aproximado: no recoge todos los repechos.</p>
    </section>
  );
}

/** Replaces the history entry, so "back" always returns to the list of stages */
function StageLink({ routeId, stage, direction }: { routeId: string; stage: Stage | undefined; direction: 'previous' | 'next' }) {
  if (!stage) return <span />;
  const isNext = direction === 'next';
  return (
    <Link to={`/route/${routeId}/stages/${stage.day}`} replace style={{ ...ui.secondary, padding: '0 12px' }}>
      {!isNext && <Icon name="arrow_back" size={20} />}
      Etapa {stage.day}
      {isNext && <Icon name="arrow_forward" size={20} />}
    </Link>
  );
}
