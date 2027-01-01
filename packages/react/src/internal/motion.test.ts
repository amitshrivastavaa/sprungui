import { expect, test, vi } from 'vitest';
import { animate } from './motion';

test('an animation makes no more frames once its element is off the page', async () => {
  const el = document.body.appendChild(document.createElement('div'));
  const frame = vi.fn();
  const loop = animate(el, frame, () => {});
  await vi.waitFor(() => expect(frame).toHaveBeenCalled());
  el.remove();
  frame.mockClear();
  await new Promise((done) => setTimeout(done, 60));
  expect(frame).not.toHaveBeenCalled();
  loop.stop();
});

test('an animation that has come to rest waits until it is asked for a frame', async () => {
  const el = document.body.appendChild(document.createElement('div'));
  let left = 3;
  const frame = vi.fn(() => --left > 0);
  const loop = animate(el, frame, () => {});
  await vi.waitFor(() => expect(frame).toHaveBeenCalledTimes(3));
  await new Promise((done) => setTimeout(done, 60));
  expect(frame).toHaveBeenCalledTimes(3);
  loop.redraw();
  await vi.waitFor(() => expect(frame).toHaveBeenCalledTimes(4));
  loop.stop();
  el.remove();
});
