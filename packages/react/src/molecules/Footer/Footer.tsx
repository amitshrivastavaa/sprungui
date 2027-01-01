'use client';

import { useEffect, useRef, type MouseEventHandler, type ReactNode } from 'react';
import { Anchor } from '../../internal/Anchor';
import { cx } from '../../internal/cx';
import './Footer.css';

export interface FooterLink {
  label: ReactNode;
  href?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export interface FooterColumn {
  /** The column's heading, and the accessible name of its links. */
  title: string;
  links: FooterLink[];
}

export interface FooterProps {
  /** Logo and name. */
  brand?: ReactNode;
  /** A line about the product, under the brand. */
  description?: ReactNode;
  /** Groups of links. Leave out for a one-line footer. */
  columns?: FooterColumn[];
  /** Copyright and licence. */
  legal?: ReactNode;
  /** Links at the end of the bottom line. */
  links?: FooterLink[];
  /** Accessible name of the bottom links. Default "Footer". */
  linksLabel?: string;
  /** The name once more, as wide as the page and half sunk in its end. Its letters rise to the pointer. Best up to 14 letters. */
  wordmark?: string;
  /** Anything else for the bottom line, such as a status. */
  children?: ReactNode;
  className?: string;
}

const link = (l: FooterLink, i: number) => (
  <li key={i}>
    <Anchor className="cr-footer__link" href={l.href} onClick={l.onClick}>
      {l.label}
    </Anchor>
  </li>
);

function Wordmark({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current;
    const inner = word.current;
    if (!el || !inner) return;
    // As large as the page is wide. Its own height changes with it, so only a new width counts.
    let width = 0;
    const fit = () => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      const size = parseFloat(getComputedStyle(inner).fontSize);
      if (inner.offsetWidth) el.style.setProperty('--cr-footer-word', `${((size * width) / (inner.offsetWidth - size * 0.09)).toFixed(2)}px`);
    };
    fit();
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : undefined;
    watch?.observe(el);
    void document.fonts?.ready.then(() => {
      width = 0;
      fit();
    });
    return () => watch?.disconnect();
  }, [text]);
  return (
    <div
      ref={box}
      className="cr-footer__word"
      aria-hidden="true"
      onPointerMove={(e) => {
        const reach = e.currentTarget.getBoundingClientRect().height;
        for (const letter of word.current?.children ?? []) {
          const at = letter.getBoundingClientRect();
          const far = Math.abs(e.clientX - (at.left + at.right) / 2) / (reach * 1.1);
          (letter as HTMLElement).style.setProperty('--cr-near', Math.max(0, 1 - far * far).toFixed(3));
        }
      }}
      onPointerLeave={() => {
        for (const letter of word.current?.children ?? []) (letter as HTMLElement).style.removeProperty('--cr-near');
      }}
    >
      <span ref={word}>
        {[...text].map((letter, i) => (
          <span key={i}>{letter === ' ' ? '\u00a0' : letter}</span>
        ))}
      </span>
    </div>
  );
}

/** The end of a page: brand, groups of links, and a line for copyright. With only `legal` and `links` it is one line. */
export function Footer({ brand, description, columns, legal, links, linksLabel = 'Footer', wordmark, children, className }: FooterProps) {
  const top = brand || description || columns?.length;
  return (
    <footer className={cx('cr-footer', className)}>
      {top && (
        <div className="cr-footer__top">
          {(brand || description) && (
            <div className="cr-footer__about">
              {brand && <div className="cr-footer__brand">{brand}</div>}
              {description && <p className="cr-footer__description">{description}</p>}
            </div>
          )}
          {columns?.map((column, c) => (
            <nav key={c} aria-label={column.title} className="cr-footer__column">
              <p className="cr-footer__title">{column.title}</p>
              <ul className="cr-footer__list">{column.links.map(link)}</ul>
            </nav>
          ))}
        </div>
      )}
      {(legal || links?.length || children) && (
        <div className="cr-footer__bottom" data-ruled={top ? '' : undefined}>
          {legal && <p className="cr-footer__legal">{legal}</p>}
          <div className="cr-footer__end">
            {children}
            {links && links.length > 0 && (
              <nav aria-label={linksLabel}>
                <ul className="cr-footer__inline">{links.map(link)}</ul>
              </nav>
            )}
          </div>
        </div>
      )}
      {wordmark && <Wordmark text={wordmark} />}
    </footer>
  );
}
