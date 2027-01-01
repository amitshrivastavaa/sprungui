import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Video } from './Video';

afterEach(() => vi.restoreAllMocks());

it('gives the video itself the whole screen where nothing else can have it, as on an iPhone', () => {
  const enter = vi.fn();
  const { container } = render(<Video src="a.mp4" label="Tour" />);
  Object.assign(container.querySelector('video')!, { webkitEnterFullscreen: enter });
  fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
  expect(enter).toHaveBeenCalledOnce();
});

it('stays ready to play when the browser refuses', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('no', 'NotSupportedError'));
  render(<Video src="a.mp4" label="Tour" />);
  fireEvent.click(screen.getByRole('button', { name: 'Play Tour' }));
  await Promise.resolve();
  expect(screen.getByRole('button', { name: 'Play Tour' })).toBeInTheDocument();
});
