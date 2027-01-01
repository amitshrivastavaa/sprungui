---
name: sprungui
description: Design and build interfaces where people supervise AI agents, with the Sprung UI React library. Use when building approvals, agent runs, tool calls, budgets, permissions, handoffs or agent dashboards, or when a project already uses @sprungui/react.
---

# Building with Sprung UI

Sprung UI is a React library for the screens where a person supervises AI agents. It covers the usual app controls too. This skill says how to choose, compose and check them.

## Work in this order

1. **Name the decision.** Write one sentence: who is looking, and what do they decide here? If they decide nothing, the screen is a log, and should be quieter.
2. **Start from the largest piece that fits.** A screen, then a block, then a component. Search before writing your own: with the MCP server connected, call `search`, then `get_item`.
3. **Read the item's page before using it.** Use only the props it lists.
4. **Lead with the answer.** The title of a surface says what is true ("2 changes cannot be undone"), not what it is ("Risk analysis").
5. **Check your work.** Call `check_code` on what you wrote, then look at it in light, in dark, at 375 pixels wide, and with reduced motion.

## Rules that are never broken

- An approval shows the exact action, what it touches and whether it can be undone, before the buttons.
- Allowing something never happens by accident. No single letter allows it while a person may be typing, nothing takes focus from a text field, and one press sends one answer.
- An action that cannot be undone takes a deliberate press: typed confirmation or a held button.
- "Always allow" is never offered for high risk.
- Every status has a word or an icon with a name. Colour alone says nothing.
- Red means failed, refused or permanent. Amber means a person is being waited for, and nothing else. Blue marks the main action, what is selected and what is running. Everything else is neutral.
- Stopping an agent is always one gesture away while it works.

## Read when you need it

| Topic | File |
|---|---|
| Installing, stylesheets, frameworks, live events | [references/setup.md](references/setup.md) |
| Approvals, risk, undo, permissions | [references/approvals.md](references/approvals.md) |
| Runs, tool calls, waiting, failure, handoff | [references/runs.md](references/runs.md) |
| Layout, surfaces, type, colour | [references/layout.md](references/layout.md) |
| Motion | [references/motion.md](references/motion.md) |
| Words on the screen | [references/writing.md](references/writing.md) |
