'use client';

import type { MouseEventHandler, ReactNode, SyntheticEvent } from 'react';
import { Anchor } from '../../internal/Anchor';
import { cx } from '../../internal/cx';
import './Sources.css';

export interface CitationProps {
  /** The number shown, matching the source's place in the list. */
  index: number;
  /** With an `href` it is a link; without, a button. */
  href?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  /** Accessible name. Default "Source {index}". Add the title when you have it: "Source 1, Build 482 log". */
  label?: string;
  className?: string;
}

/**
 * Lights up the other half of a pair: the source with this number, or the numbers that lead to a source. It looks in
 * the closest block that holds both, so two answers on one page keep to themselves.
 */
const light = (index: number, there: '.cr-sources' | '.cr-citation') => {
  const lit = (on: boolean) => (e: SyntheticEvent<HTMLElement>) => {
    let near: Element | null = e.currentTarget.parentElement;
    while (near && !near.querySelector(there)) near = near.parentElement;
    const found =
      there === '.cr-sources'
        ? [near?.querySelector(there)?.children[index - 1]?.querySelector<HTMLElement>('.cr-sources__item')]
        : Array.from(near?.querySelectorAll<HTMLElement>(there) ?? []).filter((c) => c.dataset.index === String(index));
    for (const el of found) el?.toggleAttribute('data-lit', on);
  };
  return { onPointerEnter: lit(true), onPointerLeave: lit(false), onFocus: lit(true), onBlur: lit(false) };
};

/** A numbered marker in the text that leads to a source. */
export function Citation({ index, href, onClick, label = `Source ${index}`, className }: CitationProps) {
  const props = { className: cx('cr-citation', className), 'aria-label': label, 'data-index': index, onClick, ...light(index, '.cr-sources') };
  return href ? (
    <Anchor href={href} {...props}>
      {index}
    </Anchor>
  ) : (
    <button type="button" {...props}>
      {index}
    </button>
  );
}

export interface Source {
  title: ReactNode;
  /** Where it came from: a path, a site, a date. */
  detail?: ReactNode;
  href?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export interface SourcesProps {
  /** In the order they are cited. Each is numbered from 1. */
  items: Source[];
  /** Accessible name of the list. Default "Sources". */
  label?: string;
  className?: string;
}

/** What an answer is based on: a numbered list with a title and where each one came from. */
export function Sources({ items, label = 'Sources', className }: SourcesProps) {
  return (
    <ol className={cx('cr-sources', className)} aria-label={label}>
      {items.map((source, i) => (
        <li key={i}>
          <Anchor className="cr-sources__item cr-surface cr-floods" href={source.href} onClick={source.onClick} {...light(i + 1, '.cr-citation')}>
            <span className="cr-sources__number" aria-hidden="true">
              {i + 1}
            </span>
            <span className="cr-sources__text">
              <span className="cr-sources__title">{source.title}</span>
              {source.detail && <span className="cr-sources__detail">{source.detail}</span>}
            </span>
          </Anchor>
        </li>
      ))}
    </ol>
  );
}
