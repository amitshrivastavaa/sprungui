import { expect, test, } from 'vitest';
import { settle, spring } from '../internal/object.motion';

test('a spring arrives, never overshoots, and does not mind a slow frame', () => {
  for (const dt of [0.004, 0.016, 0.3]) {
    const s = { ...spring(0), to: 1 };
    let highest = 0;
    for (let i = 0; i < 3000 && settle(s, 9, dt); i++) highest = Math.max(highest, s.at);
    expect(highest).toBeLessThanOrEqual(1);
    expect(s.at).toBe(1);
  }
});
