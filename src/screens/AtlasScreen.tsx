import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Icon } from '../components/Icon';
import { ScoreFigure } from '../components/RouteRow';
import { RouteShape } from '../components/RouteShape';
import { Sheet } from '../components/Sheet';
import { routes } from '../data/routes';
import { stagesByRoute } from '../data/stages';
import { useSheet } from '../hooks/useSheet';
import { EMPTY_FILTERS, useAtlasStore } from '../store/atlasStore';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors, LEVEL_COLORS } from '../theme/colors';
import { ui } from '../theme/ui';
import type { AtlasFilters, TrekRoute } from '../types';
import { filterRoutes } from '../utils/atlasFilters';
import { formatCountries, formatRoute } from '../utils/format';
import { STATUS_OPTIONS } from '../utils/myRoutes';
import { evaluateReadiness } from '../utils/readiness';
import { searchRoutes } from '../utils/routeSearch';
import { seasonLabel } from '../utils/season';

const NOTICE_COLOR = '#6B21A8';
const FOCUS_ZOOM = 7;
/** Room the preview takes at the bottom of the map */
const PREVIEW_HEIGHT = 280;

function dotIcon(color: string, isMine: boolean, isSelected: boolean) {
  const size = isSelected ? 26 : isMine ? 20 : 14;
  // The touch area is larger than the dot.
  const area = Math.max(size, 30);
  const ring = isMine ? `3px solid ${Colors.primary}` : '2px solid white';
  return L.divIcon({
    className: '',
    html: `<div style="width:${area}px;height:${area}px;display:flex;align-items:center;justify-content:center"><div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:${ring};box-shadow:0 1px 4px rgba(0,0,0,0.35)"></div></div>`,
    iconSize: [area, area],
    iconAnchor: [area / 2, area / 2],
  });
}

export default function AtlasScreen() {
  const { filters, query, selectedId, view } = useAtlasStore();
  const { profile, myRoutes } = useUserProfileStore();
  const { openSheet, open, close } = useSheet();
  const [map, setMap] = useState<L.Map | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [initialView] = useState(view);

  const levels = useMemo(
    () => new Map(profile ? routes.map((r) => [r.id, evaluateReadiness(profile, r)]) : []),
    [profile],
  );
  const filtered = useMemo(() => filterRoutes(routes, filters, profile), [filters, profile]);
  const results = useMemo(() => searchRoutes(filtered, query), [filtered, query]);
  const selected = results.find((r) => r.id === selectedId) ?? null;
  const filterCount = Object.values(filters).filter(Boolean).length;
  const showResults = isSearching && query.trim() !== '';

  const colorOf = (route: TrekRoute) => {
    if (route.notice?.level === 'danger') return NOTICE_COLOR;
    const level = levels.get(route.id)?.level;
    return level ? LEVEL_COLORS[level] : Colors.secondary;
  };
  const select = (route: TrekRoute) => {
    useAtlasStore.setState({ selectedId: route.id });
    if (!map) return;
    // Moves the map only when the preview would cover the dot.
    const { y } = map.latLngToContainerPoint([route.coordinates.latitude, route.coordinates.longitude]);
    const hidden = y - (map.getSize().y - PREVIEW_HEIGHT - 30);
    if (hidden > 0) map.panBy([0, hidden]);
  };
  const pick = (route: TrekRoute) => {
    setIsSearching(false);
    useAtlasStore.setState({ selectedId: route.id });
    const { latitude, longitude } = route.coordinates;
    map?.setView([latitude, longitude], Math.max(map.getZoom(), FOCUS_ZOOM));
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: Colors.primary }}>
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Atlas de rutas</h1>
      <div style={{ flexShrink: 0, display: 'flex', gap: 8, padding: '10px 16px', paddingTop: 'max(10px, env(safe-area-inset-top, 10px))' }}>
        <label style={styles.search}>
          <Icon name="search" color={Colors.text_secondary} />
          <input type="text" aria-label="Buscar rutas" placeholder="Nombre, país o cordillera" value={query} autoComplete="off" enterKeyHint="search"
            onFocus={() => setIsSearching(true)}
            onChange={(e) => { setIsSearching(true); useAtlasStore.setState({ query: e.target.value }); }}
            style={styles.searchInput} />
          {query && (
            <button type="button" aria-label="Borrar búsqueda" onClick={() => useAtlasStore.setState({ query: '' })} style={styles.clear}>
              <Icon name="close" size={20} />
            </button>
          )}
        </label>
        <button onClick={() => open('filters')} aria-label={filterCount > 0 ? `Filtros, ${filterCount} activos` : 'Filtros'}
          style={{ ...styles.filters, ...(filterCount > 0 ? { background: Colors.surface, color: Colors.text_primary } : {}) }}>
          <Icon name="tune" />{filterCount > 0 && filterCount}
        </button>
      </div>

      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <MapContainer ref={setMap} center={initialView.center} zoom={initialView.zoom} zoomControl={false} style={{ position: 'absolute', inset: 0 }}>
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
          <MapMemory />
          {results.map((route) => (
            <Marker key={route.id} position={[route.coordinates.latitude, route.coordinates.longitude]} title={route.name} alt={route.name}
              icon={dotIcon(colorOf(route), route.id in myRoutes, route.id === selected?.id)} zIndexOffset={route.id === selected?.id ? 1000 : 0}
              eventHandlers={{ click: () => select(route) }} />
          ))}
        </MapContainer>

        {showResults && <Results results={results} onPick={pick} hasFilters={filterCount > 0} />}
        {!showResults && !selected && <Legend hasProfile={profile !== null} />}
        {!showResults && selected && (
          <Preview route={selected} score={levels.get(selected.id)?.score} status={STATUS_OPTIONS.find((o) => o.value === myRoutes[selected.id]?.status)?.label} />
        )}
      </div>

      {openSheet === 'filters' && <FilterSheet filters={filters} count={results.length} hasProfile={profile !== null} onClose={close} />}
    </div>
  );
}

