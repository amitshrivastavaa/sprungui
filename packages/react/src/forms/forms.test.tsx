import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { CodeInput } from './CodeInput';

test('a code takes a paste with spaces and completes once', () => {
  const done = vi.fn();
  render(<CodeInput label="Code" onComplete={done} />);
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: '407 193' } });
  expect(done).toHaveBeenCalledExactlyOnceWith('407193');
});
