# @sprungui/react

## 0.8.0

Everything new since 0.6.0. There is no 0.7.0.

### A new name

Creance is now Sprung UI. The packages are `@sprungui/react` and `@sprungui/tokens`; they were `@creance-ui/react` and `@creance-ui/tokens` before, and those get no new versions. Install the new ones, remove the old ones, and replace `@creance-ui/` with `@sprungui/` in your imports. Class names (`cr-`) and CSS variables (`--cr-`) stay as they are. The notes of older versions below use the new names too.

### New components

- **Forms:** `DateField`, `DateRangeField`, `TimeField`, `PhoneField`, `EmojiPicker`, `TextEditor`, `CodeInput`, `AmountPad` and `Stepper`. The date, time and phone fields keep what people type, and say in words what can't be right (`messages`).
- **Navigation and overlays:** `TabBar`, `DrillMenu`, `Tour` and `Popover`.
- **Layout:** `Grid` with `GridItem`, `Stack`, `ResizablePanels` with `ResizablePanel`, and `Carousel`. Grid and Stack give even space and equal columns that fold by the room they have.
- **Agents:** `AgentTerminal`.
- **Motion:** `RollingNumber` and `StreamText`.
- `CompareSlider`: two pictures under one edge that you drag.
- `OverlayFrame`: dialogs, sheets, menus, tooltips and toasts opened inside it stay in its box.

### Check these when you upgrade

- **A new look.** Solid surfaces with hairline edges replace frosted glass; the `--cr-glass-*` tokens remain, at full opacity. Controls are 36 and 30 px high instead of 44 and 36, and stay large on touch screens. Text fields, check boxes and `PromptInput` have an edge of 1px instead of 1.5px. The radius tokens `md` to `2xl` went up by 2 to 4 pixels.
- **The primary button** is an ink pill with a disc that opens to fill it. `--cr-color-accent-bg` now colours the disc; set `--cr-color-button-bg` and `--cr-color-button-fg` for the button itself.
- **`ApprovalPrompt`** ignores its shortcut keys in the first 600 ms and in the middle of a word, answers once for a double click, and has no key for allowing a high-risk action. If your tests press `A` or `D` as soon as it renders, wait 600 ms or click the button.
- **`RunStatus`** and the `status` of `AgentRunLayout` gain `'stopped'`. If you map every status in TypeScript, add it.
- **Runs:** a retry must have a higher `attempt` than the call it repeats, and each run needs its own `runId`.

### Changes

- `LinkProvider` sends every link in the components through your app's router: `<LinkProvider component={Link}>`.
- Load only the styles you use: `import { Button } from '@sprungui/react/components/Button'` brings the styles of Button along, so `styles.css` can stay out.
- Point at a component in your editor and it says what it is for, with a link to its page.
- Every component works by keyboard, with a screen reader and with less motion. The focus no longer drops to the top of the page when the button you pressed goes away, and results such as "no matches" are read out.
- Components move when something changes, on the `--cr-motion-duration-*` tokens, and hold still under `prefers-reduced-motion`. One highlight travels between the choices in tabs, menus, lists and calendars.
- `Button` takes a `status` and shows what became of the press; with `href` it is a link. `Navbar` takes a `menu` for narrow windows. `Sidebar` takes groups that fold, and items take a count or a `tag`. `CommandTrigger` belongs to `CommandMenu`. `Avatar` and `Entity` take a picture.
- `Sidebar`: an item can have `items`, the pages of that place, which show while the person is there. `size="lg"` is a few large words, for an app with a handful of places.
- `Video` has chapters, speeds, keys and its own captions. `Code` colours a block and takes a `title`, `lineNumbers` and `marks`; `plain` leaves the colours out. `Snippet` takes the same command for several tools. `JsonView` shows the path to a line, and values light up when they change.
- `Skeleton` around content takes the shape of that content while it is `loading`. `Feedback` can ask for `reasons`, the dots in `Pagination` open to a field for a page number, and `Footer` takes a `wordmark`.
- Toasts take a `description` and lie on one pile that fans out under the mouse. `MenuItem` and `ContextMenuItem` take an `icon`. `ProgressBar` without a value no longer stands empty for part of its way.
- `Calendar` can show two months (`months`) and tells the days of a range while it is drawn (`onDraftChange`). `Scroller` runs on without a hitch when it is thrown.
- Spacing in the everyday components follows `--cr-space-*`, so a theme can make them tighter or roomier. A theme with a pale accent can set `--cr-switch-tick` to a dark tick.
- `Select` has the same menu everywhere, and can be searched when it is long. Underneath it is still a native select.
- The event model covers plans, questions, checkpoints, permissions, turns, terminal commands, tool servers, hooks and stopping a run. New selectors: `openRequests`, `checkpointItems`, `permissionItems`, `toolServers`, `hookedCall` and `stepMarks`. A second scenario, `seedStaging`, shows it.
- A run survives repeated, late and conflicting events, so a stream can be replayed after a reconnect. What nobody answered moves to `unanswered` when a run ends.
- `FleetSky` draws each agent as a dot in the colour of its status, and stops completely when it is out of view.

