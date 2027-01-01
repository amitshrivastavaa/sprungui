// What to say about a prop that means the same in every component, so that its comment need not be written each time.
// A comment in the source always wins. Used for the props tables of the site (apps/site/scripts/extract-props.mjs) and
// for the hints an editor shows (scripts/editor-hints.mjs).

const lower = (s) => s[0].toLowerCase() + s.slice(1);

const same = {
  className: 'A class of your own, added to its root element.',
  style: 'Inline styles for its root element.',
  headingLevel: 'The level of its heading, so that it fits the outline of your page.',
  locale: 'The language for numbers and dates, such as `de` or `en-GB`.',
  placeholder: 'Shown while there is nothing in it.',
  disabled: 'Turns it off: it can be seen, but not used.',
  alt: 'Describes the picture for people who cannot see it.',
  // Radix, in menus, dialogs, tabs and the like.
  asChild: 'Uses the element inside it instead of one of its own, such as your `Button`.',
  modal: 'Whether the rest of the page is out of reach while it is open.',
  dir: 'Reading direction. Taken from the page when left out.',
  align: 'How it lines up with what opened it.',
  alignOffset: 'Moves it along the edge it is lined up with, in pixels.',
  sideOffset: 'Distance from what opened it, in pixels.',
  arrowPadding: 'How far an arrow stays from its corners, in pixels.',
  avoidCollisions: 'Moves it to the other side when it would leave the screen.',
  collisionBoundary: 'The element it has to stay inside, when that is not the screen.',
  collisionPadding: 'Distance it keeps from the edge of the screen, in pixels.',
  sticky: 'Whether it stays in view while what opened it scrolls away.',
  hideWhenDetached: 'Hides it when what opened it has scrolled out of view.',
  onEscapeKeyDown: 'Called when Escape is pressed. `event.preventDefault()` keeps it open.',
  onPointerDownOutside: 'Called on a press outside it. `event.preventDefault()` keeps it open.',
  onFocusOutside: 'Called when focus moves outside it. `event.preventDefault()` keeps it open.',
  onInteractOutside: 'Called on a press or focus outside it. `event.preventDefault()` keeps it open.',
  textValue: 'The text that typing on the keyboard finds it by, when its content is more than text.',
};

/** What `name` means, where `siblings` are the names of the other props of the component. */
export function propDoc(name, siblings, type = '') {
  const has = (n) => siblings.includes(n);
  if (Object.hasOwn(same, name)) return same[name];
  if (name === 'height' && type === 'number') return 'Height in pixels.';
  if (name === 'size' && /'sm'|"sm"/.test(type)) return '`sm` is for a tight row; `md` is the usual size.';
  // open and onOpenChange, value and onValueChange, view and onViewChange.
  const change = /^on([A-Z]\w*)Change$/.exec(name);
  if (change) return `Called with the new \`${lower(change[1])}\` when it changes.`;
  const start = /^default([A-Z]\w*)$/.exec(name);
  if (start) return has(lower(start[1])) ? `Its first \`${lower(start[1])}\`, when it keeps track by itself. To set it from outside, use \`${lower(start[1])}\`.` : '';
  const capital = name[0].toUpperCase() + name.slice(1);
  if (has(`on${capital}Change`) && has(`default${capital}`)) return `Set it from outside, and change it in \`on${capital}Change\`. To let it keep track by itself, use \`default${capital}\`.`;
  if (has(`on${capital}Change`)) return `Set it from outside, and change it in \`on${capital}Change\`.`;
  return '';
}
