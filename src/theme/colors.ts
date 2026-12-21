// ── SummitOS Design System: The Alpine Technical Manual ──────────────────────
// Palette derived from high-altitude landscape. No synthetic vibrance.

export const Colors = {
  // ── Core brand ────────────────────────────────────────────────────────────
  primary:                '#061b0e',   // Deep Forest Green — foundational
  primaryDark:            '#041208',   // Deeper shade for pressed states
  primary_container:      '#1a3d28',   // Lighter green for gradient endpoints
  on_primary:             '#FFFFFF',   // Text on primary surfaces

  secondary:              '#556066',   // Slate Gray — technical/metallic feel
  secondary_container:    '#d8dde0',   // Light slate for secondary surfaces
  on_secondary:           '#FFFFFF',   // Text on secondary surfaces

  tertiary:               '#2e0d00',   // Burnt Orange deep — CTA base
  tertiary_container:     '#e1753d',   // Burnt Orange bright — CTA accent
  on_tertiary_container:  '#FFFFFF',   // Text on tertiary CTA buttons

  // ── Surfaces (tonal layering, lightest to darkest) ────────────────────────
  surface:                    '#F5F6F4',   // App background
  surface_container_lowest:   '#FFFFFF',   // Cards / Data Plates (pure white)
  surface_container_low:      '#F0F1EF',   // Subtle lift from surface
  surface_container:          '#EAEBE9',   // Mid-level containers
  surface_container_high:     '#E4E5E3',   // Bottom sheets
  surface_variant:            '#DFE3DE',   // Technical data chips

  // ── Text ──────────────────────────────────────────────────────────────────
  on_background:          '#191c1c',   // Primary text (never pure black)
  on_surface:             '#191c1c',   // Alias — same intent
  on_surface_variant:     '#434843',   // Muted labels (label-sm color)
  textDim:                '#9CA0A5',   // Placeholder / tertiary text

  // ── Outlines ──────────────────────────────────────────────────────────────
  outline:                '#737876',   // Medium-weight lines / link underlines
  outline_variant:        '#C3C8C3',   // Ghost borders, sheet handles (15% opacity use)

  // ── Semantic ──────────────────────────────────────────────────────────────
  danger:                 '#EF4444',
  success:                '#22C55E',
  warning:                '#F97316',   // Also tertiary "off-trail" alerts
  favorite:               '#2563EB',

  // ── Legacy aliases (for backward compat during migration) ─────────────────
  bg:            '#F5F6F4',
  text:          '#191c1c',
  textMuted:     '#434843',
  textOnPrimary: '#FFFFFF',
  accent:        '#e1753d',
  border:        '#C3C8C3',
} as const;

// ── Difficulty scale ────────────────────────────────────────────────────────
const DIFF_LABELS = ['', 'Facil', 'Moderada', 'Exigente', 'Dificil', 'Extrema'];
const DIFF_COLORS = ['', '#22C55E', '#EAB308', '#F97316', '#EF4444', '#DC2626'];

export const Difficulty = {
  label: (n: number): string => DIFF_LABELS[n] ?? 'Desconocida',
  color: (n: number): string => DIFF_COLORS[n] ?? Colors.on_surface_variant,
};
