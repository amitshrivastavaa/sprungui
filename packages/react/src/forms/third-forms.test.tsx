import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { DrillMenu } from '../navigation/DrillMenu';

test('the drill menu goes in and out with the arrows, and comes back to the row it left from', async () => {
  const select = vi.fn();
  render(<DrillMenu label="Player" onSelect={select} items={[{ id: 'speed', label: 'Speed' }, { id: 'words', label: 'Subtitles', items: [{ id: 'da', label: 'Danish' }] }]} />);
  screen.getByRole('button', { name: 'Speed' }).focus();
  await userEvent.keyboard('{ArrowDown}{ArrowRight}');
  expect(screen.getByRole('group', { name: 'Subtitles' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Danish' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(select).toHaveBeenCalledExactlyOnceWith('da');
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Subtitles' })).toHaveFocus();
});
