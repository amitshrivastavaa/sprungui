import { expect, it } from 'vitest';
import { everyNth, } from './chart.text';

it('leaves out names along an axis only where they would meet', () => {
  expect(everyNth(['Mon', 'Tue', 'Wed'], 60)).toBe(1);
  expect(everyNth(['Dynamic programming', 'Two pointers'], 60)).toBeGreaterThan(2);
});
