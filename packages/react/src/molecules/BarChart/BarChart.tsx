'use client';

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { ChartLegend, ChartTable, formatter, niceScale, seriesColor, type ChartTone, type ValueFormat } from '../../internal/chart';
import { fold, textWidth } from '../../internal/chart.text';
import { cx } from '../../internal/cx';
import { LiveRegion } from '../../internal/LiveRegion';
import { useWidth } from '../../internal/useWidth';
import './BarChart.css';

export interface BarSeries {
  name: string;
  /** One value per label. */
  values: number[];
  /** `danger` is red, for a failure. */
  tone?: ChartTone;
}

export interface BarChartProps extends ValueFormat {
  /** The categories along the bottom. */
  labels: string[];
  /** One series draws plain bars. More than one stacks them, first at the bottom. */
  series: BarSeries[];
  /** What the chart shows, for screen readers and as the table's caption: "Runs per day". */
  label: string;
  /** What the labels are, as the heading of the table's first column. Default "Category". */
  axisLabel?: string;
  /** Index of one bar to pick out with its value shown. The others fade. Single series only. */
  highlight?: number;
  /** Height in pixels. Default 200. */
  height?: number;
  /** Names the series. Default true when there is more than one. */
  legend?: boolean;
  className?: string;
}

/**
 * Amounts across categories. Pointing at a bar, or focusing the plot and pressing the arrow keys, shows its value. The
 * whole chart is also a table for screen readers.
 */
export function BarChart({ labels, series, label, axisLabel = 'Category', highlight, height = 200, legend = series.length > 1, className, ...format }: BarChartProps) {
  const fmt = formatter(format);
  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + Math.max(s.values[i] ?? 0, 0), 0));
  const scale = niceScale(Math.max(...totals, 0), 3);
  const stacked = series.length > 1;
  // Ink steps down through the series that are not failures.
  const colors = series.map((s, i) => seriesColor(series.slice(0, i).filter((b) => b.tone !== 'danger').length, s.tone));

  // The bar in question: under the pointer, or the highlighted one.
  const [over, setOver] = useState<number | null>(null);
  const at = over ?? highlight;
  const [spoken, setSpoken] = useState('');
  // The value fades out where it last was.
  const [last, setLast] = useState(0);
  const tagged = Math.min(at ?? last, Math.max(labels.length - 1, 0));

  // Names that don't fit side by side go on two lines, and where that isn't enough they slant.
  const [plot, width] = useWidth<HTMLDivElement>();
  const room = width / labels.length - 6;
  const lines = labels.map((name) => fold(name, room, 11, 2));
  const fits = !width || lines.every((all, i) => all.join(' ') === labels[i]);
  const tall = !fits ? 12 + 0.82 * Math.min(120, Math.max(...labels.map((name) => textWidth(name, 11)))) : width && lines.some((all) => all.length > 1) ? 36 : undefined;

  function point(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width) return;
    const i = Math.min(labels.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * labels.length)));
    setOver(i);
    setLast(i);
  }

  function onKeyDown(e: KeyboardEvent) {
    const count = labels.length;
    const move: Record<string, number> = { ArrowRight: (over ?? -1) + 1, ArrowLeft: (over ?? count) - 1, Home: 0, End: count - 1 };
    if (e.key === 'Escape') return setOver(null);
    if (!(e.key in move) || count === 0) return;
    e.preventDefault();
    const i = Math.min(count - 1, Math.max(0, move[e.key]!));
    setOver(i);
    setLast(i);
    setSpoken(`${labels[i]}: ${stacked ? `${series.map((s) => `${s.name} ${fmt(s.values[i] ?? 0)}`).join(', ')}, Total ` : ''}${fmt(totals[i]!)}`);
  }

  return (
    <figure className={cx('cr-chart cr-bar-chart', className)}>
      {legend && <ChartLegend items={series.map((s, i) => ({ name: s.name, color: colors[i]! }))} />}
      {/* Focusable so the bars can be read with the arrow keys; the drawing inside is decoration. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={plot}
        className="cr-chart__plot cr-bar-chart__plot"
        data-slant={!fits || undefined}
        style={{ height, marginBottom: tall }}
        role="img"
        aria-label={`${label}. Press the left and right arrow keys to read each bar.`}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setOver(null)}
      >
        {scale.ticks.map((t) => (
          <span key={t} className="cr-chart__tick" style={{ bottom: `${(t / scale.max) * 100}%` }}>
            <span className="cr-chart__tick-label">{fmt(t)}</span>
          </span>
        ))}
        <div className="cr-bar-chart__bars" onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => e.pointerType !== 'touch' && setOver(null)} onPointerCancel={() => setOver(null)}>
          {labels.map((name, i) => (
            <div key={i} className="cr-bar-chart__column" data-highlight={at === i || undefined} data-dim={(at !== undefined && at !== i) || undefined}>
              <span className="cr-bar-chart__stack" style={{ height: `${(totals[i]! / scale.max) * 100}%`, '--cr-chart-at': i / labels.length } as CSSProperties}>
                {series.map((s, n) => (
                  <span key={n} className="cr-bar-chart__bar" style={{ flexGrow: Math.max(s.values[i] ?? 0, 0), background: colors[n] }} />
                ))}
              </span>
              <span className="cr-bar-chart__label">{width && fits ? lines[i]!.join('\n') : name}</span>
            </div>
          ))}
        </div>
        {labels.length > 0 && (
          <span className="cr-chart__rail" data-off={at === undefined || undefined} style={{ transform: `translate(${((tagged + 0.5) / labels.length) * 100}cqw, max(${(-totals[tagged]! / scale.max) * 100}cqh, 38px - 100cqh))` }}>
            <span className="cr-chart__tag cr-ink">{fmt(totals[tagged]!)}</span>
          </span>
        )}
      </div>
      <LiveRegion message={spoken} />
      <ChartTable
        caption={label}
        columns={[axisLabel, ...series.map((s) => s.name), ...(stacked ? ['Total'] : [])]}
        rows={labels.map((name, i) => [name, ...series.map((s) => fmt(s.values[i] ?? 0)), ...(stacked ? [fmt(totals[i]!)] : [])])}
      />
    </figure>
  );
}
