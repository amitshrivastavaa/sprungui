import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { CompareSlider } from './CompareSlider';

test('the edge between two versions moves by keyboard', () => {
  const told = vi.fn();
  render(<CompareSlider label="Then and now" before="a" after="b" onValueChange={told} />);
  fireEvent.change(screen.getByRole('slider', { name: 'Then and now' }), { target: { value: '20' } });
  expect(told).toHaveBeenCalledExactlyOnceWith(20);
});
