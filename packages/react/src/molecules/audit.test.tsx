import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { Code } from '../atoms/Code';
import { Skeleton } from '../atoms/Skeleton';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from './ContextMenu';
import { Feedback } from './Feedback';
import { Footer } from './Footer';
import { JsonView } from './JsonView';
import { OverlayFrame } from './OverlayFrame';
import { Pagination } from './Pagination';
import { Snippet } from './Snippet';
import { Toaster, toast } from './Toast';
import { Video } from './Video';

test('Code keeps its text whole, whatever is drawn around it', () => {
  const code = '/* two\nlines */\nconst a = "b";';
  const { container, rerender } = render(<Code block title="a.ts" lineNumbers marks={[3, 1, 2, 9]} action={<button>Copy</button>}>{code}</Code>);
  expect(container.querySelector('code')).toHaveTextContent('/* two lines */ const a = "b";');
  expect(container.querySelector('code')!.textContent).toBe(`${code}\n`);
  // Lines that follow each other are one mark.
  expect(container.querySelectorAll('.cr-code-block__mark')).toHaveLength(2);
  rerender(<Code block plain>{code}</Code>);
  expect(container.querySelector('[data-kind]')).toBeNull();
  rerender(<Code block>{'\n'}</Code>);
  expect(container.querySelectorAll('.cr-code-block__line')).toHaveLength(2);
});

test('Snippet copies the commands of the tool picked', async () => {
  const user = userEvent.setup();
  const onChoiceChange = vi.fn();
  render(<Snippet commands={{ npm: 'npm i -D sprungui', pnpm: ['pnpm add sprungui', 'pnpm dev'] }} onChoiceChange={onChoiceChange} />);
  expect(screen.getByRole('tablist', { name: 'Package manager' })).toBeInTheDocument();
  await user.click(screen.getByRole('tab', { name: 'pnpm' }));
  expect(onChoiceChange).toHaveBeenCalledWith('pnpm');
  await user.click(screen.getByRole('button', { name: 'Copy commands' }));
  expect(await navigator.clipboard.readText()).toBe('pnpm add sprungui\npnpm dev');
});

test('JsonView names the way to a line, and marks a value that changed', () => {
  const { container, rerender } = render(<JsonView value={{ wind: { 'gusts at': [3, 5] } }} expandDepth={4} />);
  fireEvent.pointerOver(screen.getByText('5'));
  expect(container.querySelector('.cr-json__where')).toHaveTextContent('wind["gusts at"][1]');
  expect(container.querySelector('[data-changed]')).toBeNull();
  rerender(<JsonView value={{ wind: { 'gusts at': [3, 6] } }} expandDepth={4} />);
  expect(container.querySelectorAll('[data-changed]')).toHaveLength(1);
  expect(screen.getByText('6')).toHaveAttribute('data-changed');
});

test('Skeleton hides what still loads, and gives it back without mounting it again', () => {
  const { container, rerender } = render(<Skeleton loading><button>Book</button></Skeleton>);
  const button = container.querySelector('button');
  expect(screen.queryByRole('button')).toBeNull();
  rerender(<Skeleton loading={false}><button>Book</button></Skeleton>);
  expect(screen.getByRole('button', { name: 'Book' })).toBe(button);
});

