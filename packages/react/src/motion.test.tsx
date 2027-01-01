import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, } from 'vitest';
import { ApprovalPrompt, Button, RollingNumber, StreamText } from '.';

test('a button that works says so, and is named by the label on show', () => {
  const labels = { working: 'Installing', done: 'Installed' };
  const { rerender } = render(<Button variant="primary" labels={labels}>Install</Button>);
  const shown = () => screen.getByRole('button').querySelector('[data-shown]');
  expect(shown()).toHaveTextContent('Install');
  rerender(<Button variant="primary" labels={labels} status="working">Install</Button>);
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  expect(shown()).toHaveTextContent('Installing');
  rerender(<Button variant="primary" labels={labels} status="failed">Install</Button>);
  expect(shown()).toHaveTextContent('Install');
});

test('an approval that is being sent shows it on the button pressed', async () => {
  let sent = () => {};
  render(<ApprovalPrompt action="npm install" risk="low" reason="It is missing." onAllow={() => new Promise<void>((done) => (sent = done)) as never} />);
  const allow = screen.getByRole('button', { name: /Allow once/ });
  await userEvent.click(allow);
  expect(allow).toHaveAttribute('aria-busy', 'true');
  await act(async () => sent());
  expect(allow).not.toHaveAttribute('aria-busy');
});

test('a rolling number is read out as one number', () => {
  const { container } = render(<RollingNumber value={1234.5} format={{ style: 'currency', currency: 'USD' }} suffix=" spent" />);
  expect(container.querySelector('.cr-visually-hidden')).toHaveTextContent('$1,234.50 spent');
  expect(container.querySelector('.cr-roll__marks')).toHaveAttribute('aria-hidden', 'true');
});

test('streamed text stays whole as it grows, with only new words set apart', () => {
  const { container, rerender } = render(<StreamText text="The build" streaming />);
  rerender(<StreamText text={'The build needs\nzod.'} />);
  expect(container.textContent).toBe('The build needs\nzod.');
  expect([...container.querySelectorAll('.cr-stream__word')].map((w) => w.textContent)).toEqual(['needs', 'zod.']);
});
