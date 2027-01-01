# Layout and colour

## Surfaces

- One surface per idea. Divide it inside with hairlines and space, not with cards inside cards.
- `.cr-window` frames an app, `.cr-surface` is a tile inside it, `.cr-glass` floats above, `.cr-popover` is for menus. Surfaces are solid and divided by hairlines. Do not put a card inside a card.

## Hierarchy

- One title per surface that states the answer, and one line under it in muted text with the facts behind it.
- Use weight and space before size, and size before colour. Two weights on a surface are enough: regular and semibold.
- Numbers that change use `font-variant-numeric: tabular-nums`.
- Commands, paths and ids are monospaced. Nothing else is.
- Avoid a grid of equal cards. Give what needs a decision the most room, and let the rest be smaller.

## Colour

Use the semantic variables, never raw values:

| For | Variable |
|---|---|
| Text | `--cr-color-text-default`, `-secondary`, `-muted` |
| The one main action | `--cr-color-accent-bg` with `--cr-color-accent-fg` |
| Waiting on a person | `--cr-color-signal-bg` with `-fg`, or `--cr-color-signal-subtle` with `-line` and `-text` |
| Strong neutral fills | `--cr-color-ink-bg` with `--cr-color-ink-fg` |
| Failed, refused, permanent | `--cr-color-danger-text`, `--cr-color-danger-bg` |
| Quiet fills | `--cr-color-bg-subtle`, `--cr-color-ink-subtle` |
| Lines | `--cr-color-border-default`, `-strong` |

There is no green. Success is neutral with a check mark, so that red keeps its meaning. No gradients on text or buttons.

## Small screens

Approvals are answered from phones. Below about 640 pixels, stack columns, keep the action and its buttons on one screen, and keep targets at least 44 pixels high. Use container queries, because blocks sit in columns of any width.
