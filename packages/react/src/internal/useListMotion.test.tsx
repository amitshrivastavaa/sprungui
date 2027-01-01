import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useListMotion } from './useListMotion';

function List({ items }: { items: string[] }) {
  const ref = useRef<HTMLUListElement>(null);
  useListMotion(ref, items.join());
  return (
    <ul ref={ref}>
      {items.map((i) => (
        <li key={i} id={i}>
          {i}
        </li>
      ))}
    </ul>
  );
}

const played: { text: string; exit: Animation }[] = [];
let duration = '.32s';
beforeEach(() => {
  played.length = 0;
  duration = '.32s';
  Element.prototype.animate = function (this: Element) {
    const exit = {} as Animation;
    played.push({ text: this.textContent ?? '', exit });
    return exit;
  };
  vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({ getPropertyValue: () => duration }) as never);
  // jsdom has no layout: an item's place is its position in the list.
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return [...(this.parentElement?.children ?? [])].indexOf(this) * 40;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  delete (Element.prototype as Partial<Element>).animate;
});

it('leaves the first render still, then moves what moved', () => {
  const { rerender } = render(<List items={['a', 'b', 'c']} />);
  expect(played).toEqual([]);
  rerender(<List items={['b', 'a', 'c', 'd']} />);
  expect(played.map((p) => p.text)).toEqual(['b', 'a', 'd']);
});

it('plays a removed item out as an inert copy, then drops it', () => {
  const { rerender, container } = render(<List items={['a', 'b']} />);
  rerender(<List items={['b']} />);
  const copy = container.querySelector<HTMLElement>('[data-leaving]')!;
  expect(copy).toHaveTextContent('a');
  expect(copy).toHaveAttribute('aria-hidden', 'true');
  expect(copy).not.toHaveAttribute('id');
  const leaving = played.at(-1)!.exit;
  leaving.onfinish!({} as AnimationPlaybackEvent);
  expect(container.querySelectorAll('li')).toHaveLength(1);
});

it('does nothing under reduced motion', () => {
  duration = '0s';
  const { rerender, container } = render(<List items={['a', 'b']} />);
  rerender(<List items={['b']} />);
  expect(played).toEqual([]);
  expect(container.querySelectorAll('li')).toHaveLength(1);
});
