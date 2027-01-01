'use client';

import { useRef, useState, type SyntheticEvent } from 'react';
import { cx } from '../../internal/cx';
import { ChevronIcon } from '../../internal/icons';
import { CopyButton } from '../CopyButton';
import './JsonView.css';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export interface JsonViewProps {
  value: Json;
  /** Objects and arrays deeper than this start folded. Default 2. */
  expandDepth?: number;
  /** Show a copy button for the whole value. Default true. */
  copyable?: boolean;
  /** Names the region, such as "Tool result". */
  label?: string;
  className?: string;
}

/** `wind.knots`, `next[1]`: how code would reach it. */
const inside = (path: string, key: string, isArray: boolean) => (isArray ? `${path}[${key}]` : /^[A-Za-z_$][\w$]*$/.test(key) ? (path ? `${path}.${key}` : key) : `${path}[${JSON.stringify(key)}]`);

/**
 * JSON as a tree you can fold. The line you point at tells the path that leads to it, and a value that changes while you
 * watch lights up.
 */
export function JsonView({ value, expandDepth = 2, copyable = true, label = 'JSON', className }: JsonViewProps) {
  const where = useRef<HTMLSpanElement>(null);
  const point = (e: SyntheticEvent<HTMLElement>) => {
    const line = (e.target as Element).closest<HTMLElement>('[data-path]');
    if (where.current) where.current.textContent = line?.dataset.path ?? '';
  };
  const leave = () => {
    if (where.current) where.current.textContent = '';
  };
  return (
    <div className={cx('cr-json', className)}>
      <div className="cr-json__head">
        <span className="cr-json__label" aria-hidden="true">
          {label}
        </span>
        <span ref={where} className="cr-json__where" aria-hidden="true" />
        {copyable && <CopyButton value={() => JSON.stringify(value, null, 2)} label={`Copy ${label}`} />}
      </div>
      <div role="group" aria-label={label} className="cr-json__tree" onPointerOver={point} onPointerLeave={leave} onFocus={point} onBlur={leave}>
        <Node value={value} path="" depth={0} expandDepth={expandDepth} last />
      </div>
    </div>
  );
}

function Node({ name, path, value, depth, expandDepth, last }: { name?: string; path: string; value: Json; depth: number; expandDepth: number; last: boolean }) {
  const branch = value !== null && typeof value === 'object';
  const [open, setOpen] = useState(depth < expandDepth);
  const [used, setUsed] = useState(false);
  const comma = last ? '' : ',';
  const key = name !== undefined && (
    <>
      <span className="cr-json__key">&quot;{name}&quot;</span>
      <span className="cr-json__punct">: </span>
    </>
  );

  if (!branch) {
    return (
      <div className="cr-json__line" data-path={path}>
        {key}
        <Leaf value={value as Exclude<Json, object> | null} />
        <span className="cr-json__punct">{comma}</span>
      </div>
    );
  }

  const isArray = Array.isArray(value);
  const entries: [string, Json][] = isArray ? value.map((v, i) => [String(i), v]) : Object.entries(value);
  const [l, r] = isArray ? ['[', ']'] : ['{', '}'];
  const count = `${entries.length} ${isArray ? (entries.length === 1 ? 'item' : 'items') : entries.length === 1 ? 'key' : 'keys'}`;

  return (
    <div className="cr-json__branch">
      <div className="cr-json__line" data-path={path}>
        <button type="button" className="cr-json__toggle" aria-expanded={open} aria-label={`${name ?? 'root'}, ${count}`} onClick={() => {
            setOpen(!open);
            setUsed(true);
          }}>
          <ChevronIcon />
        </button>
        {key}
        <span className="cr-json__punct">{l}</span>
        {!open && (
          <>
            <span className="cr-json__count">{count}</span>
            <span className="cr-json__punct">
              {r}
              {comma}
            </span>
          </>
        )}
      </div>
      {open && (
        <>
          <div className="cr-json__children" data-unfold={used || undefined}>
            {entries.map(([k, v], i) => (
              <Node key={k} name={isArray ? undefined : k} path={inside(path, k, isArray)} value={v} depth={depth + 1} expandDepth={expandDepth} last={i === entries.length - 1} />
            ))}
          </div>
          <div className="cr-json__line cr-json__close">
            <span className="cr-json__punct">
              {r}
              {comma}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

function Leaf({ value }: { value: Exclude<Json, object> | null }) {
  // Counts the changes, so that each one lights up anew.
  const [seen, setSeen] = useState({ value, times: 0 });
  if (seen.value !== value) setSeen({ value, times: seen.times + 1 });
  return (
    <span key={seen.times} className="cr-json__value" data-kind={value === null ? 'null' : typeof value} data-changed={seen.times ? '' : undefined}>
      {JSON.stringify(value)}
    </span>
  );
}
