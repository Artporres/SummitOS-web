import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { routes } from '../data/routes';
import { Colors } from '../theme/colors';
import { filterRoutes } from '../utils/atlasFilters';
import { evaluateReadiness } from '../utils/readiness';
import { useUserProfileStore } from '../store/userProfileStore';
import { AtlasFilters, TrekRoute } from '../types';
import { Difficulty } from '../theme/colors';

const EMPTY_FILTERS: AtlasFilters = {
  durationRange: null,
  distanceRange: null,
  elevationGainRange: null,
  technicalDifficulty: null,
  maxAltitude: null,
  type: null,
  showFavoritesOnly: false,
  showCompletedOnly: false,
  showSuitableOnly: false,
};

function createDotIcon(color: string) {
  return L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function scoreColor(score: number): string {
  if (score >= 70) return Colors.success;
  if (score >= 45) return Colors.warning;
  return Colors.danger;
}

function MapInvalidator({ trigger }: { trigger: number }) {
  const map = useMap();
  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 100);
  }, [map, trigger]);
  return null;
}

export default function AtlasScreen() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<AtlasFilters>(EMPTY_FILTERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const { profile, hasProfile, favoriteRouteIds, completedRouteIds } =
    useUserProfileStore();

  const scoreMap = useMemo<Record<string, number>>(() => {
    if (!hasProfile || !profile) return {};
    const map: Record<string, number> = {};
    for (const r of routes) {
      map[r.id] = evaluateReadiness(profile, r).score;
    }
    return map;
  }, [profile, hasProfile]);

  const filterApplied = useMemo(
    () => filterRoutes(routes, filters, favoriteRouteIds, profile, completedRouteIds),
    [filters, favoriteRouteIds, completedRouteIds, profile],
  );

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filterApplied;
    return filterApplied.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q),
    );
  }, [filterApplied, searchQuery]);

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  return (
    <div style={styles.container}>
      {/* Map */}
      <MapContainer
        center={[20, 0]}
        zoom={3}
        style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapInvalidator trigger={0} />
        {filteredRoutes.map((route) => {
          const { latitude, longitude } = route.coordinates;
          if (!isFinite(latitude) || !isFinite(longitude)) return null;

          const score = scoreMap[route.id];
          const hasScore = hasProfile && score !== undefined;
          const isFav = favoriteRouteIds.includes(route.id);
          const isDone = completedRouteIds.includes(route.id);
          const color = route.notice?.level === 'danger' ? Colors.danger : isDone ? Colors.success : isFav ? Colors.favorite : hasScore ? scoreColor(score) : Colors.primary;

          return (
            <Marker
              key={route.id}
              position={[latitude, longitude]}
              icon={createDotIcon(color)}
              eventHandlers={{
                click: () => navigate(`/route/${route.id}`),
              }}
            >
              <Popup>
                <div style={{ fontFamily: 'var(--font-body)', minWidth: 180 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{route.name}</div>
                  <div style={{ fontSize: 12, color: Colors.on_surface_variant }}>
                    {route.country} · {route.region}
                  </div>
                  <div style={{ fontSize: 12, marginTop: 4, display: 'flex', gap: 6 }}>
                    <span>{route.totalDistance} km</span>
                    <span>+{route.elevationGain.toLocaleString()} m</span>
                    <span style={{ color: Difficulty.color(route.physicalDifficulty) }}>
                      {Difficulty.label(route.physicalDifficulty)}
                    </span>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Header overlay */}
      <div style={styles.headerWrap}>
        <div style={styles.topBar}>
          <span style={styles.logo}>SUMMIT OS</span>
          <span style={styles.routeCount}>{filteredRoutes.length}</span>
        </div>

        <div style={styles.searchRow}>
          <div style={styles.searchBar}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: Colors.text_secondary }}>search</span>
            <input
              type="text"
              placeholder="Explora rutas por nombre, pais o region"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
            <button
              onClick={() => setShowFilters(!showFilters)}
              style={{
                ...styles.filterBtn,
                background: showFilters ? Colors.primary : Colors.surface,
                color: showFilters ? Colors.on_primary : Colors.on_background,
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>tune</span>
            </button>
          </div>
        </div>

        <div style={styles.chipRow}>
          <FilterChipDropdown
            label="DIFICULTAD"
            icon="filter_list"
            value={filters.technicalDifficulty}
            options={[
              { value: 'easy', label: 'Facil' },
              { value: 'moderate', label: 'Moderada' },
              { value: 'technical', label: 'Tecnica' },
              { value: 'alpine', label: 'Alpina' },
            ]}
            isOpen={openDropdown === 'difficulty'}
            onToggle={() => setOpenDropdown(openDropdown === 'difficulty' ? null : 'difficulty')}
            onSelect={(v) => { setFilters(f => ({ ...f, technicalDifficulty: v as any })); setOpenDropdown(null); }}
            onClear={() => { setFilters(f => ({ ...f, technicalDifficulty: null })); setOpenDropdown(null); }}
          />
          <FilterChipDropdown
            label="ELEVACION"
            icon="swap_vert"
            value={filters.elevationGainRange}
            options={[
              { value: 'under_1000', label: '< 1.000 m' },
              { value: '1000_3000', label: '1.000-3.000 m' },
              { value: '3000_6000', label: '3.000-6.000 m' },
              { value: 'over_6000', label: '> 6.000 m' },
            ]}
            isOpen={openDropdown === 'elevation'}
            onToggle={() => setOpenDropdown(openDropdown === 'elevation' ? null : 'elevation')}
            onSelect={(v) => { setFilters(f => ({ ...f, elevationGainRange: v as any })); setOpenDropdown(null); }}
            onClear={() => { setFilters(f => ({ ...f, elevationGainRange: null })); setOpenDropdown(null); }}
          />
          <FilterChipDropdown
            label="LONGITUD"
            icon="straighten"
            value={filters.distanceRange}
            options={[
              { value: 'under_20km', label: '< 20 km' },
              { value: '20_50km', label: '20-50 km' },
              { value: '50_100km', label: '50-100 km' },
              { value: 'over_100km', label: '> 100 km' },
            ]}
            isOpen={openDropdown === 'length'}
            onToggle={() => setOpenDropdown(openDropdown === 'length' ? null : 'length')}
            onSelect={(v) => { setFilters(f => ({ ...f, distanceRange: v as any })); setOpenDropdown(null); }}
            onClear={() => { setFilters(f => ({ ...f, distanceRange: null })); setOpenDropdown(null); }}
          />
        </div>
      </div>

      {/* Filter panel modal */}
      {showFilters && (
        <FilterModal
          filters={filters}
          onApply={(f) => { setFilters(f); setShowFilters(false); }}
          onClose={() => setShowFilters(false)}
        />
      )}
    </div>
  );
}

function FilterChipDropdown({ label, icon, value, options, isOpen, onToggle, onSelect, onClear }: {
  label: string; icon: string; value: string | null;
  options: { value: string; label: string }[];
  isOpen: boolean; onToggle: () => void; onSelect: (v: string) => void; onClear: () => void;
}) {
  const hasValue = value !== null;
  const selectedLabel = options.find(o => o.value === value)?.label;
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={onToggle}
        style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '7px 14px', borderRadius: 4, border: 'none', cursor: 'pointer',
          fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
          fontFamily: 'var(--font-body)', textTransform: 'uppercase' as const,
          background: hasValue ? Colors.primary : Colors.surface,
          color: hasValue ? Colors.on_primary : Colors.text_primary,
        }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>{icon}</span>
        {selectedLabel ?? label}
      </button>
      {isOpen && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, marginTop: 4,
          background: Colors.surface, borderRadius: 12, padding: 6,
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)', zIndex: 3000, minWidth: 140,
          border: `1px solid ${Colors.border}`,
        }}>
          {options.map(opt => (
            <button
              key={opt.value}
              onClick={() => onSelect(opt.value)}
              style={{
                display: 'block', width: '100%', padding: '10px 12px', border: 'none',
                background: value === opt.value ? `${Colors.primary}10` : 'transparent',
                borderRadius: 8, cursor: 'pointer', textAlign: 'left' as const,
                fontSize: 13, fontWeight: value === opt.value ? 700 : 500,
                color: value === opt.value ? Colors.primary : Colors.text_primary,
              }}
            >
              {opt.label}
            </button>
          ))}
          {hasValue && (
            <button
              onClick={onClear}
              style={{
                display: 'block', width: '100%', padding: '10px 12px', border: 'none',
                background: 'transparent', borderRadius: 8, cursor: 'pointer', textAlign: 'left' as const,
                fontSize: 13, fontWeight: 500, color: Colors.danger, marginTop: 2,
                borderTop: `1px solid ${Colors.border}`,
              }}
            >
              Limpiar filtro
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function FilterModal({ filters, onApply, onClose }: {
  filters: AtlasFilters;
  onApply: (f: AtlasFilters) => void;
  onClose: () => void;
}) {
  const [local, setLocal] = useState(filters);

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ fontFamily: 'var(--font-display)', margin: '0 0 16px', fontSize: 18 }}>
          Filtros avanzados
        </h3>

        <FilterSection label="Duracion">
          {(['1_day', '2_3_days', '4_6_days', '7_plus_days'] as const).map(v => (
            <ChipOption key={v} label={v.replace(/_/g, ' ')} active={local.durationRange === v}
              onToggle={() => setLocal(f => ({ ...f, durationRange: f.durationRange === v ? null : v }))} />
          ))}
        </FilterSection>

        <FilterSection label="Distancia">
          {(['under_20km', '20_50km', '50_100km', 'over_100km'] as const).map(v => (
            <ChipOption key={v} label={v.replace(/_/g, ' ')} active={local.distanceRange === v}
              onToggle={() => setLocal(f => ({ ...f, distanceRange: f.distanceRange === v ? null : v }))} />
          ))}
        </FilterSection>

        <FilterSection label="Desnivel">
          {(['under_1000', '1000_3000', '3000_6000', 'over_6000'] as const).map(v => (
            <ChipOption key={v} label={v.replace(/_/g, ' ')} active={local.elevationGainRange === v}
              onToggle={() => setLocal(f => ({ ...f, elevationGainRange: f.elevationGainRange === v ? null : v }))} />
          ))}
        </FilterSection>

        <FilterSection label="Tipo de ruta">
          {(['alpine', 'highland', 'volcanic', 'glacier', 'jungle', 'coastal'] as const).map(v => (
            <ChipOption key={v} label={v} active={local.type === v}
              onToggle={() => setLocal(f => ({ ...f, type: f.type === v ? null : v }))} />
          ))}
        </FilterSection>

        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button onClick={() => onApply(local)} style={styles.applyBtn}>Aplicar</button>
          <button onClick={() => onApply(EMPTY_FILTERS)} style={styles.clearBtn}>Limpiar</button>
        </div>
      </div>
    </div>
  );
}

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: Colors.on_surface_variant, letterSpacing: '0.5px', marginBottom: 6, textTransform: 'uppercase' }}>
        {label}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{children}</div>
    </div>
  );
}

