import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { routes } from '../data/routes';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { MountainProfile } from '../types';
import { formatNumber } from '../utils/format';
import { completedStats, routesWithStatus } from '../utils/myRoutes';
import type { CompletedStats } from '../utils/myRoutes';
import { evaluateReadiness } from '../utils/readiness';

export default function ProfileScreen() {
  const { profile, profileDraft, clearProfile, myRoutes } = useUserProfileStore();
  const stats = useMemo(() => completedStats(routesWithStatus(myRoutes, 'completed')), [myRoutes]);

  const handleClear = () => {
    if (confirm('¿Seguro que quieres borrar tu perfil? Tus rutas se conservan.')) clearProfile();
  };

  return (
    <div style={ui.screen}>
      <header style={{ flexShrink: 0, padding: '22px 20px 18px', paddingTop: 'max(22px, env(safe-area-inset-top, 22px))', background: Colors.primary, color: Colors.on_primary }}>
        <h1 style={ui.h1}>Perfil</h1>
      </header>
      {profile && <Reach profile={profile} />}
      <div style={ui.content}>
        {!profile && (
          <section>
            <h2 style={ui.h2}>{profileDraft ? 'Actualiza tu perfil' : 'Descubre qué rutas están a tu alcance'}</h2>
            <p style={{ ...ui.body, marginTop: 8 }}>
              {profileDraft
                ? 'El cuestionario ha cambiado. Conservamos tus datos válidos; completa el resto.'
                : 'Responde 10 preguntas sobre lo que ya has hecho en la montaña.'}
            </p>
            <Link to="/profile/edit" style={{ ...ui.primary, marginTop: 20 }}>{profileDraft ? 'Actualizar perfil' : 'Crear perfil'}</Link>
          </section>
        )}
        <section>
          <h2 style={ui.h2}>Lo que has hecho</h2>
          {stats ? <Achievements stats={stats} /> : (
            <p style={{ ...ui.body, marginTop: 8 }}>Marca una ruta como hecha para ver aquí tus kilómetros, desnivel y países.</p>
          )}
        </section>
        {profile && (
          <section>
            <h2 style={ui.h2}>Tus datos</h2>
            <dl style={{ ...ui.list, borderBottom: `1px solid ${Colors.border}` }}>
              <Line label="Edad" value={`${profile.age} años`} />
              <Line label="Peso" value={`${profile.weightKg} kg`} />
              <Line label="Mochila" value={`${profile.packWeightKg} kg`} />
              <Line label="Actividad" value={`${profile.trainingDaysPerWeek} ${profile.trainingDaysPerWeek === 1 ? 'día' : 'días'} por semana`} />
            </dl>
            <Link to="/profile/edit" style={{ ...ui.secondary, marginTop: 20 }}>Editar perfil</Link>
            <button onClick={handleClear} style={{ ...ui.textButton, marginTop: 12, color: Colors.danger }}>Borrar perfil</button>
          </section>
        )}
      </div>
    </div>
  );
}

/** How much of the catalogue this person can do today */
function Reach({ profile }: { profile: MountainProfile }) {
  const reach = useMemo(() => {
    const results = routes.filter((r) => r.notice?.level !== 'danger').map((r) => evaluateReadiness(profile, r));
    return {
      ready: results.filter((r) => r.level === 'green').length,
      physical: results.filter((r) => r.physical.level === 'green').length,
      technical: results.filter((r) => r.technical.level === 'green').length,
    };
  }, [profile]);
  return (
    <section style={{ flexShrink: 0, marginTop: -1, padding: '5px 20px 26px', background: Colors.primary, color: Colors.on_primary }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span style={{ ...ui.figure, fontSize: 72, lineHeight: 1, letterSpacing: '-0.05em', color: Colors.tertiary_container }}>{reach.ready}</span>
        <h2 style={{ ...ui.h2, flex: 1 }}>{reach.ready === 1 ? 'ruta a tu alcance' : 'rutas a tu alcance'} de {routes.length}</h2>
      </div>
      <ReachBar label="Listo físicamente" count={reach.physical} />
      <ReachBar label="Listo técnicamente" count={reach.technical} />
    </section>
  );
}

function ReachBar({ label, count }: { label: string; count: number }) {
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: Colors.on_primary_muted }}>
        <span>{label}</span><span style={{ fontWeight: 600, color: Colors.on_primary }}>{count} rutas</span>
      </div>
      <div style={{ marginTop: 6, height: 6, borderRadius: 3, background: '#3A5443' }}>
        <div style={{ width: `${(count / routes.length) * 100}%`, height: '100%', borderRadius: 3, background: Colors.tertiary_container }} />
      </div>
    </div>
  );
}

function Achievements({ stats }: { stats: CompletedStats }) {
  return (
    <>
      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '18px 16px', margin: '16px 0 20px' }}>
        <Figure value={formatNumber(stats.count)} label={stats.count === 1 ? 'Ruta' : 'Rutas'} />
        <Figure value={formatNumber(stats.countries)} label={stats.countries === 1 ? 'País' : 'Países'} />
        <Figure value={`${formatNumber(stats.distanceKm)} km`} label="Distancia" />
        <Figure value={`${formatNumber(stats.gainM)} m`} label={stats.gainIsMinimum ? 'Subida, al menos' : 'Subida'} />
      </dl>
      <dl style={{ borderBottom: `1px solid ${Colors.border}` }}>
        <Line label="Ruta más larga" detail={stats.longest.name} value={`${formatNumber(stats.longest.totalDistance)} km`} />
        <Line label="Mayor altitud" detail={stats.highest.name} value={`${formatNumber(stats.highest.maxAltitude)} m`} />
      </dl>
    </>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column-reverse' }}>
      <dt style={ui.meta}>{label}</dt>
      <dd style={{ ...ui.figure, fontSize: 26 }}>{value}</dd>
    </div>
  );
}

function Line({ label, detail, value }: { label: string; detail?: string; value: string }) {
  return (
    <div style={{ ...ui.listItem, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '12px 0' }}>
      <dt style={ui.meta}>
        {label}
        {detail && <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: Colors.text_primary }}>{detail}</span>}
      </dt>
      <dd style={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap' }}>{value}</dd>
    </div>
  );
}
