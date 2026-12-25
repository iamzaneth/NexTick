export function parseFiniteNumber(value: unknown): number {
  if (typeof value !== 'number' && typeof value !== 'string') {
    return Number.NaN;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}