function ChipOption({ label, active, onToggle }: { label: string; active: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} style={{
      padding: '6px 12px',
      borderRadius: 4,
      border: 'none',
      cursor: 'pointer',
      fontSize: 12,
      fontWeight: 600,
      background: active ? Colors.primary : Colors.surface_variant,
      color: active ? Colors.on_primary : Colors.on_background,
    }}>
      {label}
    </button>
  );
}

const EMPTY_FILTERS_RESET: AtlasFilters = { ...EMPTY_FILTERS };

const styles: Record<string, React.CSSProperties> = {
  container: { position: 'relative', width: '100%', height: '100%' },
  headerWrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000 },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: Colors.primary,
    padding: '12px 20px',
    paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
  },
  logo: {
    fontSize: 16,
    fontWeight: 800,
    fontFamily: 'var(--font-display)',
    color: Colors.on_primary,
    letterSpacing: 2,
  },
  routeCount: {
    background: Colors.tertiary_container,
    color: Colors.on_primary,
    borderRadius: 8,
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: 14,
  },
  searchRow: { padding: '8px 16px 0' },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    background: Colors.surface,
    borderRadius: 10,
    padding: '0 4px 0 16px',
    height: 48,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    fontSize: 14,
    color: Colors.on_background,
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    border: 'none',
    cursor: 'pointer',
    fontSize: 18,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chipRow: {
    display: 'flex',
    gap: 8,
    padding: '8px 16px 4px',
  },
  modalOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(0,0,0,0.4)',
    zIndex: 2000,
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  modal: {
    background: Colors.surface_container,
    borderRadius: '24px 24px 0 0',
    padding: 24,
    width: '100%',
    maxWidth: 500,
    maxHeight: '80vh',
    overflowY: 'auto' as const,
  },
  applyBtn: {
    flex: 1,
    padding: '14px 0',
    background: Colors.primary,
    color: Colors.on_primary,
    border: 'none',
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
  },
  clearBtn: {
    padding: '14px 20px',
    background: Colors.surface_variant,
    color: Colors.on_background,
    border: 'none',
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 14,
    cursor: 'pointer',
  },
};
