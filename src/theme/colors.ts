// ── SummitOS Design System: Apex Modern v2.4 ────────────────────────────────
// The Digital Cartographer — palette from high-altitude landscape

export const Colors = {
  // ── Core brand ────────────────────────────────────────────────────────────
  primary:                '#061B0E',   // Forest Obsidian — nav bars, dark base
  primary_container:      '#1B3022',   // Forest Deep — primary container, cards
  on_primary:             '#FFFFFF',

  secondary:              '#556066',   // Slate Gray
  secondary_container:    '#D6E1E8',
  on_secondary:           '#FFFFFF',

  tertiary:               '#2e0d00',   // Burnt Orange deep
  tertiary_container:     '#E1753D',   // Burnt Orange — CTA, active state
  on_tertiary_container:  '#FFFFFF',

  // ── Surfaces ──────────────────────────────────────────────────────────────
  canvas:                     '#F8F9F7',   // App background
  surface:                    '#FFFFFF',   // Cards, data plates
  surface_subtle:             '#EFEFEA',   // Chips, banners
  surface_container:          '#EDEEED',
  surface_container_high:     '#E7E8E7',
  surface_variant:            '#E1E3E2',
  border:                     '#E2E4DF',

  // ── Text ──────────────────────────────────────────────────────────────────
  text_primary:           '#111813',
  text_secondary:         '#525E56',
  on_background:          '#111813',
  on_surface:             '#111813',
  on_surface_variant:     '#434843',

  // ── Outlines ──────────────────────────────────────────────────────────────
  outline:                '#737973',
  outline_variant:        '#C3C8C1',

  // ── Semantic ──────────────────────────────────────────────────────────────
  danger:                 '#DC2626',
  success:                '#2E6F40',
  warning:                '#D97706',
  favorite:               '#2563EB',

  // ── Legacy aliases ────────────────────────────────────────────────────────
  bg:            '#F8F9F7',
  text:          '#111813',
  textMuted:     '#525E56',
  textDim:       '#525E56',
  textOnPrimary: '#FFFFFF',
  accent:        '#E1753D',
} as const;

const DIFF_LABELS = ['', 'Facil', 'Moderada', 'Exigente', 'Dificil', 'Extrema'];
const DIFF_COLORS = ['', '#2E6F40', '#D97706', '#E1753D', '#DC2626', '#7F1D1D'];

export const Difficulty = {
  label: (n: number): string => DIFF_LABELS[n] ?? 'Desconocida',
  color: (n: number): string => DIFF_COLORS[n] ?? Colors.on_surface_variant,
};
