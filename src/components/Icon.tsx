export function Icon({ name, size = 22, filled = false, color }: { name: string; size?: number; filled?: boolean; color?: string }) {
  return (
    <span className="material-symbols-outlined" aria-hidden
      style={{ fontSize: size, color, flexShrink: 0, fontVariationSettings: `'FILL' ${filled ? 1 : 0}` }}>
      {name}
    </span>
  );
}
