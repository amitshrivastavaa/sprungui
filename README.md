# Sprung UI

**[Live site and docs](https://sprungui.com)** · **[Demo](https://sprungui.com/demo/)** · **[Example apps](https://sprungui.com/examples/)** · **[Storybook](https://sprungui.com/storybook/)** · **[npm](https://www.npmjs.com/package/@sprungui/react)**

**React components for apps, and for the moment an AI agent needs a person.** 131 of them, free and open source: buttons, forms, menus, dialogs, tables and charts that move with care, and a set to approve what an agent wants to do, watch it work, review its changes and take back control. In light and dark, or your own theme.

![The demo: an agent fixes a failing deploy, asks to install a package, proposes a config diff, and hands back](docs/images/demo.gif)

> The name comes from sprung, set on springs, like a dance floor: it gives a little under every step and comes back.

## Start here

```sh
npm install @sprungui/react @sprungui/tokens
```

You need React 18 or later. Import the two stylesheets once, tokens first; there is no provider to add and no Tailwind needed. This is a whole first screen for a new Vite app:

```tsx
// src/App.tsx
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import { useState } from 'react';
import { Button, Card, Field, Input, Switch, toast, Toaster } from '@sprungui/react';

export default function App() {
  const [name, setName] = useState('Trip Planner');

  return (
    <main style={{ maxWidth: 420, margin: '64px auto', padding: 16 }}>
      <Card as="section" style={{ display: 'grid', gap: 16, padding: 20 }}>
        <Field label="Agent name" hint="Shown to everyone on your team.">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Switch label="Ask before it spends money" defaultChecked />
        <Button variant="primary" onClick={() => toast({ title: `${name} is ready` })}>
          Create agent
        </Button>
      </Card>
      <Toaster />
    </main>
  );
}
```

Vite's starter page centres all text and stretches every button, so replace its `src/index.css` too:

```css
/* src/index.css: replace everything in it */
*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--cr-color-bg-canvas);
  color: var(--cr-color-text-default);
  font-family: var(--cr-font-family-sans);
}
```

**Next.js:** import the two stylesheets in `app/layout.tsx`, and start the file that holds the screen with `'use client'`. [Installation](https://sprungui.com/docs/installation/) has both files in full, a whole agent screen you can paste in, and what to do when something looks wrong.

Every free component runs live on [the site](https://sprungui.com/components/), with code you can edit, props and keyboard tables. The Copy button gives you a whole file that type-checks.

### With your coding agent

The MCP server lets a coding agent find the right component, read its props and check the code it writes. It is free and needs no account:

```sh
claude mcp add --transport http sprungui https://sprungui.com/api/mcp
```

[Coding agents](https://sprungui.com/docs/coding-agents/) has the same for Codex, Cursor and VS Code. The docs are markdown as well: [llms.txt](https://sprungui.com/llms.txt) lists a file per guide and component, and [llms-full.txt](https://sprungui.com/llms-full.txt) has them all in one. The design guide alone is a skill, in [`skills/sprungui`](skills/sprungui): `npx skills add amitshrivastavaa/sprungui`.

### Or copy the source in, with shadcn

Sprung UI is also a [shadcn registry](https://ui.shadcn.com/docs/registry). In a project set up with `shadcn init`, add any free component by its address:

```sh
npx shadcn@latest add https://sprungui.com/r/approval-prompt.json
```

That copies the component's source and CSS into `components/sprungui/`, with every Sprung UI component it uses, and the shared helpers and design tokens into `lib/sprungui/`. Import `lib/sprungui/tokens.css` once in your root layout; the files are yours to change. Colours, corners and typeface come from your shadcn theme's own variables. (With the npm packages, import `@sprungui/tokens/shadcn.css` after the tokens for the same.) Like the rest of a shadcn app, dark mode follows the `.dark` class. Each component's page on the site shows its command. The registry can be a little ahead of the npm release.

## Free and Pro

Everything in this repository is free, under the MIT licence, for any project. [Sprung UI Pro](https://sprungui.com/pricing/) is a paid licence with more: the standout components (objects, effects, most of the unusual charts), blocks, full screens and [templates](https://sprungui.com/templates/) of whole apps. Their source is not in this repository. [The site](https://sprungui.com/components/) marks each one Free or Pro.

[Blocks](https://sprungui.com/blocks/) are whole moments built from the components. Three are free, in [`apps/site/blocks`](apps/site/blocks): what happened while you were away, a high-risk approval, and a searchable record of decisions.

### An agent, start to finish

The [demo app](https://sprungui.com/demo/) plays a simulated run: a tool call fails and is retried, the agent asks to install a dependency, proposes a config change for review, then hands back.

### With a real agent

[`apps/ai-sdk`](apps/ai-sdk) puts a real model on the kit through the Vercel AI SDK: an ordinary `ToolLoopAgent`, `useChat`, and [one adapter file](apps/ai-sdk/app/toAgentEvents.ts) that turns its messages into Sprung UI events. Approvals, the diff and the kill switch all answer through the AI SDK. It runs locally with your own key.

![The AI SDK example: the agent runs the checks, asks to install zod, shows its config edit as a diff, and hands back when the checks pass](docs/images/ai-sdk-run.gif)

*Recorded against the example's scripted model (`MOCK=1`), so the run is the same every time; with a key, a real model makes the calls. [MP4](docs/images/ai-sdk-run.mp4).*

## Design and theming

- **Solid surfaces, fine edges.** Four layers, from the page window up to popovers, told apart by a hairline border and a soft shadow. The classes are public: `.cr-window`, `.cr-surface`, `.cr-glass`, `.cr-popover`.
- **Colour carries meaning.** Cool greys throughout. Amber is only for what waits on a person. Blue marks the selection and running work, green is done, and red is failure or refusal. The primary button is ink, with a blue disc that opens to fill it when pressed. Every status also has an icon and text.
- **Light and dark.** The theme follows the operating system; `data-theme="light"` or `data-theme="dark"` on `<html>` forces one.
- **Touch.** Controls are 36 and 30 pixels high, and grow to 44 and 38 on a touch screen.

Every colour, radius, shadow, font and duration is a CSS variable. To theme, set them in a `:root` rule after the Sprung UI stylesheets; it applies in both themes.

```css
:root {
  --cr-color-accent-bg: #7c3aed;
  --cr-color-accent-bg-hover: #6d28d9;
  --cr-color-button-bg: #2e1065; /* the primary button; its disc is the accent */
  --cr-color-button-fg: #ffffff;
  --cr-radius-control: 999px;
  --cr-font-family-sans: 'Your Font', system-ui, sans-serif;
}
```

A system request for more contrast or reduced motion always wins over your values.

Surfaces can also be see-through: lower a `--cr-glass-opacity-*` variable on `:root`. They turn solid again for anyone who asks their system for less transparency or more contrast, or when you set `data-transparency="reduce"`.

## The agent components

Most agent UI work goes into chat: message bubbles, streaming text, prompt boxes. Sprung UI has those too. But once an agent can run commands, edit files and spend money, the harder interface problem is **control and trust**:

- *What exactly is it about to do, and how risky is that?* Approving one specific action, not "continue?".
- *What did it actually do?* Every tool call, input and error, including the ones it retried.
- *Do I accept this change?* Reviewing a diff hunk by hunk before it lands.
- *What is waiting on me?* One place for everything blocked on a person, across agents.
- *Is it finished?* A clear point where the agent hands control back.

The agent components are built for those screens. `Chat`, a whole conversation in one component, sits beside them with its parts (messages, a prompt input, reasoning, sources), so an approval or a diff review can appear in the middle of a conversation.

## What's in it

| Family | Free in this repository |
|---|---|
| [Agent](https://sprungui.com/families/agent/) | Approvals, tool calls, run timelines, diff review, plans, questions, budgets, an inbox and a stop switch |
| [Chat and voice](https://sprungui.com/families/chat/) | A whole conversation or its parts: messages, a prompt box, reasoning, sources, suggestions |
| [Forms](https://sprungui.com/families/forms/) | Inputs, selects, comboboxes, dates and times, phone numbers, a text editor, sliders, codes and amounts |
| [Navigation](https://sprungui.com/families/navigation/) | Navbar, sidebar, tabs, menus, a command menu, steps, tours and an app shell |
| [Actions](https://sprungui.com/families/actions/) and [overlays](https://sprungui.com/families/overlays/) | Buttons that show how a press went, toggles, dialogs, sheets, popovers, toasts and tooltips |
| [Data display](https://sprungui.com/families/data-display/) and [feedback](https://sprungui.com/families/feedback/) | Tables, cards, badges, avatars, file trees, code, progress, alerts, errors and skeletons |
| [Charts](https://sprungui.com/families/charts/) | Line, bar and donut charts, bar lists and sparklines, all usable by keyboard |
| [Motion and effects](https://sprungui.com/families/motion/) | Rolling numbers and streaming text |
| [Objects](https://sprungui.com/families/objects/), [commerce](https://sprungui.com/families/commerce/) and [media](https://sprungui.com/families/media/) | A before and after slider, a stepper, device frames and a video player |

| Package | What it is |
|---|---|
| [`@sprungui/tokens`](packages/tokens) | Design tokens in JSON, built with Style Dictionary into CSS custom properties (light, dark, solid surfaces for reduced transparency, reduced motion) and a typed JS export |
| [`@sprungui/react`](packages/react) | The components, the event model, `useAgentRun`, selectors, and `@sprungui/react/simulator` |
| [`apps/docs`](apps/docs) | Storybook: usage guidelines for every organism, a Tokens page, live stories |
| [`apps/site`](apps/site) | The three free blocks, and the source of five [example apps](https://sprungui.com/examples/): agent operations, an assistant chat, a code review, sign in, and mobile approvals |
| [`apps/demo`](apps/demo) | A Vite app that runs one full scenario, consuming the built package like any app would |
| [`apps/ai-sdk`](apps/ai-sdk) | A real model on Sprung UI through the Vercel AI SDK: it fixes a sample project in memory, asks before installing, shows its edit as a diff and can be stopped. Runs locally with your own key |

## How it works

```
your agent backend ───────────┐
                              ├─► AgentEvent stream ─► useAgentRun(events) ─► RunState ─► selectors ─► components (plain props)
@sprungui/react/simulator ──┘
```

```tsx
const run = useAgentRun(events); // events from SSE, a WebSocket, a log replay or the simulator
const approval = openRequests(run).approvals[0];

<RunTimeline steps={timelineSteps(run)} />
{approval && (
  <ApprovalPrompt action={approval.action} target={approval.target} risk={approval.risk} reason={approval.reason}
    onAllow={(scope) => answer(approval.id, scope === 'once' ? 'allow-once' : 'always-allow')}
    onDeny={() => answer(approval.id, 'deny')} />
)}
```

- **`AgentEvent`** is a discriminated union: `run.started`, `step.started`, `tool.call.failed`, `approval.requested`, `diff.proposed`, `plan.proposed`, `question.asked`, `checkpoint.created`, `permission.granted`, `run.stopped`, `handoff` and so on. It is the only contract a backend has to meet.
- **`reduceRun`** is a pure reducer from events to `RunState`. It ignores events for unknown steps, other runs or duplicates instead of throwing, because a live UI has to survive a flaky stream. The first answer, result or ending stands, so after a reconnect you can replay the whole run. When a run ends, anything still open moves to `unanswered`.
- **Components take plain props.** None of them imports the event model; a lint rule enforces it. Use `ToolCallCard` with data from anywhere.
- **The simulator** plays a scripted run as real events with realistic timing. Approvals, diffs, plans and questions block until a person answers through `respond()`, a denial takes a different branch, and `run.stopped` ends the run. Two scenarios are included: `deployFix`, and `seedStaging`, which is supervised more closely. The live Storybook stories and the demo both use it.

## Frameworks

Sprung UI is a React library. What has been tested:

| | Status |
|---|---|
| React 19 and React 18 | Tested. Developed on 19; the unit suite also runs on 18. |
| Vite | Tested. The demo app and Storybook run on it. |
| Next.js 16, App Router | Tested before each release: every component is rendered by the server and hydrates without errors. |
| Next.js Pages Router, React Router, Remix, Astro | Not tested. Plain React, so expected to work. |
| Vue, Svelte, Angular, Solid | Not supported. Only `@sprungui/tokens` (plain CSS variables) is usable there. |

For the App Router, every module that uses state, effects, Radix or its own event handlers starts with `"use client"`, so it can be imported straight into a server component. The others, including Badge, Alert and the event reducer, have no client-only code and can run on the server alone. A lint step (`scripts/check-use-client.mjs`) fails if a file needs the directive and lacks it, or if the build drops it. A component that takes a callback, such as `onAllow`, has to be used from a file of yours that starts with `'use client'`, because a server component cannot pass a function as a prop.

## Accessibility

The target is WCAG 2.2 AA. What is in place, and how it's checked:

- **Semantics first:** headings, lists, regions and native controls; ARIA only where HTML has no equivalent (`aria-pressed` on hunk decisions, `aria-keyshortcuts`, `aria-current`).
- **Keyboard:** every action works by keyboard. Shortcuts (A / Shift+A / D to allow or deny; J / K / Y / N to review a diff) only work while focus is inside the component and never with Ctrl, Alt or ⌘, so the kit never takes over page keys.
- **Focus:** ApprovalPrompt and AgentHandoffBanner move focus to themselves when they appear, unless the person is typing (and can be told not to); after a decision, focus moves to the outcome instead of falling to `<body>`. Visible `:focus-visible` rings everywhere.
- **Announcements:** polite live regions announce transitions that need a person (an approval requested, a tool call failed, the run handed back), not every tick, so screen-reader users aren't flooded during a long run.
- **Motion:** all durations come from tokens that drop to `0ms` under `prefers-reduced-motion`; the spinner and pulsing badge stop, and "Jump to latest" scrolls instantly.
- **Not colour alone:** every status and risk level has an icon and text.

Automated checks don't replace testing with assistive technology. A structured screen-reader pass with VoiceOver and NVDA has not been done, and is the next accessibility task.

## Testing and quality gates

All of these run in GitHub Actions on every push and pull request (`.github/workflows/ci.yml`):

| Gate | Tooling | Scope |
|---|---|---|
| Types | TypeScript (strict, `noUncheckedIndexedAccess`) | All packages and apps |
| Lint | ESLint (typescript-eslint, react-hooks, jsx-a11y), Atomic import-direction rules, raw-colour check on CSS | Repo |
| Unit and interaction | Vitest + React Testing Library | Reducer, selectors, simulator, codemod, keyboard and focus behaviour |
| React 18 | The same unit suite with React 18 installed (`pnpm test:react18`) | The package is developed on React 19 |
| Accessibility | Storybook addon-vitest + axe, violations fail the build | Every story, in light **and** dark |
| End to end | Playwright + axe | The demo: the full scenario, and the deny path. The AI SDK example, against a scripted model |
| Bundle size | size-limit | Any one component with all it pulls in stays under 12 kB (gzip, without React and Radix); most cost 1 to 4 kB |
| Release | Changesets status + `pnpm publish --dry-run` | Both packages |

On `main`, once every gate has passed, a version that npm doesn't have yet is published by the `release` job, through npm's [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored. It waits while changesets are pending. It is switched off for now.

## Versioning and lifecycle

- **Changesets** for semantic versioning and changelogs. Every change to a published package comes with a changeset; `pnpm version-packages` bumps versions and writes [`packages/react/CHANGELOG.md`](packages/react/CHANGELOG.md).
- **A worked deprecation.** In 0.2.0 `ApprovalPrompt`'s `onApprove` became `onAllow`, so the prop matches the buttons people press. The old prop still works, is marked `@deprecated` in the types, and logs a one-time warning outside production. The package ships a codemod that renames the prop on `<ApprovalPrompt>` only, using the TypeScript parser:

  ```sh
  npx sprungui-codemod-on-allow src --dry
  ```

## Run it locally

Node 22 or later and pnpm 12.

```sh
pnpm install
pnpm build              # tokens and the component package
pnpm storybook          # stories on http://localhost:6006
pnpm --filter demo dev  # the demo app
```

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test` (unit and story axe tests), `pnpm test:e2e`, `pnpm test:ai-sdk`, `pnpm test:react18`, `pnpm --filter @sprungui/react size`.

## Status

Published to npm as [`@sprungui/react`](https://www.npmjs.com/package/@sprungui/react) and [`@sprungui/tokens`](https://www.npmjs.com/package/@sprungui/tokens). It is a one-person project with no production users yet. The hosted demo is simulated; [`apps/ai-sdk`](apps/ai-sdk) runs a real model locally with your own key.

## Licence

MIT
