# Setup

```sh
npm install @sprungui/react @sprungui/tokens
```

Import both stylesheets once, in the root layout, tokens first:

```tsx
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
```

- React 18 or later. There is no provider to add and no Tailwind needed, though an app may have it.
- Components that need the browser already carry `'use client'`, so they work in the Next.js App Router. A file of the app that uses state, or passes a function such as `onClick` to a component, needs `'use client'` on its own first line.
- A new Vite app comes with a `src/index.css` that centres all text and stretches buttons. Replace it with `body { margin: 0; background: var(--cr-color-bg-canvas); color: var(--cr-color-text-default); font-family: var(--cr-font-family-sans); }`.
- Render `<Toaster />` once, near the root, before calling `toast()`.
- Dark mode follows the system. Force it with `data-theme="dark"` or the `.dark` class on `<html>`.
- Theme by setting `--cr-*` variables on `:root`, after the stylesheets. Do not override component classes.
- Check the installed version in `package.json`. From 0.8.0, `import { Button } from '@sprungui/react/components/Button'` brings only that component's styles, in place of `styles.css`, and `<LinkProvider component={Link}>` sends links through the app's router. Neither exists in 0.7.0. A component's page says when it needs a newer version.

A whole first screen, for Vite and for Next.js, and a whole agent screen: https://sprungui.com/docs/Installation.md

## Blocks and screens

They are copied into the project with shadcn, and use the two packages above:

```sh
npx shadcn@latest add https://sprungui.com/r/decision-trail.json
npx shadcn@latest add @sprungui-pro/approval-deck
```

The second kind is Sprung UI Pro. It needs the `@sprungui-pro` registry in `components.json` and a licence key in `SPRUNGUI_PRO_TOKEN`: see https://sprungui.com/account/. Without a key, use a free item, or tell the person what the paid one does and where it is sold. Never recreate a paid item from its description.

`demo.tsx` shows each block with sample data. Render it first, then swap in real data and delete the file.

## Live events

One typed stream drives everything. Turn what your agent emits into `AgentEvent` objects, then:

```tsx
const run = useAgentRun(events);          // state for one run
<RunTimeline steps={timelineSteps(run)} />
<NeedsYouInbox items={inboxItems(run)} />
```

Several blocks come with a `fromEvents.ts` that takes the same events. `onAllow` gives `'once'` or `'always'`; the event wants `'allow-once'` or `'always-allow'`. Answers go back to the agent as `approval.resolved` and `diff.resolved` events, and the stream must echo them. While there is no backend yet, `useSimulator(deployFix)` from `@sprungui/react/simulator` plays a scripted run.
