import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { cx } from '../../internal/cx';
import { space, type Space } from '../../internal/space';
import './Grid.css';

export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** Columns by the grid's own width: from 0, 480, 720 and 960 pixels. A width you leave out takes the one below it. */
export interface GridSteps {
  base?: GridColumns;
  sm?: GridColumns;
  md?: GridColumns;
  lg?: GridColumns;
}

export interface GridProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * How many equal columns. A number is the most there will be: a narrow grid shows one, a middling one two. For your
   * own steps, pass `{ base: 1, sm: 2, lg: 4 }`. They go by the width of the grid, not of the window. Default 3.
   */
  columns?: GridColumns | GridSteps;
  /** The space between cells, as a step of the spacing scale: 4 is `--cr-space-4`. Default 4. */
  gap?: Space;
  /** `start` lets each cell keep its own height. Default `stretch`, which makes a row even. */
  align?: 'start' | 'center' | 'end' | 'stretch';
}

/** Equal columns that fold by the room the grid has, not by the size of the window. */
export const Grid = forwardRef<HTMLDivElement, GridProps>(function Grid({ columns = 3, gap = 4, align, className, style, children, ...props }, ref) {
  const { base = 1, sm = base, md = sm, lg = md } = typeof columns === 'number' ? { sm: Math.min(columns, 2), md: columns } : columns;
  return (
    <div ref={ref} className={cx('cr-grid', className)} style={{ '--cr-grid-base': base, '--cr-grid-sm': sm, '--cr-grid-md': md, '--cr-grid-lg': lg, ...style } as CSSProperties} {...props}>
      <div className="cr-grid__cells" data-align={align} style={{ gap: space(gap) }}>
        {children}
      </div>
    </div>
  );
});

export interface GridItemProps extends HTMLAttributes<HTMLDivElement> {
  /** How many columns it takes. Where the grid has fewer, it takes them all. `full` is always the whole row. */
  span?: GridColumns | 'full';
}

/** A cell of a Grid that is wider than one column. Other cells need no wrapper. */
export const GridItem = forwardRef<HTMLDivElement, GridItemProps>(function GridItem({ span = 1, className, style, ...props }, ref) {
  return <div ref={ref} className={cx('cr-grid__item', className)} data-full={span === 'full' || undefined} style={{ ...(span !== 'full' && { '--cr-grid-span': span }), ...style } as CSSProperties} {...props} />;
});
