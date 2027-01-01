import type { HTMLAttributes, ReactNode } from 'react';
import './kit.css';

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  /** One line under the title: the answer the block gives, not a label for it. */
  summary?: ReactNode;
  actions?: ReactNode;
  headingLevel?: 2 | 3 | 4;
}

/** The frame every block shares: one surface, a title, one line that says what matters, and the content. */
export function Panel({ title, summary, actions, headingLevel = 2, children, className, ...rest }: PanelProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section {...rest} className={['crb', className].filter(Boolean).join(' ')}>
      <header className="crb__head">
        <div className="crb__titles">
          <Heading className="crb__title">{title}</Heading>
          {summary && <p className="crb__summary">{summary}</p>}
        </div>
        {actions && <div className="crb__actions">{actions}</div>}
      </header>
      {children}
    </section>
  );
}
