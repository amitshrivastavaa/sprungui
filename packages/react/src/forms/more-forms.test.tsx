import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, } from 'vitest';
import { TabBar } from '../navigation/TabBar';

test('the tab bar marks the page you are on', async () => {
  render(<TabBar items={['One', 'Two'].map((label) => ({ id: label, label, icon: null }))} />);
  await userEvent.click(screen.getByRole('button', { name: 'Two' }));
  expect(screen.getByRole('button', { name: 'Two' })).toHaveAttribute('aria-current', 'page');
});
