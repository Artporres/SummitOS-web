import { useNavigate } from 'react-router-dom';
import { useUserProfileStore } from '../store/userProfileStore';
import { Colors } from '../theme/colors';

/** Next step for this route in My Routes, shown at the end of its preparation */
export function PrepStatusCard({ routeId }: { routeId: string }) {
  const navigate = useNavigate();
  const status = useUserProfileStore((s) => s.myRoutes[routeId]?.status);
  const setRouteStatus = useUserProfileStore((s) => s.setRouteStatus);

  const complete = () => {
    setRouteStatus(routeId, 'completed');
    navigate('/my-routes?tab=completed');
  };
  const { text, action, onClick } = status === 'completed'
    ? { text: 'Ya has completado esta ruta.', action: 'Ver en Mis rutas', onClick: () => navigate('/my-routes?tab=completed') }
    : status === 'planned'
      ? { text: '¿Ya has hecho esta ruta?', action: 'Marcar como completada', onClick: complete }
      : { text: '¿Quieres prepararte para esta ruta?', action: 'Añadir a Preparando', onClick: () => setRouteStatus(routeId, 'planned') };

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 12, padding: 16, marginTop: 24,
      background: Colors.surface, border: `1px solid ${Colors.border}`, borderRadius: 16,
    }}>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: Colors.text_primary }}>{text}</p>
      <button onClick={onClick} style={{
        minHeight: 48, borderRadius: 12, border: `1px solid ${Colors.border}`, background: Colors.surface,
        color: Colors.text_primary, fontSize: 14, fontWeight: 700, cursor: 'pointer',
      }}>{action}</button>
    </div>
  );
}
