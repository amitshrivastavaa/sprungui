/** Steps of the spacing scale, as in `--cr-space-4`. They follow the theme. */
export type Space = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12;

export const space = (step: Space) => `var(--cr-space-${step})`;
