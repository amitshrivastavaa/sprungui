import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { Button, Carousel, Popover, ResizablePanel, ResizablePanels } from '..';

afterEach(() => localStorage.clear());

test('a popover goes to its first field, and back to its button', async () => {
  render(
    <Popover trigger={<Button>Rename</Button>} title="New name">
      {(close) => (
        <>
          <input aria-label="Name" />
          <button onClick={close}>Save</button>
        </>
      )}
    </Popover>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(screen.getByRole('dialog', { name: 'New name' })).toBeInTheDocument();
  expect(screen.getByLabelText('Name')).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Rename' })).toHaveFocus();
});

test('a carousel turns with its buttons, dots and keys', async () => {
  const change = vi.fn();
  render(
    <Carousel label="Photos" onIndexChange={change}>
      <p>one</p>
      <p>two</p>
      <p>three</p>
    </Carousel>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(change).toHaveBeenLastCalledWith(1);
  screen.getByRole('list').focus();
  await userEvent.keyboard('{End}');
  expect(screen.getByRole('button', { name: '3 of 3' })).toHaveAttribute('aria-current');
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(change).toHaveBeenCalledTimes(2);
});

const Panels = (props: { onSizesChange?: (sizes: number[]) => void; storageKey?: string }) => (
  <ResizablePanels {...props}>
    <ResizablePanel label="Files" defaultSize={30} min={20} collapsible>
      files
    </ResizablePanel>
    <ResizablePanel label="Text" min={40}>
      text
    </ResizablePanel>
  </ResizablePanels>
);

test('an edge moves with the keyboard, within the limits of both panels', () => {
  const change = vi.fn();
  render(<Panels onSizesChange={change} />);
  const edge = screen.getByRole('separator', { name: 'Resize Files' });
  fireEvent.keyDown(edge, { key: 'ArrowRight' });
  expect(change).toHaveBeenLastCalledWith([32, 68]);
  fireEvent.keyDown(edge, { key: 'End' });
  expect(edge).toHaveAttribute('aria-valuenow', '60');
  fireEvent.keyDown(edge, { key: 'Home' });
  expect(edge).toHaveAttribute('aria-valuenow', '20');
  fireEvent.keyDown(edge, { key: 'Enter' });
  expect(edge).toHaveAttribute('aria-valuenow', '0');
  fireEvent.keyDown(edge, { key: 'Enter' });
  expect(edge).toHaveAttribute('aria-valuenow', '20');
  fireEvent.doubleClick(edge);
  expect(edge).toHaveAttribute('aria-valuenow', '30');
});

test('sizes come back, unless what was kept is broken', () => {
  localStorage.setItem('panels', '[45,55]');
  const { unmount } = render(<Panels storageKey="panels" />);
  expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '45');
  unmount();
  localStorage.setItem('panels', '[1,"x"]');
  render(<Panels storageKey="panels" />);
  expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '30');
});
