/** A smooth line through the points that never rises above or falls below them (a monotone cubic). */
export function curve(points: readonly (readonly [number, number])[]) {
  const n = points.length;
  const slope = points.slice(1).map(([x, y], i) => (y - points[i]![1]) / (x - points[i]![0] || 1));
  const at = points.map((_, i) => {
    const a = slope[i - 1];
    const b = slope[i];
    if (a === undefined || b === undefined) return a ?? b ?? 0;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = n ? `M${points[0]!.map((v) => v.toFixed(2)).join(' ')}` : '';
  for (let i = 1; i < n; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const third = (x1 - x0) / 3;
    d += ` C${[x0 + third, y0 + at[i - 1]! * third, x1 - third, y1 - at[i]! * third, x1, y1].map((v) => v.toFixed(2)).join(' ')}`;
  }
  return d;
}
