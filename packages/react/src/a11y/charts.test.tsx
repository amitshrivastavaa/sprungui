import { render, screen } from '@testing-library/react';
import { expect, test, } from 'vitest';
import { ChartTable } from '../internal/chart';

test('the table for screen readers follows its numbers', () => {
  const { rerender } = render(<ChartTable caption="Cups" columns={['Day', 'Cups']} rows={[['Mon', '3'], ['Tue', '4']]} />);
  rerender(<ChartTable caption="Cups" columns={['Day', 'Cups']} rows={[['Mon', '3'], ['Tue', '9']]} />);
  expect(screen.getByRole('cell', { name: '9' })).toBeInTheDocument();
  rerender(<ChartTable caption="Cups" columns={['Day', 'Cups']} rows={[['Mon', '3']]} />);
  expect(screen.queryByRole('cell', { name: '9' })).toBeNull();
});
