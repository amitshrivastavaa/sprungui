'use client';

import { useState, type CSSProperties } from 'react';
import { cx } from '../../internal/cx';
import './Avatar.css';

export interface AvatarProps {
  /** Agent or person name. Used for the initials and the accessible name. */
  name: string;
  /** "agent" gets a square shape so agents and people are distinguishable without colour. */
  kind?: 'agent' | 'human';
  /** A picture. The initials show until it has loaded, and stay if it can't. */
  src?: string;
  size?: 'sm' | 'md';
  /** Hide from assistive tech when the name is already shown next to the avatar. */
  decorative?: boolean;
  className?: string;
}

function initials(name: string): string {
  const words = name.trim().split(/[\s_-]+/).filter(Boolean);
  const letters = words.length > 1 ? (words[0]?.[0] ?? '') + (words[1]?.[0] ?? '') : name.slice(0, 2);
  return letters.toUpperCase();
}

/** The same name always gets the same colour, on every screen and every visit. */
function hue(name: string): number {
  let sum = 0;
  for (const letter of name) sum = (sum * 31 + letter.codePointAt(0)!) % 9973;
  // Steps of the golden angle, so that similar names still land far apart.
  return Math.round((sum * 137.508) % 360);
}

/** A picture, or the initials, of an agent or a person. */
export function Avatar({ name, kind = 'agent', src, size = 'md', decorative = false, className }: AvatarProps) {
  const [loaded, setLoaded] = useState<string>();
  return (
    <span
      className={cx('cr-avatar', className)}
      data-kind={kind}
      data-size={size}
      style={{ '--cr-avatar-hue': hue(name) } as CSSProperties}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
    >
      {initials(name)}
      {src && (
        <img
          // A picture that was there before React is, too, has no load event left to tell of.
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setLoaded(src);
          }}
          key={src}
          className="cr-avatar__picture"
          src={src}
          alt=""
          data-loaded={loaded === src || undefined}
          onLoad={() => setLoaded(src)}
        />
      )}
    </span>
  );
}
