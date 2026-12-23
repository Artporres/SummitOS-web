import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { formatCompletedOn } from '../components/CompletedDate';
import { Icon } from '../components/Icon';
import { LinkRow, ScoreFigure } from '../components/RouteRow';
import { RouteShape } from '../components/RouteShape';
import { stagesByRoute } from '../data/stages';
import { useReadiness } from '../hooks/useReadiness';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { TrekRoute } from '../types';
import { formatRoute } from '../utils/format';
import { routesWithStatus } from '../utils/myRoutes';
import { findPriorities } from '../utils/prepInsights';

export default function MyRoutesScreen() {
  const myRoutes = useUserProfileStore((s) => s.myRoutes);
  const [goal, ...otherGoals] = useMemo(() => routesWithStatus(myRoutes, 'planned'), [myRoutes]);
  const saved = useMemo(() => routesWithStatus(myRoutes, 'saved'), [myRoutes]);
  const completed = useMemo(() => routesWithStatus(myRoutes, 'completed'), [myRoutes]);
  const isEmpty = !goal && saved.length === 0 && completed.length === 0;

  return (
    <div style={ui.screen}>
      <header style={{ flexShrink: 0, padding: '22px 20px 18px', paddingTop: 'max(22px, env(safe-area-inset-top, 22px))', background: Colors.primary, color: Colors.on_primary }}>
        <h1 style={ui.h1}>Mis rutas</h1>
      </header>
      {goal && <Goal route={goal} />}
      <div style={ui.content}>
        {!goal && (
          <section>
            <h2 style={ui.h2}>{isEmpty ? 'Elige tu primera ruta' : 'Elige tu próximo objetivo'}</h2>
            <p style={{ ...ui.body, marginTop: 8 }}>
              {saved.length > 0
                ? 'Abre una de tus rutas guardadas y pulsa «Preparar esta ruta».'
                : 'Busca una ruta en el Atlas y pulsa «Preparar esta ruta». Aquí verás qué te falta para hacerla.'}
            </p>
            {saved.length === 0 && <Link to="/atlas" style={{ ...ui.primary, marginTop: 20 }}>Explorar rutas</Link>}
          </section>
        )}
        <RouteList title="También preparando" routes={otherGoals} section="/prep" />
        <RouteList title="Guardadas" routes={saved} section="" />
        {completed.length > 0 && (
          <section>
            <h2 style={ui.h2}>Hechas</h2>
            <ul style={ui.list}>
              {completed.map((route) => {
                const date = myRoutes[route.id].completedOn;
                return (
                  <li key={route.id} style={ui.listItem}>
                    <LinkRow to={`/route/${route.id}`} state={date ? undefined : { sheet: 'status' }} title={route.name} meta={formatRoute(route)}
                      trailing={<span style={date ? ui.meta : { ...ui.meta, fontWeight: 600, color: Colors.text_primary }}>{date ? formatCompletedOn(date) : 'Añadir fecha'}</span>} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function RouteList({ title, routes, section }: { title: string; routes: TrekRoute[]; section: string }) {
  if (routes.length === 0) return null;
  return (
    <section>
      <h2 style={ui.h2}>{title}</h2>
      <ul style={ui.list}>
        {routes.map((route) => <li key={route.id} style={ui.listItem}><ScoredRow route={route} section={section} /></li>)}
      </ul>
    </section>
  );
}

function ScoredRow({ route, section }: { route: TrekRoute; section: string }) {
  const readiness = useReadiness(useUserProfileStore((s) => s.profile), route);
  return (
    <LinkRow to={`/route/${route.id}${section}`} title={route.name} meta={formatRoute(route)} trailing={readiness && <ScoreFigure score={readiness.score} />}>
      {route.notice?.level === 'danger' && <span style={{ ...ui.meta, display: 'block', fontWeight: 600, color: Colors.danger }}>Tiene un aviso importante</span>}
    </LinkRow>
  );
}

/** The route the person is working on, with the one thing to do next */
function Goal({ route }: { route: TrekRoute }) {
  const readiness = useReadiness(useUserProfileStore((s) => s.profile), route);
  const nextStep = !readiness ? 'Completa tu perfil para ver qué te falta'
    : readiness.level === 'green' ? readiness.verdict
    : findPriorities(readiness)[0]?.action ?? readiness.verdict;
  return (
    <Link to={`/route/${route.id}/prep`} style={{ flexShrink: 0, marginTop: -1, display: 'block', background: Colors.primary, color: Colors.on_primary, textDecoration: 'none' }}>
      <div style={{ padding: '4px 20px 18px' }}>
        <p style={{ ...ui.meta, color: Colors.on_primary_muted }}>Preparando</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, marginTop: 4 }}>
          <h2 style={{ ...ui.h1, flex: 1, minWidth: 0 }}>{route.name}</h2>
          {readiness && (
            <span aria-label={`Tu preparación: ${readiness.score} de 100`}
              style={{ ...ui.figure, fontSize: 56, lineHeight: 0.9, letterSpacing: '-0.04em', color: Colors.tertiary_container }}>{readiness.score}</span>
          )}
        </div>
      </div>
      <RouteShape stages={stagesByRoute[route.id] ?? []} height={84} dark />
      <div style={{ padding: '16px 20px 20px', display: 'flex', alignItems: 'center', gap: 12, background: Colors.primary_container }}>
        <div style={{ flex: 1 }}>
          {route.notice?.level === 'danger' && <p style={{ ...ui.meta, marginBottom: 6, fontWeight: 600, color: Colors.on_primary }}>Esta ruta tiene un aviso importante</p>}
          <p style={{ ...ui.meta, color: Colors.on_primary_muted }}>Siguiente paso</p>
          <p style={{ ...ui.h3, marginTop: 2 }}>{nextStep}</p>
        </div>
        <Icon name="chevron_right" />
      </div>
    </Link>
  );
}
