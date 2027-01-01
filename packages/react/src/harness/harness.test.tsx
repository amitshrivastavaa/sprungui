import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, } from 'vitest';
import { AgentTerminal, } from '../all';

test('AgentTerminal folds a finished command once the next one starts, and unfolds it on a press', async () => {
  const done = { id: '1', command: 'npm test', output: ['3 passed'], status: 'done', summary: '3 passed' } as const;
  const { rerender } = render(<AgentTerminal title="shop" commands={[done]} />);
  const first = () => screen.getByRole('button', { name: /npm test/ });
  expect(first()).toHaveAttribute('aria-expanded', 'true');
  rerender(<AgentTerminal title="shop" commands={[done, { id: '2', command: 'git push', status: 'running' }]} />);
  expect(first()).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(first());
  expect(first()).toHaveAttribute('aria-expanded', 'true');
});
