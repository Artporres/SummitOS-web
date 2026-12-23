import { useEffect, useId, useRef } from 'react';
import { ui } from '../theme/ui';
import { Colors } from '../theme/colors';
import { Icon } from './Icon';

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Takes the whole screen and lets the content manage its own scroll */
  full?: boolean;
  /** Stays visible below the scrolling content */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Sheet({ title, subtitle, onClose, full = false, footer, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className={full ? 'sheet sheet--full' : 'sheet'} aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 8px 12px 20px', flexShrink: 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 id={titleId} style={ui.h2}>{title}</h2>
          {subtitle && <p style={ui.meta}>{subtitle}</p>}
        </div>
        <button onClick={onClose} aria-label="Cerrar" style={{
          width: 44, height: 44, border: 'none', background: 'none', color: Colors.text_primary, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name="close" size={24} />
        </button>
      </header>
      {full ? children : (
        <div style={{ overflowY: 'auto', padding: '0 20px', paddingBottom: footer ? 20 : 'max(24px, env(safe-area-inset-bottom, 24px))' }}>{children}</div>
      )}
      {footer && <div style={{ ...ui.footer, position: 'static', flexShrink: 0 }}>{footer}</div>}
    </dialog>
  );
}