### Repairs

- Charts and lists take data that is still loading, a single point and a total of 0, and no longer make a phone's page scroll sideways.
- Charts do less work on each frame, so they stay smooth on slow phones.
- On React 18, rendering on a server no longer fills its log with warnings about `useLayoutEffect`.
- Server rendering: `Calendar`, `RelativeTimeCard` and `Banner` hydrate cleanly when the server and the person use different languages or storage.
- `CopyButton` works on pages without https, and says "Couldn't copy" when the browser refuses.
- Enter no longer picks an option while a Japanese, Chinese or Korean word is being written.
- Text fields have 16px letters on touch screens, so an iPhone no longer zooms the page.
- On React 18, what is hidden can no longer be reached with the Tab key.
- `Dialog`, `Sheet`, `Menu` and `Tooltip` inside an `OverlayFrame` stay open while someone uses the page around the frame. A disabled `Combobox` or `MultiSelect` never shows its list, and a `Tooltip` without content shows nothing.
- `Button`, `Input`, `ProgressBar`, `LoadingDots`, `LoadMoreButton` and `Table` face the right way on every page with `dir="rtl"`, with or without a language.
- Moving components keep going or stop correctly when a busy browser reports several scroll positions at once.

## 0.6.0

### Patch Changes

- 5f1989a: StatusBadge, RelativeTimeCard, NeedsYouInbox and Calendar read the current time after they mount instead of while rendering, so they prerender in Next.js 16 with `cacheComponents` (its default for new apps) and no longer risk a hydration mismatch. Until mounted, an open-ended StatusBadge and the inbox's "waiting" time are left out, RelativeTimeCard shows the exact UTC time, and a Calendar with no value, `defaultMonth` or `today` waits to draw its month.
- 11a061f: StatusBadge keeps counting while waiting for a person, instead of showing the time it first appeared. ToolCallCard and AgentRunLayout keep a long input or output line inside the card, where it scrolls, instead of widening the page.

## 0.5.0

### Minor Changes

- e547c41: `Chat`, an organism that is a whole conversation in one component. Give it a list of messages and an `onSend`; it renders each turn with its reasoning and sources, starting suggestions, and the prompt input, follows new messages, turns Send into Stop while the agent works, and announces each finished reply once. Anything passed as children, such as an `ApprovalPrompt`, appears after the last message.

### Patch Changes

- 52c6645: AppShell's "Skip to content" link no longer shows above the shell when the shell is not at the top of the page. It was moved out of view rather than hidden, so it was only off-screen in a full-height app. It is now clipped until it has focus.

## 0.4.0

### Minor Changes

- 120ea54: App shell. Molecules: `Navbar` (a glass pill or flush bar; on a narrow bar the links move into a menu), `Sidebar` (grouped links with icons and counts, collapsing to icons that keep their names), `Steps` (horizontal or vertical, with done, current, upcoming and error states that are also spoken) and `Footer` (full, or one line). Template: `AppShell`, which arranges a sidebar, header, content and optional aside, starts with a skip link, and moves the sidebar into a sheet when it is narrow.
  
  All five respond to the width they are given, not the window, using container queries.
