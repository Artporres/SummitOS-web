import { Colors } from '../theme/colors';
import type { RouteNotice } from '../types';

export function RouteNoticeCard({ notice }: { notice: RouteNotice }) {
  const danger = notice.level === 'danger';
  const color = danger ? Colors.danger : Colors.warning;
  return (
    <div role={danger ? 'alert' : 'note'} style={{
      display: 'flex', gap: 12, padding: 16, borderRadius: 16,
      background: Colors.surface, border: `1px solid ${color}`,
    }}>
      <span className="material-symbols-outlined" aria-hidden style={{ fontSize: 20, color }}>{danger ? 'warning' : 'info'}</span>
      <div style={{ flex: 1, fontSize: 14, lineHeight: 1.5, color: Colors.text_primary }}>
        <strong style={{ display: 'block', color }}>{danger ? 'Aviso importante' : 'Ten en cuenta'}</strong>
        {notice.text}
        {notice.url && (
          <a href={notice.url} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 6, color: Colors.text_secondary }}>
            Ver fuente oficial (consultada el {new Date(notice.checkedAt).toLocaleDateString('es-ES')})
          </a>
        )}
      </div>
    </div>
  );
}
