import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import {
  BarChart,
  Calendar,
  Combobox,
  ContextCard,
  Dialog,
  DialogContent,
  Feedback,
  FileTree,
  MultiSelect,
  Pagination,
  PromptInput,
  Slider,
  Video,
} from '..';

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

test.each([
  ['Combobox', <Combobox key="c" aria-label="Pick" options={options} />],
  ['MultiSelect', <MultiSelect key="m" aria-label="Pick" options={options} />],
])('Escape closes the list of a %s before the dialog around it', async (_, field) => {
  render(
    <Dialog defaultOpen>
      <DialogContent title="Edit">{field}</DialogContent>
    </Dialog>,
  );
  const input = screen.getByRole('combobox');
  await userEvent.click(input);
  expect(input).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('Combobox says that nothing matches', async () => {
  render(<Combobox aria-label="Pick" options={options} />);
  await userEvent.type(screen.getByRole('combobox'), 'zzz');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No matches'));
});

test('Pagination keeps the focus when its button turns off on the last page', async () => {
  function Pages({ variant }: { variant: 'numbered' | 'compact' }) {
    const [page, setPage] = useState(1);
    return <Pagination page={page} pageCount={2} onPageChange={setPage} variant={variant} />;
  }
  const { unmount } = render(<Pages variant="numbered" />);
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByRole('button', { name: 'Page 2' })).toHaveFocus();
  unmount();
  render(<Pages variant="compact" />);
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByRole('button', { name: 'Previous page' })).toHaveFocus();
});

test('Calendar leaves the focus on the month buttons, and arrow keys still move it', async () => {
  render(<Calendar defaultMonth={new Date(2026, 0, 15)} today={new Date(2026, 0, 15)} locale="en" />);
  // By label, because finding a role among 42 days is slow.
  const next = screen.getByLabelText('Next month');
  await userEvent.click(next);
  await userEvent.click(next);
  expect(next).toHaveFocus();
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByLabelText('Monday, March 16, 2026')).toHaveFocus();
});

test('FileTree names an open folder after itself, and keeps a tab stop when the selection is folded away', async () => {
  render(<FileTree label="Files" selected="in" nodes={[{ id: 'src', name: 'src', children: [{ id: 'in', name: 'my file.ts', status: 'M' }] }]} />);
  const folder = screen.getByRole('treeitem', { name: 'src' });
  expect(folder).toHaveAttribute('tabindex', '0');
  folder.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('treeitem', { name: 'src' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('treeitem', { name: /^my file\.ts.*modified$/ })).toBeInTheDocument();
});

test('BarChart reads its bars with the arrow keys', async () => {
  const { container } = render(<BarChart label="Runs" labels={['Mon', 'Tue']} series={[{ name: 'Runs', values: [12, 22] }]} />);
  await userEvent.tab();
  expect(screen.getByRole('img', { name: /^Runs\./ })).toHaveFocus();
  await userEvent.keyboard('{End}');
  expect(container.querySelectorAll('.cr-bar-chart__column')[1]).toHaveAttribute('data-highlight');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Tue: 22'));
});

test('Feedback keeps the focus when it is cancelled and when it is sent', async () => {
  render(<Feedback onSubmit={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: 'Useful' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('button', { name: 'Useful' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Not useful' }));
  await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
  expect(screen.getByRole('status')).toHaveFocus();
});

test('PromptInput gives the focus back to the field after Send, Stop and Remove', async () => {
  const { rerender } = render(<PromptInput label="Message" defaultValue="Hi" />);
  const field = screen.getByRole('textbox');
  screen.getByRole('button', { name: 'Send' }).focus();
  await userEvent.keyboard('{Enter}');
  expect(field).toHaveFocus();
  rerender(<PromptInput label="Message" status="working" attachments={[{ id: '1', name: 'log.txt' }]} onRemoveAttachment={() => {}} />);
  for (const name of ['Stop', 'Remove log.txt']) {
    screen.getByRole('button', { name }).focus();
    await userEvent.keyboard('{Enter}');
    expect(field).toHaveFocus();
  }
});

test('ContextCard describes the element it belongs to', () => {
  render(
    <ContextCard defaultOpen content="Fixes deploys">
      <a href="#agent">Deploy Fixer</a>
    </ContextCard>,
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('link')).toHaveAccessibleDescription('Fixes deploys');
});

test('Slider tells the two thumbs of a range apart', () => {
  render(<Slider label="Delay" defaultValue={[2, 8]} />);
  expect(screen.getByRole('slider', { name: 'Delay Minimum' })).toBeInTheDocument();
  expect(screen.getByRole('slider', { name: 'Delay Maximum' })).toBeInTheDocument();
});

test('Video hands the focus from the big button to the one in the bar', async () => {
  HTMLMediaElement.prototype.play = async function () {
    fireEvent.play(this);
  };
  render(<Video src="run.mp4" label="Run 41" />);
  await userEvent.click(screen.getByRole('button', { name: 'Play Run 41' }));
  expect(screen.getByRole('button', { name: 'Pause' })).toHaveFocus();
});
