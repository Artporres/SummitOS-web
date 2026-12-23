import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { stagesByRoute } from '../data/stages';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { TrekRoute } from '../types';
import { formatNumber } from '../utils/format';
import { isInSeason, seasonLabel } from '../utils/season';
import { sourceSites } from '../utils/sources';
import { RouteNoticeCard } from './RouteNoticeCard';
import { RouteShape, shapeCaption } from './RouteShape';

const CONFIDENCE_LABELS = { high: 'alta', medium: 'media', low: 'baja' } as const;

export function RouteOverview({ route }: { route: TrekRoute }) {
  const navigate = useNavigate();
  const [today] = useState(() => new Date());
  const status = useUserProfileStore((s) => s.myRoutes[route.id]?.status);
  const setRouteStatus = useUserProfileStore((s) => s.setRouteStatus);
  const stages = stagesByRoute[route.id] ?? [];
  const caption = shapeCaption(stages);
  const sources = sourceSites(route.id);
  const canPrepare = status !== 'planned' && status !== 'completed' && route.notice?.level !== 'danger';

  const prepare = () => {
    setRouteStatus(route.id, 'planned');
    navigate(`/route/${route.id}/prep`, { replace: true });
  };

  return (
    <>
      <div style={{ flexShrink: 0, paddingTop: 24, background: Colors.primary }}><RouteShape stages={stages} height={96} dark /></div>
      <div style={ui.content}>
        {route.notice && <RouteNoticeCard notice={route.notice} />}
        <div>
          <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '20px 16px' }}>
            <Fact label="Distancia" value={formatNumber(route.totalDistance)} unit="km" />
            <Fact label={route.gainIsMinimum ? 'Subida total, al menos' : 'Subida total'} value={formatNumber(route.elevationGain)} unit="m" />
            <Fact label="Duración" value={String(route.durationDays)} unit={route.durationDays === 1 ? 'día' : 'días'} />
            <Fact label="Punto más alto" value={formatNumber(route.maxAltitude)} unit="m" />
          </dl>
          {caption && <p style={{ ...ui.meta, marginTop: 16 }}>{caption}</p>}
        </div>

        <div style={{ borderTop: `1px solid ${Colors.border}`, borderBottom: `1px solid ${Colors.border}`, padding: '14px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 15 }}>
            <span style={{ color: Colors.text_secondary, whiteSpace: 'nowrap' }}>Mejor época</span>
            <strong style={{ textAlign: 'right' }}>{seasonLabel(route)}</strong>
          </div>
          {!isInSeason(route, today) && (
            <p style={{ ...ui.meta, marginTop: 4, color: Colors.warning_text, fontWeight: 600 }}>Ahora está fuera de temporada</p>
          )}
        </div>

        <p style={{ fontSize: 16, lineHeight: 1.6 }}>{route.shortDescription}</p>

        {route.keyRisks.length > 0 && <TextList title="Riesgos" items={route.keyRisks} />}
        {route.permitsRequired.length > 0 && <TextList title="Permisos" items={route.permitsRequired} />}

        <section>
          <h2 style={ui.h2}>Fuentes</h2>
          <p style={{ ...ui.meta, marginTop: 6 }}>Datos con confianza {CONFIDENCE_LABELS[route.dataConfidence]}.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 16 }}>
            {sources.map(({ site, url }) => (
              <a key={site} href={url} target="_blank" rel="noreferrer" style={{ ...ui.textButton, fontSize: 14, textDecoration: 'underline' }}>
                {site}
              </a>
            ))}
          </div>
        </section>
      </div>
      {canPrepare && (
        <div style={ui.footer}><button onClick={prepare} style={ui.primary}>Preparar esta ruta</button></div>
      )}
    </>
  );
}

function Fact({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column-reverse' }}>
      <dt style={ui.meta}>{label}</dt>
      <dd style={{ ...ui.figure, fontSize: 28, lineHeight: 1.25 }}>
        {value} <span style={{ fontSize: 16, fontWeight: 500, color: Colors.text_secondary }}>{unit}</span>
      </dd>
    </div>
  );
}

function TextList({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h2 style={ui.h2}>{title}</h2>
      <ul style={ui.list}>
        {items.map((item) => <li key={item} style={{ ...ui.listItem, ...ui.body, padding: '12px 0' }}>{item}</li>)}
      </ul>
    </section>
  );
}
