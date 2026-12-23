const NUMBER = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`;
const FIGURE = new RegExp(String.raw`(${NUMBER})(?:\s*(?:-|a|y|o)\s*(${NUMBER}))?\s*(?:km|metros|m|horas|hora|h|días|día|%)(?![\p{L}\d])`, 'giu');

/** "4.630" and "4630" are the same figure; so are "23,5" and "23.5" */
function toNumber(text: string): number {
  return /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)
    ? Number(text.replaceAll('.', '').replace(',', '.'))
    : Number(text.replace(',', '.'));
}

/** Measurements in the text that appear nowhere in the source data */
export function findUnknownFigures(text: string, source: string): string[] {
  const known = new Set((source.match(new RegExp(NUMBER, 'g')) ?? []).map(toNumber));
  const unknown = [...text.matchAll(FIGURE)]
    .filter(([, first, second]) => !known.has(toNumber(first)) || (second !== undefined && !known.has(toNumber(second))))
    .map(([figure]) => figure);
  return [...new Set(unknown)];
}
