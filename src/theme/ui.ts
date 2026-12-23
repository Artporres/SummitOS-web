import type { CSSProperties } from 'react';
import { Colors } from './colors';

/** Styles shared by every screen. One orange button per screen at most. */

const button: CSSProperties = {
  minHeight: 52, padding: '0 20px', borderRadius: 12, cursor: 'pointer', textDecoration: 'none',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 16, fontWeight: 700,
};

export const ui = {
  /** Fills the area above the tab bar and scrolls */
  screen: { height: '100%', overflowY: 'auto', background: Colors.canvas, display: 'flex', flexDirection: 'column' },
  content: { width: '100%', maxWidth: 640, margin: '0 auto', padding: '28px 20px 32px', display: 'flex', flexDirection: 'column', gap: 34 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 28, lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.02em' },
  h2: { fontFamily: 'var(--font-display)', fontSize: 20, lineHeight: 1.25, fontWeight: 700, letterSpacing: '-0.01em' },
  h3: { fontSize: 16, lineHeight: 1.4, fontWeight: 700 },
  body: { fontSize: 15, lineHeight: 1.55 },
  meta: { fontSize: 14, lineHeight: 1.45, color: Colors.text_secondary },
  figure: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' },
  list: { listStyle: 'none', marginTop: 12 },
  listItem: { borderTop: `1px solid ${Colors.border}` },
  row: {
    width: '100%', minHeight: 64, padding: '12px 0', display: 'flex', alignItems: 'center', gap: 12,
    border: 'none', background: 'none', color: Colors.text_primary, textAlign: 'left', textDecoration: 'none', cursor: 'pointer',
  },
  primary: { ...button, border: 'none', width: '100%', background: Colors.tertiary_container, color: Colors.on_cta },
  secondary: { ...button, border: `1px solid ${Colors.outline_variant}`, background: Colors.surface, color: Colors.text_primary },
  textButton: {
    minHeight: 44, border: 'none', background: 'none', display: 'inline-flex', alignItems: 'center', gap: 4,
    fontSize: 15, fontWeight: 600, color: Colors.text_primary, textDecoration: 'none', cursor: 'pointer',
  },
  /** Last child of a scrolling screen: stays visible at the bottom */
  footer: {
    position: 'sticky', bottom: 0, zIndex: 1, marginTop: 'auto', padding: '12px 16px',
    paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))', background: Colors.surface, borderTop: `1px solid ${Colors.border}`,
  },
  input: {
    width: '100%', minWidth: 0, minHeight: 52, padding: '0 14px', borderRadius: 12, border: `1px solid ${Colors.outline}`,
    background: Colors.surface, color: Colors.text_primary, fontSize: 16,
  },
} satisfies Record<string, CSSProperties>;
