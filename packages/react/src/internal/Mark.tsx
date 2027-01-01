import { cx } from './cx';
import './mark.css';

export type MarkStatus = 'pending' | 'running' | 'waiting' | 'done' | 'failed';

/** The disc at the start of anything an agent does: bars that move while it works, then a tick or a cross that draws itself. */
export function Mark({ status, className }: { status: MarkStatus; className?: string }) {
  return (
    <span key={status} className={cx('cr-mark', className)} data-status={status} aria-hidden="true">
      {status === 'running' && (
        <>
          <i />
          <i />
          <i />
        </>
      )}
      {(status === 'done' || status === 'failed') && (
        <svg viewBox="0 0 20 20">
          <path pathLength="1" d={status === 'done' ? 'M4.5 10.5l3.8 3.8 7.2-8.2' : 'M5.5 5.5l9 9M14.5 5.5l-9 9'} />
        </svg>
      )}
    </span>
  );
}
