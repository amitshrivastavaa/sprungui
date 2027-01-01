# @sprungui/tokens

Design tokens for Sprung UI: colour, spacing, type, radius, motion and shadow.

```css
@import '@sprungui/tokens/tokens.css';
```

- `--cr-*` CSS custom properties. Light by default; dark follows `prefers-color-scheme`, and `data-theme="light"` or `data-theme="dark"` on `<html>` forces either.
- To theme, set tokens in a `:root` rule after this file. It applies in both themes; use `:root[data-theme="dark"]` for a dark-only value.
- Motion durations drop to `0ms` under `prefers-reduced-motion: reduce`.
- `import { tokens, values } from '@sprungui/tokens'`: `tokens` holds the `var(--cr-…)` references, `values` the resolved light values, both fully typed.

Built from JSON with Style Dictionary. MIT licence.
