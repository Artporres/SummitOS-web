import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';
import { ui } from '../theme/ui';
import type { RouteStatus } from '../types';
import { STATUS_OPTIONS } from '../utils/myRoutes';
import { CompletedDate } from './CompletedDate';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

/** The only place where the status of a route changes */
export function StatusSheet({ routeId, routeName, onClose }: { routeId: string; routeName: string; onClose: () => void }) {
  const status = useUserProfileStore((s) => s.myRoutes[routeId]?.status);
  const setRouteStatus = useUserProfileStore((s) => s.setRouteStatus);

  const choose = (value: RouteStatus | null) => {
    if (value !== status) setRouteStatus(routeId, value);
    // A finished route stays open to add its date.
    if (value !== 'completed') onClose();
  };

  return (
    <Sheet title="Estado de la ruta" subtitle={routeName} onClose={onClose}>
      <div role="group" aria-label="Estado">
        {STATUS_OPTIONS.map((option) => (
          <div key={option.value} style={ui.listItem}>
            <button aria-pressed={status === option.value} onClick={() => choose(option.value)} style={ui.row}>
              <span style={{ flex: 1 }}>
                <span style={{ ...ui.h3, display: 'block' }}>{option.label}</span>
                <span style={ui.meta}>{option.hint}</span>
              </span>
              {status === option.value && <Icon name="check" />}
            </button>
            {option.value === 'completed' && status === 'completed' && <CompletedDate routeId={routeId} />}
          </div>
        ))}
      </div>
      {status && (
        <div style={ui.listItem}>
          <button onClick={() => choose(null)} style={{ ...ui.row, minHeight: 56, fontSize: 16, fontWeight: 600, color: Colors.danger }}>
            Quitar de Mis rutas
          </button>
        </div>
      )}
    </Sheet>
  );
}