/** Remembers the position of the map; a tap outside the dots closes the preview */
function MapMemory() {
  const map = useMap();
  useMapEvents({
    moveend: () => {
      const { lat, lng } = map.getCenter();
      useAtlasStore.setState({ view: { center: [lat, lng], zoom: map.getZoom() } });
    },
    click: () => useAtlasStore.setState({ selectedId: null }),
  });
  return null;
}

function Results({ results, onPick, hasFilters }: { results: TrekRoute[]; onPick: (route: TrekRoute) => void; hasFilters: boolean }) {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 1000, overflowY: 'auto', background: Colors.canvas, padding: '4px 20px 20px' }}>
      {results.length === 0 && (
        <p style={{ ...ui.body, padding: '20px 0' }}>
          No hay rutas que coincidan. {hasFilters ? 'Prueba con menos palabras o quita algún filtro.' : 'Prueba con menos palabras.'}
        </p>
      )}
      <ul style={{ listStyle: 'none' }}>
        {results.map((route, i) => (
          <li key={route.id} style={i > 0 ? ui.listItem : undefined}>
            <button onClick={() => onPick(route)} style={ui.row}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ ...ui.h3, display: 'block' }}>{route.name}</span>
                <span style={ui.meta}>{formatCountries(route)}, {formatRoute(route)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Preview({ route, score, status }: { route: TrekRoute; score: number | undefined; status: string | undefined }) {
  return (
    <section aria-label={route.name} style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 1000, maxWidth: 640, margin: '0 auto', padding: '18px 20px 20px',
      borderRadius: '24px 24px 0 0', background: Colors.surface, display: 'grid', gap: 14,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 style={ui.h2}>{route.name}</h2>
          <p style={{ ...ui.meta, marginTop: 2 }}>{formatRoute(route)}. {seasonLabel(route)}</p>
          {route.notice?.level === 'danger' && <p style={{ ...ui.meta, fontWeight: 600, color: Colors.danger }}>Tiene un aviso importante</p>}
          {status && <p style={{ ...ui.meta, fontWeight: 600, color: Colors.text_primary }}>{status} en Mis rutas</p>}
        </div>
        {score !== undefined && <ScoreFigure score={score} />}
        <button aria-label="Cerrar" onClick={() => useAtlasStore.setState({ selectedId: null })} style={{ ...styles.clear, margin: '-8px -12px 0 -8px' }}>
          <Icon name="close" />
        </button>
      </div>
      <RouteShape stages={stagesByRoute[route.id] ?? []} height={64} />
      <Link to={`/route/${route.id}`} style={ui.primary}>Ver ruta</Link>
    </section>
  );
}

function Legend({ hasProfile }: { hasProfile: boolean }) {
  const items = hasProfile
    ? [['Listo', LEVEL_COLORS.green], ['Cerca', LEVEL_COLORS.orange], ['Todavía no', LEVEL_COLORS.red], ['Con aviso', NOTICE_COLOR]]
    : [['Ruta', Colors.secondary], ['Con aviso', NOTICE_COLOR]];
  return (
    <ul aria-label="Colores del mapa" style={{
      position: 'absolute', left: 12, bottom: 24, zIndex: 1000, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '4px 12px',
      padding: '8px 12px', borderRadius: 12, background: Colors.surface, fontSize: 13,
    }}>
      {items.map(([label, color]) => (
        <li key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span aria-hidden style={{ width: 10, height: 10, borderRadius: 5, background: color }} />{label}
        </li>
      ))}
    </ul>
  );
}

type RangeKey = 'durationRange' | 'technicalDifficulty' | 'distanceRange' | 'elevationGainRange' | 'type';

const FILTER_GROUPS: { [K in RangeKey]: { key: K; label: string; options: [NonNullable<AtlasFilters[K]>, string][] } }[RangeKey][] = [
  { key: 'durationRange', label: 'Duración', options: [['1_day', '1 día'], ['2_3_days', '2-3 días'], ['4_6_days', '4-6 días'], ['7_plus_days', '7 o más']] },
  { key: 'technicalDifficulty', label: 'Dificultad técnica', options: [['easy', 'Fácil'], ['moderate', 'Moderada'], ['technical', 'Técnica'], ['alpine', 'Alpina']] },
  { key: 'distanceRange', label: 'Distancia', options: [['under_20km', 'Menos de 20 km'], ['20_50km', '20-50 km'], ['50_100km', '50-100 km'], ['over_100km', 'Más de 100 km']] },
  { key: 'elevationGainRange', label: 'Subida total', options: [['under_1000', 'Menos de 1.000 m'], ['1000_3000', '1.000-3.000 m'], ['3000_6000', '3.000-6.000 m'], ['over_6000', 'Más de 6.000 m']] },
  { key: 'type', label: 'Paisaje', options: [['alpine', 'Alpino'], ['highland', 'Altiplano'], ['volcanic', 'Volcánico'], ['glacier', 'Glaciar'], ['jungle', 'Selva'], ['coastal', 'Costero']] },
];

/** Applies each choice at once, so the button can say how many routes are left */
function FilterSheet({ filters, count, hasProfile, onClose }: { filters: AtlasFilters; count: number; hasProfile: boolean; onClose: () => void }) {
  const change = (values: Partial<AtlasFilters>) => useAtlasStore.setState({ filters: { ...filters, ...values } });
  const hasFilters = Object.values(filters).some(Boolean);
  return (
    <Sheet title="Filtros" onClose={onClose} footer={(
      <div style={{ display: 'flex', gap: 8 }}>
        {hasFilters && <button onClick={() => change(EMPTY_FILTERS)} style={ui.secondary}>Quitar filtros</button>}
        <button onClick={onClose} style={{ ...ui.primary, flex: 1 }}>
          {count === 0 ? 'Ninguna ruta' : count === 1 ? 'Ver 1 ruta' : `Ver ${count} rutas`}
        </button>
      </div>
    )}>
      <div style={{ display: 'grid', gap: 22 }}>
        {hasProfile && (
          <Choice label="Solo rutas a mi alcance" isActive={filters.showSuitableOnly} onClick={() => change({ showSuitableOnly: !filters.showSuitableOnly })} />
        )}
        {FILTER_GROUPS.map(({ key, label, options }) => (
          <div key={key} role="group" aria-label={label}>
            <h3 style={{ ...ui.h3, marginBottom: 10 }}>{label}</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {options.map(([value, text]) => (
                <Choice key={value} label={text} isActive={filters[key] === value} onClick={() => change({ [key]: filters[key] === value ? null : value })} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

function Choice({ label, isActive, onClick }: { label: string; isActive: boolean; onClick: () => void }) {
  return (
    <button aria-pressed={isActive} onClick={onClick} style={{
      minHeight: 44, padding: '0 14px', borderRadius: 12, cursor: 'pointer', fontSize: 15, fontWeight: 600, justifySelf: 'start',
      border: `1px solid ${isActive ? Colors.primary : Colors.outline_variant}`,
      background: isActive ? Colors.primary : Colors.surface, color: isActive ? Colors.on_primary : Colors.text_primary,
    }}>
      {label}
    </button>
  );
}

const styles: Record<string, React.CSSProperties> = {
  search: {
    flex: 1, minWidth: 0, minHeight: 48, padding: '0 4px 0 14px', borderRadius: 12, background: Colors.surface,
    display: 'flex', alignItems: 'center', gap: 10,
  },
  searchInput: { flex: 1, minWidth: 0, minHeight: 44, border: 'none', outline: 'none', background: 'transparent', fontSize: 16, color: Colors.text_primary },
  clear: {
    width: 44, height: 44, flexShrink: 0, border: 'none', background: 'none', color: Colors.text_secondary, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  filters: {
    minWidth: 48, padding: '0 12px', borderRadius: 12, border: 'none', cursor: 'pointer', background: Colors.primary_container, color: Colors.on_primary,
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 15, fontWeight: 700,
  },
};
