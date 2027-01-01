import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, } from 'vitest';
import { CodeInput, DrillMenu, Tour, } from '..';

test('a wrong code can be typed over without finding the field again', async () => {
  const { rerender } = render(<CodeInput label="Code" length={4} />);
  const field = screen.getByLabelText('Code');
  await userEvent.type(field, '1234');
  rerender(<CodeInput label="Code" length={4} status="checking" />);
  expect(field).toHaveFocus();
  await userEvent.keyboard('{Backspace}');
  expect(field).toHaveValue('1234');
  rerender(<CodeInput label="Code" length={4} status="failed" />);
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription('That code is wrong. Try again.');
  await userEvent.keyboard('{Backspace}');
  expect(field).toHaveValue('123');
});

test('the back button of a menu gives the keyboard to the row it came from', async () => {
  render(<DrillMenu label="Settings" items={[{ id: 'a', label: 'Sound' }, { id: 'b', label: 'Language', items: [{ id: 'c', label: 'Danish' }] }]} />);
  await userEvent.click(screen.getByRole('button', { name: 'Language' }));
  expect(screen.getByRole('button', { name: 'Danish' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Back to Settings' }));
  expect(screen.getByRole('button', { name: 'Language' })).toHaveFocus();
});

test('a tour ends on what it spoke of last', async () => {
  render(
    <Tour label="New" stops={[{ target: 'save', title: 'Save', text: 'Here' }]}>
      <button data-tour="save">Save</button>
    </Tour>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Got it' }));
  expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
});
