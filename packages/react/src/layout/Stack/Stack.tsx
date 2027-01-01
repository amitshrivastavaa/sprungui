import { forwardRef, type HTMLAttributes } from 'react';
import { cx } from '../../internal/cx';
import { space, type Space } from '../../internal/space';
import './Stack.css';

export interface StackProps extends HTMLAttributes<HTMLElement> {
  /** `column` puts things under each other, `row` beside each other. Default `column`. */
  direction?: 'column' | 'row';
  /** The space between things, as a step of the spacing scale: 4 is `--cr-space-4`. Default 4. */
  gap?: Space;
  /** Across the direction. Default `stretch` in a column and `center` in a row. */
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';
  /** Along the direction. `between` pushes the first and the last to the edges. Default `start`. */
  justify?: 'start' | 'center' | 'end' | 'between';
  /** Lets a row go on to the next line when it runs out of room. Default true. */
  wrap?: boolean;
  /** The element it draws. Default `div`. Use `ul` or `ol` around list items. */
  as?: 'div' | 'section' | 'ul' | 'ol' | 'nav' | 'header' | 'footer' | 'form';
}

/** Puts things under or beside each other with even space between them. */
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack({ direction = 'column', gap = 4, align, justify, wrap = true, as: Tag = 'div', className, style, ...props }, ref) {
  return <Tag ref={ref as never} className={cx('cr-stack', className)} data-direction={direction} data-align={align} data-justify={justify} data-nowrap={!wrap || undefined} style={{ gap: space(gap), ...style }} {...props} />;
});
