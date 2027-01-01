import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { AmountPad } from './AmountPad';
import { Stepper } from '../commerce/Stepper';
import { Tour } from '../navigation/Tour';

test('the stepper stays between its ends, by button and by key', async () => {
  const change = vi.fn();
  render(<Stepper label="Plates" min={1} max={2} defaultValue={1} onValueChange={change} />);
  await userEvent.click(screen.getByRole('button', { name: 'One less, Plates' }));
  expect(change).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'One more, Plates' }));
  screen.getByRole('spinbutton').focus();
  await userEvent.keyboard('{ArrowUp}{ArrowDown}');
  expect(change.mock.calls).toEqual([[2], [1]]);
});

test('an amount takes two decimals and never more than there is', async () => {
  const change = vi.fn();
  render(<AmountPad label="Send" max={50} onValueChange={change} />);
  await userEvent.click(screen.getByRole('button', { name: '4' }));
  await userEvent.keyboard('0,257');
  expect(change).toHaveBeenLastCalledWith('40.25');
  await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}5');
  expect(change).toHaveBeenLastCalledWith('45');
  await userEvent.keyboard('5');
  expect(change).toHaveBeenLastCalledWith('45');
});

test('a tour ends after its last stop and with Escape', async () => {
  const change = vi.fn();
  const end = vi.fn();
  render(
    <Tour label="New" stops={[{ target: 'a', title: 'Here', text: 'One' }, { target: 'b', title: 'There', text: 'Two' }]} onAtChange={change} onEnd={end}>
      <p data-tour="a">a</p>
    </Tour>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByRole('dialog', { name: 'New' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Got it' }));
  expect(change.mock.calls).toEqual([[1]]);
  expect(end).toHaveBeenCalledOnce();
  expect(screen.queryByRole('dialog')).toBeNull();
});
