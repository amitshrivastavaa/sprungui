'use client';

import * as RadixToast from '@radix-ui/react-toast';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { InfoIcon } from '../../internal/icons';
import { Mark } from '../../internal/Mark';
import { useOverlayFrame } from '../../internal/overlay';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import './Toast.css';

export interface ToastOptions {
  title: ReactNode;
  /** A second line, for what the title can't say. */
  description?: ReactNode;
  /** `success` and `danger` change the icon; the words must say what happened. */
  tone?: 'default' | 'success' | 'danger';
  /** One follow-up, such as Undo or Open run. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before it leaves. Default 5000. It stays while hovered or focused. */
  duration?: number;
}

interface Item extends ToastOptions {
  id: number;
  /** On its way out. */
  leaving?: boolean;
  /** The `OverlayFrame` it was raised in, if a Toaster stands there. */
  frame?: Element;
}

// One queue per page: toasts outlive the component that raised them.
let items: Item[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
/** Where the Toasters stand: in a frame, or in the page. */
const places = new Map<symbol, Element | undefined>();
const emit = () => listeners.forEach((l) => l());

/** Show a toast. Needs one `<Toaster />` mounted somewhere in the app. Returns a function that dismisses it. */
export function toast(options: ToastOptions) {
  const id = nextId++;
  // While developing, React 18 runs a handler inside an event of its own, on an element that isn't in the page.
  const pressed = typeof window === 'undefined' ? undefined : (window.event?.target as Node | null | undefined);
  const from = pressed?.isConnected ? pressed : typeof document === 'undefined' ? null : document.activeElement;
  const all = [...places.values()];
  // One raised in a frame stays in it, and any other comes up in the page.
  const frame = all.find((f) => f?.contains(from)) ?? (all.includes(undefined) ? undefined : all[0]);
  items = [...items, { ...options, id, frame }];
  emit();
  return () => dismiss(id);
}

function dismiss(id: number) {
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  // By then it has faded, and the others have closed the gap.
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, 400);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export interface ToasterProps {
  /** Accessible name of the region; F8 moves focus to it. */
  label?: string;
}

/**
 * Shows the toasts, rising from the bottom. Several lie on one pile with the newest on top, which fans out under the mouse
 * and the keyboard. Announced politely by screen readers.
 */
export function Toaster({ label = 'Notifications' }: ToasterProps) {
  const raised = useSyncExternalStore(subscribe, () => items, () => items);
  const frame = useOverlayFrame();
  useEffect(() => {
    const me = Symbol();
    places.set(me, frame ?? undefined);
    return () => void places.delete(me);
  }, [frame]);
  const queue = raised.filter((t) => t.frame === (frame ?? undefined));
  const stack = useRef<HTMLOListElement>(null);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const ids = queue.map((t) => t.id).join();
  useLayoutEffect(() => {
    const all = [...(stack.current?.querySelectorAll<HTMLElement>('.cr-toast') ?? [])];
    // Each is measured as it arrives, on top. Further down the pile it has the height of the first.
    setHeights((known) => Object.fromEntries(all.map((el) => [el.dataset.id, known[Number(el.dataset.id)] ?? el.offsetHeight])));
  }, [ids]);
  // From the newest back: how many lie on top of it, and how far up it stands once they are fanned out.
  const spots = new Map<number, { over: number; up: number }>();
  let up = 0;
  let over = 0;
  for (const t of [...queue].reverse()) {
    spots.set(t.id, { over, up });
    if (t.leaving) continue;
    up += (heights[t.id] ?? 56) + 10;
    over++;
  }
  const front = [...queue].reverse().find((t) => !t.leaving);
  return (
    <RadixToast.Provider label={label} swipeDirection="down">
      {queue.map(({ id, title, description, leaving, tone = 'default', action, duration = 5000 }) => {
        return (
          <RadixToast.Root
            key={id}
            open={!leaving}
            data-id={id}
            data-under={spots.get(id)!.over || undefined}
            className="cr-toast cr-glass cr-ink"
            data-tone={tone}
            duration={duration}
            style={{ '--cr-toast-time': `${duration}ms`, '--cr-toast-over': spots.get(id)!.over, '--cr-toast-up': `${spots.get(id)!.up}px`, '--cr-toast-front': `${heights[front?.id ?? id] ?? 56}px` } as CSSProperties}
            onOpenChange={(open) => !open && dismiss(id)}
          >
            {tone === 'default' ? <InfoIcon /> : <Mark status={tone === 'success' ? 'done' : 'failed'} />}
            <div className="cr-toast__text">
              <RadixToast.Title className="cr-toast__title">{title}</RadixToast.Title>
              {description && <RadixToast.Description className="cr-toast__description">{description}</RadixToast.Description>}
            </div>
            {action && (
              <RadixToast.Action className="cr-toast__action" altText={action.label} onClick={action.onClick}>
                {action.label}
              </RadixToast.Action>
            )}
          </RadixToast.Root>
        );
      })}
      <RadixToast.Viewport ref={stack} className="cr-toast-viewport" data-many={over > 1 || undefined} style={{ '--cr-toast-all': `${Math.max(0, up - 10)}px`, '--cr-toast-front': `${heights[front?.id ?? 0] ?? 0}px` } as CSSProperties} />
    </RadixToast.Provider>
  );
}
