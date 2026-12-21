export { Colors, Difficulty } from './colors';

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const;

export const Radius = {
  xs:    4,
  sm:    2,
  md:    8,
  lg:    12,
  xl:    12,
  sheet: 24,
} as const;

export const Gradients = {
  hero:      ['#061b0e', '#041208', '#061b0e'] as const,
  enRuta:    ['#041208', '#0a2618', '#041208'] as const,
  cta:       ['#061b0e', '#1a3d28'] as const,
  ctaBurnt:  ['#2e0d00', '#e1753d'] as const,
} as const;
