// Names in a chart that has little room: how wide they are, and what to do when that is too much.
import type { SVGProps } from 'react';

const wideOf = (c: string) => (/[\s.,:;'’|!iIjl]/.test(c) ? 0.3 : /[ftr()\-[\]/]/.test(c) ? 0.4 : /[mwMW@%—]/.test(c) ? 0.9 : /[A-Z]/.test(c) ? 0.7 : c > '\u2e80' ? 1.05 : 0.6);

/** About how wide a text is. Worked out and not measured, so that the server and the browser agree. */
export const textWidth = (text: string, size = 12) => [...text].reduce((w, c) => w + wideOf(c), 0) * size;

/** The widest single word, which is what a name needs once it may take several lines. */
export const wordWidth = (names: readonly string[], size = 12) => Math.max(0, ...names.flatMap((name) => name.split(/\s+/).map((word) => textWidth(word, size))));

/** A text in as many lines as it needs, up to `most`. What still doesn't fit ends in an ellipsis. */
export function fold(text: string, room: number, size = 12, most = 1): string[] {
  const cut = (line: string) => {
    if (textWidth(line, size) <= room) return line;
    let end = line.length - 1;
    while (end > 1 && textWidth(`${line.slice(0, end)}…`, size) > room) end--;
    return `${line.slice(0, end).trimEnd()}…`;
  };
  if (textWidth(text, size) <= room) return [text];
  const lines: string[] = [];
  const left = text.split(/\s+/);
  while (left.length && lines.length < most) {
    let line = left.shift()!;
    if (lines.length === most - 1) line = [line, ...left.splice(0)].join(' ');
    else while (left.length && textWidth(`${line} ${left[0]}`, size) <= room) line += ` ${left.shift()}`;
    lines.push(cut(line));
  }
  return lines;
}

/** How many names along an axis to go forward for the next one that has room, when they stand `gap` apart. */
export const everyNth = (names: readonly string[], gap: number, size = 12) => {
  // One at an edge is drawn inwards, so it takes half as much again.
  const need = Math.max(0, ...names.map((name) => textWidth(name, size))) * 1.5 + 8;
  return Math.max(1, Math.ceil(need / Math.max(gap, 0.1)));
};

export interface ChartTextProps extends Omit<SVGProps<SVGTextElement>, 'x' | 'y' | 'children' | 'fontSize' | 'ref'> {
  x: number;
  y: number;
  children: string;
  /** How wide it may get. */
  room: number;
  most?: number;
  /** Where further lines go from `y`. */
  grow?: 'down' | 'middle' | 'up';
  /** Width of the drawing. A centred name near its edge moves in. */
  inside?: number;
}

/** A name in a drawing that stays within its room: on two lines, then smaller, then cut, with the whole name as its tooltip. */
export function ChartText({ x, y, children, room, most = 2, grow = 'middle', inside, style, ...props }: ChartTextProps) {
  const whole = (lines: string[]) => !lines.some((line) => line.endsWith('…') && !children.endsWith('…'));
  let size = 12;
  let lines = fold(children, room, size, most);
  if (!whole(lines)) lines = fold(children, room, (size = 10.5), most);
  const half = Math.max(...lines.map((line) => textWidth(line, size))) / 2;
  const at = inside === undefined ? x : Math.max(half, Math.min(inside - half, x));
  const high = size * 1.15;
  const top = y - (lines.length - 1) * high * { down: 0, middle: 0.5, up: 1 }[grow];
  return (
    <text {...props} x={at} y={top} style={size === 12 ? style : { fontSize: size, ...style }}>
      {!whole(lines) && <title>{children}</title>}
      {lines.length === 1
        ? lines[0]
        : lines.map((line, i) => (
            // The dy of the text counts for its first line only.
            <tspan key={i} x={at} dy={i ? high : undefined}>
              {line}
            </tspan>
          ))}
    </text>
  );
}
