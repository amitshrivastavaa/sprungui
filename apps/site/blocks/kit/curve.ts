export type Point = readonly [x: number, y: number];

/** The slope at every point, chosen so that the line never rises above or falls below its points. */
function slopes(points: readonly Point[]) {
  const between = points.slice(1).map(([x, y], i) => (y - points[i]![1]) / (x - points[i]![0] || 1));
  return points.map((_, i) => {
    const a = between[i - 1];
    const b = between[i];
    if (a === undefined || b === undefined) return a ?? b ?? 0;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
}

/** A smooth line through the points, as an SVG path. */
export function curve(points: readonly Point[]) {
  const at = slopes(points);
  let d = points.length ? `M${points[0]!.map((v) => v.toFixed(2)).join(' ')}` : '';
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const third = (x1 - x0) / 3;
    d += ` C${[x0 + third, y0 + at[i - 1]! * third, x1 - third, y1 - at[i]! * third, x1, y1].map((v) => v.toFixed(2)).join(' ')}`;
  }
  return d;
}

/** The height of that same line at `x`, for something that rides on it. */
export function curveAt(points: readonly Point[], x: number) {
  const after = points.findIndex((p) => p[0] >= x);
  const i = after === -1 ? points.length - 1 : Math.max(1, after);
  const from = points[i - 1];
  const to = points[i];
  if (!from || !to) return points[0]?.[1] ?? 0;
  const at = slopes(points);
  const width = to[0] - from[0] || 1;
  const t = Math.max(0, Math.min(1, (x - from[0]) / width));
  const [a, b, c, d] = [from[1], from[1] + (at[i - 1]! * width) / 3, to[1] - (at[i]! * width) / 3, to[1]];
  return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t ** 2 * (1 - t) + d * t ** 3;
}
