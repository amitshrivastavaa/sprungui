# @sprungui/react

A React component library in light and dark. It has the general set an app needs (forms, navigation, overlays, tables, charts, feedback) and a set for supervising AI agents: approvals, tool calls, run timelines, diff review, an inbox of everything waiting on a person, and handoffs, plus the conversation itself: a drop-in `Chat`, and its parts (messages, a prompt input, reasoning and sources).

```sh
npm install @sprungui/react @sprungui/tokens
```

Import the two stylesheets once, tokens first. There is no provider to add and no Tailwind needed.

```tsx
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import { Button, toast, Toaster } from '@sprungui/react';

export default function App() {
  return (
    <>
      <Button variant="primary" onClick={() => toast({ title: 'It works' })}>
        Say hello
      </Button>
      <Toaster />
    </>
  );
}
```

In a new Vite app, replace the starter `src/index.css`, which centres all text and stretches buttons. In Next.js, import the stylesheets in `app/layout.tsx` and start a file that uses state or passes a function with `'use client'`. [Installation](https://sprungui.com/docs/installation/) has whole files for both, and [every component](https://sprungui.com/components/) runs live with code to copy.

A coding agent can search the components, read their props and check its code: `claude mcp add --transport http sprungui https://sprungui.com/api/mcp`.

`styles.css` holds the styles of every component. To load only those you use, leave it out and import each component from its own address, which brings its styles along: `import { Button } from '@sprungui/react/components/Button'`.

Drive everything from an event stream with `useAgentRun(events)`, or try it with no backend using `@sprungui/react/simulator`. Components take plain props and work on their own.

React 18 or later. Works in the Next.js App Router: modules that need the browser are marked `"use client"`. Plain CSS on `--cr-*` custom properties with no CSS-in-JS runtime; theme it by setting those properties in a `:root` rule. MIT licence.

More on [the site](https://sprungui.com) and in [the repository](https://github.com/amitshrivastavaa/sprungui).