test('Feedback offers reasons for the rating, and drops them with it', async () => {
  const onSubmit = vi.fn();
  render(<Feedback reasons={{ down: ['Too long', 'Out of date'] }} onSubmit={onSubmit} />);
  await userEvent.click(screen.getByRole('button', { name: 'Not useful' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Too long' })).toHaveFocus());
  await userEvent.click(screen.getByRole('button', { name: 'Too long' }));
  await userEvent.click(screen.getByRole('button', { name: 'Useful' }));
  expect(screen.queryByRole('button', { name: 'Too long' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Not useful' }));
  await userEvent.click(screen.getByRole('button', { name: 'Out of date' }));
  await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
  expect(onSubmit).toHaveBeenCalledWith({ rating: 'down', comment: '', reasons: ['Out of date'] });
});

test('Pagination goes to the page typed into its dots, and no further than the last', async () => {
  function Pages() {
    const [page, setPage] = useState(1);
    return <Pagination page={page} pageCount={40} onPageChange={setPage} />;
  }
  render(<Pages />);
  await userEvent.click(screen.getByRole('button', { name: 'Go to a page' }));
  await userEvent.keyboard('x23{Enter}');
  expect(screen.getByRole('button', { name: 'Page 23' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('button', { name: 'Page 23' })).toHaveFocus();
  await userEvent.click(screen.getAllByRole('button', { name: 'Go to a page' })[0]!);
  await userEvent.keyboard('99{Enter}');
  expect(screen.getByRole('button', { name: 'Page 40' })).toHaveAttribute('aria-current', 'page');
  await userEvent.click(screen.getByRole('button', { name: 'Go to a page' }));
  await userEvent.keyboard('2{Escape}');
  expect(screen.queryByRole('textbox')).toBeNull();
});

test('Footer says its wordmark to no one: the brand has said it', () => {
  const { container } = render(<Footer brand="Harbour" wordmark="Harbour" />);
  expect(container.querySelector('.cr-footer__word')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getAllByText('Harbour')).toHaveLength(1);
});

test('toasts pile up behind the newest, and leave one by one', async () => {
  const { container } = render(<Toaster />);
  let first = () => {};
  act(() => {
    first = toast({ title: 'One', description: 'and more' });
    toast({ title: 'Two' });
  });
  const under = () => [...container.querySelectorAll('.cr-toast')].map((t) => t.getAttribute('data-under'));
  expect(screen.getByText('and more')).toBeInTheDocument();
  expect(under()).toEqual(['1', null]);
  act(() => first());
  await waitFor(() => expect(screen.queryByText('One')).toBeNull());
  expect(screen.getByText('Two')).toBeInTheDocument();
});

test('an icon in a menu adds nothing to the name of its item', async () => {
  render(
    <ContextMenu>
      <ContextMenuTrigger>Photo</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem icon="✎">Edit</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText('Photo'));
  expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
});

test('Video seeks five seconds with the arrows, tells the chapter, and says so when the file fails', () => {
  const { container } = render(<Video src="a.mp4" label="Tour" chapters={[{ at: 0, title: 'Door' }, { at: 30, title: 'Kitchen' }]} />);
  const video = container.querySelector('video')!;
  Object.defineProperty(video, 'duration', { value: 60 });
  fireEvent.loadedMetadata(video);
  const seek = screen.getByRole('slider', { name: 'Seek' });
  for (let i = 0; i < 6; i++) fireEvent.keyDown(seek, { key: 'ArrowRight' });
  expect(video.currentTime).toBe(30);
  expect(seek).toHaveAttribute('aria-valuetext', '0:30 of 1:00, Kitchen');
  fireEvent.click(screen.getByRole('button', { name: 'Speed, 1 times' }));
  expect(video.playbackRate).toBe(1.5);
  fireEvent.keyDown(seek, { key: 'm' });
  expect(video.muted).toBe(false);
  fireEvent.error(video);
  expect(screen.getByRole('alert')).toHaveTextContent("This video can't be played.");
});

test('a toast raised in a frame shows there and nowhere else', async () => {
  render(
    <>
      <OverlayFrame>
        <button onClick={() => toast({ title: 'Inside' })}>In</button>
        <Toaster label="Frame" />
      </OverlayFrame>
      <button onClick={() => toast({ title: 'Outside' })}>Out</button>
      <Toaster label="Page" />
    </>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'In' }));
  await userEvent.click(screen.getByRole('button', { name: 'Out' }));
  expect(screen.getAllByText('Inside', { selector: '.cr-toast__title' })).toHaveLength(1);
  expect(screen.getAllByText('Outside', { selector: '.cr-toast__title' })).toHaveLength(1);
  expect(screen.getByText('Inside', { selector: '.cr-toast__title' }).closest('.cr-overlay-frame')).not.toBeNull();
  expect(screen.getByText('Outside', { selector: '.cr-toast__title' }).closest('.cr-overlay-frame')).toBeNull();
});
