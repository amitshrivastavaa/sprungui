import type { ReactNode } from 'react';
import { Avatar } from '../../atoms/Avatar';
import { cx } from '../../internal/cx';
import { VisuallyHidden } from '../../internal/VisuallyHidden';
import './Entity.css';

export interface EntityProps {
  name: string;
  kind?: 'agent' | 'human';
  /** A picture for the avatar. */
  src?: string;
  /** A mark on the avatar for someone who is here now, or was a moment ago. Say it in `presenceLabel` in your language. */
  presence?: 'online' | 'away';
  /** What a screen reader says for it. Default "online" or "away". */
  presenceLabel?: string;
  /** One line under the name. */
  description?: ReactNode;
  /** Buttons or a DotsMenu at the end of the row. */
  actions?: ReactNode;
  className?: string;
}

/** An agent or a person as a row: avatar, name, a line of detail, and actions. */
export function Entity({ name, kind = 'agent', src, presence, presenceLabel = presence, description, actions, className }: EntityProps) {
  return (
    <div className={cx('cr-entity cr-surface', className)}>
      <span className="cr-entity__face" data-presence={presence}>
        <Avatar name={name} {...(src ? { src } : {})} kind={kind} decorative />
      </span>
      <div className="cr-entity__text">
        <strong className="cr-entity__name">{name}</strong>
        {presence && <VisuallyHidden>{presenceLabel}</VisuallyHidden>}
        {description && <span className="cr-entity__description">{description}</span>}
      </div>
      {actions && <div className="cr-entity__actions">{actions}</div>}
    </div>
  );
}
