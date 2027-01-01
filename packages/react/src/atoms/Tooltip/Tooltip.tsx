'use client';

import * as RadixTooltip from '@radix-ui/react-tooltip';
import { useRef, useState, useSyncExternalStore, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { stayOpen, useOverlayFrame } from '../../internal/overlay';
import { from, leave, subscribe, warm } from './trail';
import '../../internal/base.css';
import './Tooltip.css';

export interface TooltipProps {
  /** Supplementary text. Never put information here that is not available another way. */
  content: ReactNode;
  /** A single focusable element. */
  children: ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Start shown, until the pointer or the focus moves on. */
  defaultOpen?: boolean;
}

/**
 * Radix Tooltip: shows on hover and keyboard focus, dismisses on Escape. Once one has shown, the next opens at once and
 * travels over from it.
 */
export function Tooltip({ content, children, side = 'top', defaultOpen }: TooltipProps) {
  const frame = useOverlayFrame();
  const trigger = useRef<HTMLButtonElement>(null);
  const [way, setWay] = useState<{ x: number; y: number }>();
  const soon = useSyncExternalStore(subscribe, warm, () => false);
  // Nothing to say, nothing to show.
  if (content === '' || content === null || content === undefined || content === false) return children;
  return (
    <RadixTooltip.Provider>
      <RadixTooltip.Root
        defaultOpen={defaultOpen}
        delayDuration={soon ? 0 : 400}
        onOpenChange={(open) => {
          if (!trigger.current) return;
          if (open) setWay(from(trigger.current));
          else leave(trigger.current);
        }}
      >
        <RadixTooltip.Trigger ref={trigger} asChild>
          {children}
        </RadixTooltip.Trigger>
        <RadixTooltip.Portal container={frame}>
          <RadixTooltip.Content
            className="cr-tooltip cr-popover cr-ink"
            data-travels={way ? '' : undefined}
            style={way && ({ '--cr-from': `${way.x}px ${way.y}px` } as CSSProperties)}
            side={side}
            sideOffset={6}
            onPointerDownOutside={stayOpen(frame)}
          >
            {content}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
