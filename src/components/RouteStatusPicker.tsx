import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { STATUS_OPTIONS } from '../utils/myRoutes';

/** Pressing the active status removes the route from My Routes */
export function RouteStatusPicker({ routeId }: { routeId: string }) {
  const status = useUserProfileStore((s) => s.myRoutes[routeId]?.status);
  const setRouteStatus = useUserProfileStore((s) => s.setRouteStatus);
  return (
    <div role="group" aria-label="Estado en Mis rutas" style={{ display: 'flex', gap: 8 }}>
      {STATUS_OPTIONS.map((option) => {
        const active = status === option.value;
        return (
          <button key={option.value} aria-pressed={active}
            onClick={() => setRouteStatus(routeId, active ? null : option.value)}
            style={{
              flex: 1, minWidth: 0, minHeight: 56, padding: '6px 4px', borderRadius: 12, cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
              fontSize: 12, fontWeight: 700,
              border: `1px solid ${active ? Colors.primary : Colors.border}`,
              background: active ? Colors.primary : Colors.surface,
              color: active ? Colors.on_primary : Colors.text_primary,
            }}>
            <span className="material-symbols-outlined" aria-hidden
              style={{ fontSize: 20, fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}>{option.icon}</span>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
