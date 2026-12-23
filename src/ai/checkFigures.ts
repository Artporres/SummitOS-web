const NUMBER = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`;
const FIGURE = new RegExp(String.raw`(${NUMBER})(?:\s*(?:-|a|y|o)\s*(${NUMBER}))?\s*(?:km|metros|m|horas|hora|h|días|día|%)(?![\p{L}\d])`, 'giu');

/** "4.630" and "4630" are the same figure; so are "23,5" and "23.5" */
function toNumber(text: string): number {
  return /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)
    ? Number(text.replaceAll('.', '').replace(',', '.'))
    : Number(text.replace(',', '.'));
}

const APPROXIMATE = /(?:por encima de|más de|cerca de|casi|unos|unas)\s+(?:los\s+)?$/i;

/** Measurements in the text that appear nowhere in the source data. "Más de 5.000 m" is fine when the data says 5.036. */
export function findUnknownFigures(text: string, source: string): string[] {
  const known = new Set((source.match(new RegExp(NUMBER, 'g')) ?? []).map(toNumber));
  const isRounded = (value: number) => [...known].some((k) => k >= 100 && Math.abs(k - value) <= k * 0.02);
  const unknown = [...text.matchAll(FIGURE)]
    .filter((m) => !(APPROXIMATE.test(text.slice(0, m.index)) && m[2] === undefined && isRounded(toNumber(m[1]))))
    .filter(([, first, second]) => !known.has(toNumber(first)) || (second !== undefined && !known.has(toNumber(second))))
    .map(([figure]) => figure);
  return [...new Set(unknown)];
}
