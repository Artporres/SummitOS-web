import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { stagesByRoute } from '../data/stages';
import { useReadiness } from '../hooks/useReadiness';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { TrekRoute } from '../types';
import { formatHours, formatMeters, formatNumber } from '../utils/format';
import { rateStages, stageReasons } from '../utils/prepInsights';
import { Icon } from './Icon';
import { RouteShape, shapeCaption } from './RouteShape';

export function RouteStages({ route }: { route: TrekRoute }) {
  const profile = useUserProfileStore((s) => s.profile);
  const readiness = useReadiness(profile, route);
  const stages = stagesByRoute[route.id] ?? [];
  const reasons = useMemo(
    () => new Map((profile && readiness ? rateStages(profile, route, readiness) : []).map((k) => [k.stage.day, stageReasons(k)])),
    [profile, route, readiness],
  );
  const hard = stages.filter((s) => reasons.get(s.day)).map((s) => s.day);
  const caption = shapeCaption(stages);

  if (stages.length === 0) {
    return <div style={ui.content}><p style={ui.body}>Todavía no tenemos las etapas de esta ruta.</p></div>;
  }
  return (
    <div style={{ ...ui.content, gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <h2 style={ui.h2}>{stages.length === 1 ? '1 etapa' : `${stages.length} etapas`}</h2>
        {hard.length > 0 && (
          <span style={{ ...ui.meta, fontWeight: 600, color: Colors.warning_text }}>
            {hard.length === 1 ? '1 exigente para ti' : `${hard.length} exigentes para ti`}
          </span>
        )}
      </div>
      <RouteShape stages={stages} height={96} highlight={hard} />
      {(caption || route.stagesSection) && (
        <p style={ui.meta}>{route.stagesSection && `Solo un tramo de la ruta: ${route.stagesSection}. `}{caption}</p>
      )}
      <ol style={{ listStyle: 'none' }}>
        {stages.map((stage) => (
          <li key={stage.day} style={ui.listItem}>
            <Link to={`/route/${route.id}/stages/${stage.day}`} style={ui.row}>
              <span style={{ ...ui.figure, width: 26, fontSize: 18, color: reasons.get(stage.day) ? Colors.warning_text : Colors.text_secondary }}>{stage.day}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 15, lineHeight: 1.35, fontWeight: 600 }}>{stage.name}</span>
                <span style={{ ...ui.meta, display: 'block', marginTop: 2 }}>
                  {formatNumber(stage.distanceKm)} km{stage.elevationGain !== null && `, ${formatMeters(stage.elevationGain)} de subida`}, {formatHours(stage.estimatedHours)}
                </span>
                {reasons.get(stage.day) && (
                  <span style={{ ...ui.meta, display: 'block', fontWeight: 600, color: Colors.warning_text }}>{reasons.get(stage.day)}</span>
                )}
              </span>
              <Icon name="chevron_right" size={20} color={Colors.text_secondary} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