- 02e72b8: Charts. An atom, `Sparkline` (line, area or bars), and five molecules: `StatCard` (a number, a trend chip whose direction is also read out, and room for a sparkline), `LineChart` (a solid main series with a soft fill and dashed comparisons; point at it or use the arrow keys to read each point), `BarChart` (single with one bar picked out, or stacked), `DonutChart` (with each slice's value and share in the legend) and `BarList` (a ranking).
  
  They are hand-built in SVG and HTML with no charting dependency. Series are ink and grey, differing in lightness and line style, with red for failure. Every chart carries its data as a visually hidden table. The set is meant for two or three series or five slices; beyond that, use a charting library.
- 730a9ee: Conversation. Seven molecules for talking with an agent: `Message` (yours in a tile on the right, the agent's as plain text under its name, with pending and streaming states), `MessageList` (follows new messages until you scroll up, then offers "Jump to latest"), `PromptInput` (Enter sends, Shift+Enter starts a new line, Send becomes Stop while the agent works, files attach as chips), `Reasoning` (the thinking, folded behind how long it took), `Sources` with `Citation` markers, `Suggestions` and `ModelPicker`.
  
  `Message` takes whatever you render, so markdown is yours to parse. Existing components such as `ApprovalPrompt` and `ToolCallHeader` can sit inside a conversation.

## 0.3.0

### Minor Changes

- 73fbadb: Agent controls. Organisms: `KillSwitch` (hold to stop, by pointer or keyboard; `compact` for headers), `QuestionCard`, `PlanEditor` (reorder with Alt+arrows, edit, remove, add, announced), `CheckpointRewind` (see what a rewind undoes before confirming) and `PermissionLedger` (standing grants, revoke with undo). Molecule: `ConfidenceMeter`, a range in words with reasons, full or compact.
- bffccc4: Core controls. Atoms: `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Separator`, `Skeleton`, all native elements styled as glass. Molecules: `Field` (label, hint and error wired to any control), `RadioGroup`, `Tabs`, `Menu`, `Dialog`, `Toast` with `toast()` and `<Toaster />`, `Alert` and `Card`. Tabs, Menu, Dialog and Toast are built on Radix.
  
  The package now ships one module per source file, so bundlers drop components an app does not import. Importing only `ApprovalPrompt` costs 1.87 kB of Sprung UI code, minified and brotlied.
  
  Fix: under `prefers-reduced-motion`, `FleetSky` drew once and could be left blank after its first resize; it also ignored agent status changes and theme switches. It now redraws on resize, on theme change and when agents change.
- 4e7c3b7: Overlays and data display. Atoms: `StatusDot`, `LoadingDots`, `Gauge`, `MiddleTruncate`. Molecules: `Sheet`, `DestructiveActionModal`, `ContextCard`, `RelativeTimeCard`, `Table` (sorting, selection with Shift-click ranges, bulk actions), `FileTree`, `JsonView`, `Snippet`, `Entity`, `Description` and `EmptyState`. Sheet, DestructiveActionModal and ContextCard use Radix Dialog and Popover; Table and FileTree are hand-built.
- 62b9417: Feedback and media. Atom: `ErrorMessage`. Molecules: `Banner` (neutral, ink or danger, dismissals remembered with `storageKey`), `ProjectBanner`, `ErrorCard`, `BrowserFrame`, `PhoneFrame` and `Video` (glass controls, starts muted, captions on, never autoplays).
- 30bf3e5: New visual language: frosted glass, neutral greys and one blue, in light and dark themes. Blue is for the one action that answers a request; ink (near-black in light, off-white in dark) marks what needs you and what is selected; red is only for failure and refusal. Titles and the interface use the system face (SF Pro on Apple devices, Inter elsewhere), commands SF Mono or JetBrains Mono. Buttons are glass capsules, 44px by default.
  
  Four public glass layers: `.cr-window`, `.cr-surface` (tile), `.cr-glass` (sheet) and `.cr-popover`. All turn solid with no blur under `prefers-reduced-transparency`, `prefers-contrast: more` or `data-transparency="reduce"`.
  
  New `FleetSky` organism and `skyAgent(run)` selector: your agents as birds on lines back to you; an agent that needs you flies back on a taut line. Name tags are real buttons, arrivals are announced, and nothing moves under `prefers-reduced-motion`.
  
  Token changes in `sprungui-tokens` (breaking for anyone reading these variables directly):
  
  - The `slate` primitive palette is now `gray`; new `blue` primitives; `red` gains `300`, `400` and `500`.
  - `--cr-glass-opacity` and `--cr-glass-filter` are replaced by per-layer tokens: `--cr-glass-opacity-{window,tile,sheet,popover,control}` and `--cr-glass-filter-{window,sheet}`.
  - `--cr-color-accent-*` is now blue (the primary action). The previous ink accent is `--cr-color-ink-*`.
  - New: `--cr-color-glass-{window,tile,sheet,popover,control,edge,highlight}`, `--cr-color-text-secondary`, `--cr-color-danger-text`, `--cr-control-height-{md,sm}`, `--cr-radius-2xl`, `--cr-shadow-sheet`, `--cr-shadow-accent`, `--cr-font-size-4xl`, `--cr-font-weight-bold`.
- e415e17: Inputs. Atom: `Toggle`. Molecules: `ClearableInput`, `SearchInput`, `Combobox`, `MultiSelect`, `Calendar` (single or range), `Slider` (single, range or stepped), `ToggleGroup`, `Choicebox`, `CopyButton`, `TextWithCopy`, `SplitButton`, `LoadMoreButton`, `ShowMore`, `Feedback` and `ThemeSwitcher`. Combobox, MultiSelect and Calendar are hand-built to the ARIA patterns; Slider and ToggleGroup use Radix.
- 807a54a: Navigation. Molecules: `Breadcrumbs`, `Pagination` (numbered or compact), `CommandMenu` (⌘K or Ctrl+K, grouped, filtered by label and keywords), `ContextMenu`, `DotsMenu`, `Scroller` and `Collapse`. ContextMenu and Collapse use Radix; CommandMenu uses Radix Dialog with the Combobox keyboard model.
- 3c40f9b: Next.js App Router support. The 51 modules that use state, effects, Radix or their own event handlers now start with `"use client"`, so they can be imported directly into a server component; the other 54, including Button, Input, Badge, Alert and the event reducer, stay free of client-only code. A new `apps/next` app renders all 90 components with Next.js 16, and a Playwright suite checks that the server sends them, that they hydrate without errors and that they respond.
  
  The unit tests now also run on React 18 in CI, the oldest version the peer dependency allows.

### Patch Changes

- 11455a9: SearchInput no longer shows two clear buttons in Chrome and Safari. The browser's own clear button for search fields is hidden inside ClearableInput, which already has one.

## 0.2.0

### Minor Changes

- `ApprovalPrompt`: new `onAllow` prop replaces `onApprove`, matching the **Allow once** / **Always allow** buttons. `onApprove` is deprecated: it keeps working, logs a one-time warning in development, and will be removed in 1.0. Migrate by renaming the prop, or run `npx sprungui-codemod-on-allow src`. See [docs/MIGRATIONS.md](../../docs/MIGRATIONS.md#020-approvalprompt-onapprove--onallow).
  
  `ToolCallCard`: new `previousAttempts` prop, so a call that succeeded on retry still shows why earlier attempts failed.

## 0.1.0

### Minor Changes

- First release. `sprungui-tokens` ships the colour, spacing, type, radius and motion tokens as CSS custom properties (light and dark) and a typed JS export. `sprungui` ships 9 atoms, 6 molecules, 6 organisms (ApprovalPrompt, ToolCallCard, RunTimeline, DiffReview, NeedsYouInbox, AgentHandoffBanner) and the AgentRunLayout template, plus the typed event model, `useAgentRun`, selectors, and `sprungui/simulator`.
