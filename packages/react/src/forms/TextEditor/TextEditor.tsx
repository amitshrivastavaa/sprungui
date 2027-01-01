'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import type { FieldControlProps } from '../../internal/form.segments';
import { CheckIcon, CrossIcon } from '../../internal/icons';
import { inert } from '../../internal/inert';
import { duration, pull } from '../../internal/motion';
import { cleanHtml, fromMarkdown, looksLikeLink, safeLink } from '../../internal/richText';
import { textHistory } from '../../internal/textHistory';
import { useEscape } from '../../internal/useEscape';
import { useGlide } from '../../internal/useGlide';
import { useLayoutEffect } from '../../internal/useLayoutEffect';
import '../../atoms/Input/Input.css';
import './TextEditor.css';

const english = {
  toolbar: 'Formatting',
  heading: 'Heading',
  subheading: 'Subheading',
  bold: 'Bold',
  italic: 'Italic',
  strike: 'Strikethrough',
  code: 'Code',
  bullets: 'Bulleted list',
  numbers: 'Numbered list',
  quote: 'Quote',
  divider: 'Divider',
  text: 'Text',
  blocks: 'Turn into',
  none: 'Nothing by that name',
  link: 'Link',
  address: 'Address of the link',
  /** For something typed there that is none. */
  notAddress: 'Not an address',
  apply: 'Set link',
  remove: 'Remove link',
  cancel: 'Cancel',
};

export type TextEditorTool = 'heading' | 'subheading' | 'bold' | 'italic' | 'strike' | 'code' | 'bullets' | 'numbers' | 'quote' | 'divider' | 'link';

export interface TextEditorProps extends FieldControlProps {
  /** Simple HTML: p, h2, h3, ul, ol, li, blockquote, strong, em, s, u, code, a and br. Everything else is taken out. */
  value?: string;
  defaultValue?: string;
  /** Empty is "". Clean the HTML on your server too before you show it to others. */
  onValueChange?: (html: string) => void;
  placeholder?: string;
  /** `bar` keeps the buttons under the text. `float` shows them over the words you select, for a plain page to write on. Default `bar`. */
  toolbar?: 'bar' | 'float';
  /** Without a frame, to lie on a page of its own. */
  plain?: boolean;
  /** Which buttons, in this order. Default is all of them. */
  tools?: TextEditorTool[];
  /** Pixels before it grows. Default 120. */
  minHeight?: number;
  /** Pixels before it scrolls. */
  maxHeight?: number;
  /** Beside the buttons, such as a Send button. */
  actions?: ReactNode;
  /** Your own words, for another language. */
  labels?: Partial<typeof english>;
  className?: string;
}

const all: TextEditorTool[] = ['heading', 'subheading', 'bold', 'italic', 'strike', 'code', 'bullets', 'numbers', 'quote', 'link'];

const icons: Record<TextEditorTool, ReactNode> = {
  heading: <path d="M4 5v14M13 5v14M4 12h9M17 10.500l3-1.500v10" />,
  subheading: <path d="M4 5v14M13 5v14M4 12h9M17 11a2 2 0 1 1 3.500 1.500L17 19h4" />,
  bold: <path d="M7 5h6a3.500 3.500 0 0 1 0 7H7zM7 12h7a3.500 3.500 0 0 1 0 7H7z" />,
  italic: <path d="M10 5h8M6 19h8M14.500 5l-5 14" />,
  strike: <path d="M4 12h16M17 7.500C16.500 5.500 14.500 5 12 5c-3 0-5 1.200-5 3.500 0 1.500 1 2.700 3 3.500M7 16c.5 2.200 2.500 3 5 3 3 0 5-1.200 5-3.500 0-.6-.1-1.100-.4-1.500" />,
  code: <path d="M8.500 7L4 12l4.500 5M15.500 7l4.500 5-4.500 5" />,
  divider: <path d="M4 12h16M8 6h8M8 18h8" />,
  bullets: <path d="M9 6h11M9 12h11M9 18h11M4.500 6v.01M4.500 12v.01M4.500 18v.01" />,
  numbers: <path d="M10 6h10M10 12h10M10 18h10M4 4.500l1.500-.8V9M3.800 15.500a1.300 1.300 0 0 1 2.400.6c0 .9-2.400 2-2.400 3.200h2.600" />,
  quote: <path d="M5 5v14M10 7h10M10 12h10M10 17h6" />,
  link: <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500" />,
};
const commands: Partial<Record<TextEditorTool, string>> = { bold: 'bold', italic: 'italic', strike: 'strikeThrough', bullets: 'insertUnorderedList', numbers: 'insertOrderedList' };
const tags: Partial<Record<TextEditorTool, string>> = { heading: 'h2', subheading: 'h3', quote: 'blockquote' };
/** What people type at the start of a line, and what it turns into with the next space. */
const shortcuts: Record<string, TextEditorTool> = { '#': 'heading', '##': 'subheading', '-': 'bullets', '*': 'bullets', '1.': 'numbers', '>': 'quote' };
/** What a slash at the start of a word offers. */
const menu: (TextEditorTool | 'text')[] = ['text', 'heading', 'subheading', 'bullets', 'numbers', 'quote', 'divider'];
/** Words between two of these become bold and so on as the last one is typed: the whole of it, then the words. */
const marks: [RegExp, TextEditorTool][] = [
  [/(\*\*([^*\s](?:[^*]*[^*\s])?)\*\*)$/, 'bold'],
  [/(?:^|[^*\w])(\*([^*\s](?:[^*]*[^*\s])?)\*)$/, 'italic'],
  [/(?:^|\W)(_([^_\s](?:[^_]*[^_\s])?)_)$/, 'italic'],
  [/(~~([^~\s](?:[^~]*[^~\s])?)~~)$/, 'strike'],
  [/(`([^`]+)`)$/, 'code'],
];
/** What those words go into. */
const marked: Partial<Record<TextEditorTool, string>> = { bold: 'strong', italic: 'em', strike: 's', code: 'code' };

/** The browser's own editing commands: old, but in every browser, and they keep undo working. */
const command = (name: string, value?: string) => document.execCommand?.(name, false, value);

/** Chrome puts a list inside the paragraph it was made from. It takes its place, and the caret stays where it was. */
function untangle(root: HTMLElement) {
  const wrong = [...root.querySelectorAll('p')].filter((p) => p.querySelector('ul, ol, blockquote, p, h2, h3, hr'));
  if (!wrong.length) return;
  const selection = getSelection();
  const at = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : undefined;
  const { startContainer: a, startOffset: ao, endContainer: b, endOffset: bo } = at ?? {};
  wrong.forEach((p) => p.replaceWith(...p.childNodes));
  if (!selection || !a || !b || !root.contains(a) || !root.contains(b)) return;
  selection.setBaseAndExtent(a, ao!, b, bo!);
}

/** The block of the text that the caret is in. */
function blockAt(root: HTMLElement): HTMLElement | null {
  const node = getSelection()?.anchorNode;
  if (!node || !root.contains(node) || node === root) return null;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  const block = el?.closest<HTMLElement>('p, h2, h3, li, blockquote, div');
  return block && root.contains(block) && block !== root ? block : null;
}

const isBare = (root: HTMLElement) => !root.textContent && !root.querySelector('li, hr');

/** A blank page again: no list and no bold left over from what was there. */
function reset(root: HTMLElement, styled: boolean) {
  const list = root.querySelector('ul, ol');
  if (list) command(list.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
  command('formatBlock', '<p>');
  // Safari goes on in the style of the last letter that was deleted, so it gets a plain one to delete.
  const safari = styled && navigator.vendor.startsWith('Apple');
  if (safari) {
    command('insertText', '\u00a0');
    if (selectBack(1)) command('removeFormat');
  }
  for (const name of ['bold', 'italic', 'strikeThrough', 'underline']) if (document.queryCommandState?.(name)) command(name);
  if (safari) command('delete');
  untangle(root);
  // Safari leaves the line break of the old text behind.
  if (root.querySelector('p')) for (const child of [...root.children]) if (child.nodeName === 'BR') child.remove();
}

/** Selects the last `length` letters before the caret, or before the `skip` letters there. */
function selectBack(length: number, skip = 0) {
  const selection = getSelection();
  const { anchorNode: node, anchorOffset: at } = selection ?? {};
  if (!selection || node?.nodeType !== 3 || at === undefined || at < length + skip) return false;
  selection.setBaseAndExtent(node, at - skip - length, node, at - skip);
  return true;
}

/** What stands before the caret in the same piece of text. */
function before() {
  const selection = getSelection();
  return selection?.isCollapsed && selection.anchorNode?.nodeType === 3 ? selection.anchorNode.nodeValue!.slice(0, selection.anchorOffset) : '';
}

/** Where a menu for the words of `range` goes: under them, or over them near the end of the window. */
function beside(range: Range) {
  const { left, top, bottom } = range.getBoundingClientRect();
  const up = innerHeight - bottom < 310 && top > 310;
  return { x: Math.max(8, Math.min(left - 6, document.documentElement.clientWidth - 228)), y: up ? innerHeight - top + 6 : bottom + 6, up };
}

/** Above everything, so that no panel around the editor cuts it off. */
const raise = (el: HTMLElement | null) => {
  if (el?.showPopover && !el.matches(':popover-open')) el.showPopover();
};

function textBefore(block: Element, selection: Selection) {
  const range = document.createRange();
  range.selectNodeContents(block);
  range.setEnd(selection.anchorNode!, selection.anchorOffset);
  return range.toString();
}

const Icon = ({ of }: { of: TextEditorTool | 'text' }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {of === 'text' ? <path d="M5 6h14M12 6v13M9 19h6" /> : icons[of]}
  </svg>
);

/**
 * Formatted text for comments, notes and messages. It understands what people type in other editors: "# " and "- " at the
 * start of a line, **bold** and `code` in it, and "/" for a menu. Pasted text comes in clean. Works inside `Field`.
 */
export function TextEditor({ value, defaultValue = '', onValueChange, placeholder, toolbar = 'bar', plain = false, tools = all, minHeight = 120, maxHeight, actions, labels, className, id: asked, disabled, ...aria }: TextEditorProps) {
  const say = { ...english, ...labels };
  const auto = useId();
  const id = asked ?? auto;
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const options = useGlide<HTMLUListElement>('[data-active]', undefined, 0.6);
  const menuRef = useCallback(
    (el: HTMLUListElement | null) => {
      raise(el);
      options(el);
    },
    [options],
  );
  /** The HTML that was last told or shown. */
  const told = useRef<string>(undefined);
  const [on, setOn] = useState<Partial<Record<TextEditorTool, boolean>>>({});
  const [empty, setEmpty] = useState(!(value ?? defaultValue));
  const [linking, setLinking] = useState<string>();
  /** What was typed for a link is no address. */
  const [wrong, setWrong] = useState(false);
  /** Escape in a list: the next Tab goes on to the next field, and doesn't indent. */
  const leaving = useRef(false);
  const range = useRef<Range>(undefined);
  const [stop, setStop] = useState(0);
  const [slash, setSlash] = useState<{ x: number; y: number; up: boolean; range: Range; query: string }>();
  const [active, setActive] = useState(0);
  /** A slash menu that was closed with Escape stays closed for that slash. */
  const dismissed = useRef(false);
  /** Where the selected words are, for the buttons that float over them. */
  const [over, setOver] = useState<{ left: number; right: number; top: number; bottom: number }>();
  const pressed = useRef(false);
  /** Everything was selected when it was deleted, so nothing of its look should stay. */
  const wiped = useRef<'plain' | 'styled'>(undefined);
  /** The space behind marked words was put there, so what the writer types takes its place. */
  const padded = useRef(false);
  const [history] = useState(textHistory);
  /** A change of several commands is on its way, which counts as one. */
  const busy = useRef(false);
  /** One step back or forth. */
  const turn = useRef<(by: 1 | -1) => void>(undefined);

  // React must not touch what is typed into, so the text goes in by hand, and only when it comes from outside.
  useLayoutEffect(() => {
    const el = root.current;
    const next = value ?? (told.current === undefined ? defaultValue : undefined);
    if (!el || next === undefined || next === told.current) return;
    told.current = next;
    el.innerHTML = cleanHtml(next);
    history.begin(el);
    setEmpty(isBare(el));
  }, [value, defaultValue, history]);

  // The label of a Field points to the text, which isn't a form control, so it is linked by hand.
  useEffect(() => {
    const el = root.current;
    const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`);
    if (!el || !label) return;
    label.id ||= `${id}-label`;
    if (!aria['aria-label']) el.setAttribute('aria-labelledby', label.id);
    const focus = () => el.focus();
    label.addEventListener('click', focus);
    return () => label.removeEventListener('click', focus);
  }, [id, aria]);

  const float = toolbar === 'float';
  const look = useCallback(() => {
    const el = root.current;
    const selection = getSelection();
    const node = selection?.anchorNode;
    if (!el || !node || !el.contains(node)) {
      // Not while the focus is in the buttons or in the field for a link.
      if (!box.current?.contains(document.activeElement)) setOver(undefined);
      return;
    }
    const near = node instanceof HTMLElement ? node : node.parentElement;
    const inside = (selector: string) => !!near?.closest(selector) && el.contains(near.closest(selector)) && near.closest(selector) !== el;
    const state = (name: string) => {
      try {
        return !!document.queryCommandState?.(name);
      } catch {
        return false;
      }
    };
    setOn({
      heading: inside('h2'),
      subheading: inside('h3'),
      // A heading is bold already, which is not a choice of the writer.
      bold: inside('strong, b') || (state('bold') && !inside('h2, h3')),
      italic: state('italic'),
      strike: state('strikeThrough'),
      code: inside('code'),
      bullets: near?.closest('ul, ol')?.nodeName === 'UL' && inside('ul'),
      numbers: near?.closest('ul, ol')?.nodeName === 'OL' && inside('ol'),
      quote: inside('blockquote'),
      link: inside('a'),
    });
    if (!float || pressed.current) return;
    if (!selection.toString().trim() || !selection.rangeCount) {
      setOver(undefined);
      return;
    }
    const words = selection.getRangeAt(0).getBoundingClientRect();
    const text = el.getBoundingClientRect();
    // Scrolled out of sight, they take the buttons with them.
    if (words.bottom < text.top || words.top > text.bottom) setOver(undefined);
    else setOver({ left: words.left, right: words.right, top: Math.max(words.top, text.top), bottom: words.bottom });
  }, [float, setOver]);

  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) return;
      pressed.current = true;
      history.apart();
    };
    // The buttons come once the hand lets go, not while it is still choosing.
    // React's own onBeforeInput doesn't tell of deleting.
    const el = root.current;
    const ahead = (e: InputEvent) => {
      if (busy.current || !el) return;
      // From the menu of the browser, or a phone that was shaken.
      if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
        e.preventDefault();
        turn.current?.(e.inputType === 'historyUndo' ? -1 : 1);
        return;
      }
      history.before(el);
      if (!getSelection()?.isCollapsed) history.apart();
      const chosen = getSelection()?.toString().replace(/\s+/g, '');
      const all = !!chosen && chosen === el?.textContent?.replace(/\s+/g, '');
      wiped.current = all ? (el.querySelector('strong, b, em, i, s, strike, u, code') ? 'styled' : 'plain') : undefined;
    };
    const up = () => {
      if (!pressed.current) return;
      pressed.current = false;
      setTimeout(look);
    };
    el?.addEventListener('beforeinput', ahead);
    document.addEventListener('selectionchange', look);
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    return () => {
      el?.removeEventListener('beforeinput', ahead);
      document.removeEventListener('selectionchange', look);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
    };
  }, [look, history]);

  // The page or a panel may scroll under them.
  const floats = !!over || !!slash;
  useEffect(() => {
    if (!floats) return;
    const follow = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.getAttribute('role') === 'listbox') return;
      look();
      setSlash((now) => now && { ...now, ...beside(now.range) });
    };
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);
    return () => {
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [floats, look]);

  // Over the middle of the words, but never past the edges of the window. Under them where there is no room above.
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!el || !over) return;
    const width = el.offsetWidth;
    const middle = (over.left + over.right) / 2;
    // In line with the editor, if that is wide enough.
    const frame = box.current!.getBoundingClientRect();
    const [from, to] = frame.width > width ? [frame.left - 8, frame.right + 8] : [0, Infinity];
    const left = Math.max(8, from, Math.min(middle - width / 2, to - width, document.documentElement.clientWidth - width - 8));
    const above = over.top - el.offsetHeight - 10;
    // A finger's own menu lies above the words.
    const under = above < 8 || matchMedia?.('(pointer: coarse)').matches;
    el.dataset.side = under ? 'bottom' : 'top';
    el.style.setProperty('--cr-from', `${middle - left}px`);
    el.style.transform = `translate(${left}px, ${under ? over.bottom + 10 : above}px)`;
  }, [over, linking]);

  const tell = (kind = '') => {
    const el = root.current;
    if (!el) return;
    // Chrome and Safari write down how pasted words looked, which is for our styles to say.
    for (const styled of el.querySelectorAll('[style]')) styled.removeAttribute('style');
    if (kind !== 'turn') history.add(el, kind);
    const bare = isBare(el);
    setEmpty(bare);
    const html = bare ? '' : cleanHtml(el.innerHTML);
    if (html === told.current) return;
    told.current = html;
    onValueChange?.(html);
  };

  /** Runs commands that belong together. The browser reports each of them, which nobody needs to hear. */
  const whole = (run: () => void) => {
    const el = root.current;
    if (!el) return;
    if (busy.current) {
      run();
      return;
    }
    history.before(el);
    busy.current = true;
    try {
      run();
    } finally {
      busy.current = false;
    }
    untangle(el);
    tell();
  };

  useEffect(() => {
    turn.current = (by) => {
      const el = root.current;
      if (!el || disabled || !history.go(el, by)) return;
      padded.current = false;
      setSlash(undefined);
      tell('turn');
      look();
    };
  });

  /** Grows or shrinks a line from the size it had. */
  const resize = (from: number, top: number | undefined) => {
    const block = root.current && blockAt(root.current);
    const ms = block && typeof block.animate === 'function' ? duration(block) : 0;
    if (!block || !ms) return;
    const size = parseFloat(getComputedStyle(block).fontSize);
    const rise = top === undefined ? 0 : top - block.getBoundingClientRect().top;
    block.animate({ transform: [`translateY(${rise}px) scale(${from / size})`, 'none'] }, { duration: ms * 1.4, easing: pull });
  };

  const apply = (tool: TextEditorTool | 'text') => {
    const el = root.current;
    const selection = getSelection();
    if (!el || disabled || !selection) return;
    if (!el.contains(selection.anchorNode)) el.focus();
    const near = selection.anchorNode instanceof HTMLElement ? selection.anchorNode : selection.anchorNode?.parentElement;
    if (tool === 'link') {
      const link = near?.closest('a');
      range.current = selection.rangeCount ? selection.getRangeAt(0).cloneRange() : undefined;
      if (link) range.current?.selectNodeContents(link);
      setLinking(link?.getAttribute('href') ?? '');
      return;
    }
    whole(() => {
    command('styleWithCSS', 'false');
    command('defaultParagraphSeparator', 'p');
    const block = blockAt(el);
    const size = parseFloat(getComputedStyle(block ?? el).fontSize);
    const top = block?.getBoundingClientRect().top;
    const list = block?.closest('ul, ol');
    if (tool === 'code') {
      const code = near?.closest('code');
      if (code) {
        // Out of its box, as plain words.
        selection.selectAllChildren(code);
        const words = code.textContent ?? '';
        command('delete');
        command('insertText', words);
      } else if (!selection.isCollapsed) {
        const words = document.createElement('code');
        words.textContent = selection.toString();
        // Without a letter behind it, Chrome keeps the look and drops the `code`.
        command('insertHTML', `${words.outerHTML}\u00a0`);
        command('delete');
      }
    } else if (tool === 'divider') {
      const known = new Set(el.querySelectorAll('hr'));
      command('insertHorizontalRule');
      untangle(el);
      const rule = [...el.querySelectorAll('hr')].find((hr) => !known.has(hr));
      if (rule && !rule.nextElementSibling) {
        const next = document.createElement('p');
        next.append(document.createElement('br'));
        rule.after(next);
      }
      if (rule) selection.collapse(rule.nextElementSibling, 0);
      // The empty line it was made from has done its job.
      const spent = rule?.previousElementSibling;
      if (spent?.nodeName === 'P' && !spent.textContent) spent.remove();
    } else if (commands[tool as TextEditorTool]) command(commands[tool as TextEditorTool]!);
    else {
      // A list item can't be a heading, so it leaves the list first.
      if (list) command(list.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
      if (block?.closest('blockquote') && (tool === 'quote' || tool === 'text')) {
        command('outdent');
        const now = blockAt(el);
        if (!now || now.closest('blockquote')) command('formatBlock', '<p>');
      } else command('formatBlock', tool === 'text' || on[tool] ? '<p>' : `<${tags[tool]}>`);
    }
    untangle(el);
    if (!/^(bold|italic|strike|code|divider)$/.test(tool)) resize(size, top);
    });
    look();
  };

  // The focus is in the field for the link, so the words it is for stay marked.
  const asking = linking !== undefined;
  useEffect(() => {
    if (!asking || !range.current || typeof Highlight === 'undefined') return;
    CSS.highlights.set('cr-text-editor', new Highlight(range.current));
    return () => void CSS.highlights.delete('cr-text-editor');
  }, [asking]);

  const back = () => {
    const selection = getSelection();
    root.current?.focus();
    if (!range.current || !selection) return;
    selection.removeAllRanges();
    selection.addRange(range.current);
  };
  const setLink = (href: string) => {
    // It stays open until it is one, or empty, which takes the link away.
    if (href.trim() && !looksLikeLink(href)) {
      setWrong(true);
      box.current?.querySelector<HTMLInputElement>('.cr-text-editor__link > input')?.focus();
      return;
    }
    back();
    setLinking(undefined);
    const address = safeLink(href);
    whole(() => {
      if (!address) command('unlink');
      else if (range.current?.collapsed) {
        const a = document.createElement('a');
        a.href = address;
        a.textContent = href.trim();
        command('insertHTML', a.outerHTML);
      } else command('createLink', address);
    });
    look();
  };
  const cancelLink = () => {
    setWrong(false);
    setLinking(undefined);
    back();
  };

  const found = slash
    ? menu.filter((tool) => (tool === 'text' || tool === 'divider' || tools.includes(tool)) && say[tool].toLocaleLowerCase().split(/\s+/).some((word, i, all) => word.startsWith(slash.query) || (!i && all.join(' ').startsWith(slash.query))))
    : [];

  /** Opens, moves or closes the menu, by what stands before the caret. */
  const readSlash = () => {
    const el = root.current;
    const hit = /(?:^|\s)\/([\p{L}]{0,16})$/u.exec(before());
    const near = getSelection()?.anchorNode?.parentElement;
    if (!el || !hit || near?.closest('code')) {
      dismissed.current = false;
      setSlash(undefined);
      return;
    }
    if (dismissed.current) return;
    const selection = getSelection()!;
    const range = document.createRange();
    range.setStart(selection.anchorNode!, selection.anchorOffset - hit[1]!.length - 1);
    range.setEnd(selection.anchorNode!, selection.anchorOffset);
    setSlash({ ...beside(range), range, query: hit[1]!.toLocaleLowerCase() });
    setActive(0);
  };

  const pick = (tool: TextEditorTool | 'text') => {
    setSlash(undefined);
    whole(() => {
      if (slash && selectBack(slash.query.length + 1)) command('delete');
      apply(tool);
    });
  };

  /** **bold** and its like, once the last star is typed. */
  const readMarks = () => {
    const el = root.current;
    const selection = getSelection();
    if (!el || !selection || selection.anchorNode?.parentElement?.closest('code')) return;
    const text = before();
    for (const [mark, tool] of marks) {
      const hit = mark.exec(text);
      if (!hit || !tools.includes(tool)) continue;
      const words = document.createElement(marked[tool]!);
      words.textContent = hit[2]!;
      // What comes next is plain again. Only a letter that is there already makes sure of it in every browser.
      whole(() => {
        if (!selectBack(hit[1]!.length)) return;
        command('insertHTML', `${words.outerHTML}\u00a0`);
        padded.current = true;
      });
      return;
    }
  };

  const keyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const el = root.current;
    const selection = getSelection();
    if (!el || !selection) return;
    const key = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (key === 'z' || (key === 'y' && !e.metaKey))) {
      e.preventDefault();
      turn.current?.(key === 'y' || e.shiftKey ? 1 : -1);
      return;
    }
    if (/^(Arrow|Home|End|Page)/.test(e.key)) history.apart();
    if (slash && found.length) {
      const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (by) {
        e.preventDefault();
        setActive((active + by + found.length) % found.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        pick(found[active] ?? found[0]!);
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && tools.includes('link')) {
      e.preventDefault();
      apply('link');
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e' && tools.includes('code')) {
      e.preventDefault();
      apply('code');
      return;
    }
    if (padded.current && !/^(Shift|Control|Alt|Meta)$/.test(e.key)) {
      padded.current = false;
      if (e.key === ' ') {
        e.preventDefault();
        return;
      }
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && selectBack(1)) return;
    }
    const item = blockAt(el)?.closest('li');
    if (e.key === 'Escape') leaving.current = true;
    else if (e.key !== 'Tab' && e.key !== 'Shift') leaving.current = false;
    if (e.key === 'Tab' && item && el.contains(item) && !leaving.current) {
      // Under the item before it, or out again. Where neither can be, Tab goes on to the next field as ever.
      const inner = item.parentElement?.parentElement?.closest('ul, ol');
      const can = e.shiftKey ? inner && el.contains(inner) : item.previousElementSibling;
      if (can) {
        e.preventDefault();
        whole(() => command(e.shiftKey ? 'outdent' : 'indent'));
      }
      return;
    }
    const block = blockAt(el);
    if (!selection.isCollapsed || !selection.anchorNode) return;
    if (e.key === ' ') {
      const text = textBefore(block ?? el, selection);
      const tool = shortcuts[text];
      if (tool && tools.includes(tool) && block?.nodeName !== 'LI') {
        e.preventDefault();
        whole(() => {
          if (selectBack(text.length)) command('delete');
          apply(tool);
        });
        return;
      }
      const [, address, end] = /(?:^|\s)(https?:\/\/[^\s]*[^\s.,;:!?)])([.,;:!?)]*)$/.exec(before()) ?? [];
      if (address && tools.includes('link') && !selection.anchorNode.parentElement?.closest('a') && selectBack(address.length, end!.length)) {
        whole(() => {
          command('createLink', address);
          const last = getSelection();
          last?.collapseToEnd();
          // Behind the full stop or comma that is not part of it.
          for (let i = 0; i < end!.length; i++) last?.modify('move', 'forward', 'character');
        });
      }
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && textBefore(block ?? el, selection) === '---' && block?.nodeName !== 'LI') {
      e.preventDefault();
      whole(() => {
        if (selectBack(3)) command('delete');
        apply('divider');
      });
      return;
    }
    // Firefox writes the lines of a quote with breaks. Enter on an empty one leaves the quote there, too.
    const quote = block?.closest('blockquote');
    const { anchorNode: spot, anchorOffset: offset } = selection;
    if (e.key === 'Enter' && !e.shiftKey && quote && spot === quote && quote.childNodes[offset - 1]?.nodeName === 'BR' && !quote.childNodes[offset + 1]) {
      e.preventDefault();
      whole(() => {
        while (quote.lastChild?.nodeName === 'BR') quote.lastChild.remove();
        const next = document.createElement('p');
        next.append(document.createElement('br'));
        quote.after(next);
        selection.collapse(next, 0);
      });
      return;
    }
    // Backspace at the start of a heading or a quote makes it a paragraph again, and so does Enter in an empty quote.
    const special = block?.closest('h2, h3, blockquote');
    if (special && el.contains(special) && ((e.key === 'Backspace' && !textBefore(special, selection)) || (e.key === 'Enter' && !e.shiftKey && !block?.textContent))) {
      e.preventDefault();
      apply('text');
    }
  };

  const barKeys = (e: KeyboardEvent) => {
    const to = { ArrowRight: stop + 1, ArrowLeft: stop - 1, Home: 0, End: tools.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + tools.length) % tools.length;
    setStop(next);
    bar.current?.querySelectorAll('button')[next]?.focus();
  };

  // From the menu, the link or the floating buttons back to the text.
  useEscape(box, !!slash || asking || (float && !!over), () => {
    if (slash) {
      dismissed.current = true;
      setSlash(undefined);
    } else if (asking) cancelLink();
    else if (root.current?.contains(document.activeElement)) setOver(undefined);
    else root.current?.focus();
  });

  const buttons = (
    <div ref={bar} role="toolbar" aria-label={say.toolbar} aria-controls={id} className="cr-text-editor__tools" {...inert(asking)}>
      {tools.map((tool, i) => (
        <button
          key={tool}
          type="button"
          aria-label={say[tool]}
          title={say[tool]}
          aria-pressed={!!on[tool]}
          disabled={disabled}
          tabIndex={i === Math.min(stop, tools.length - 1) ? 0 : -1}
          onFocus={() => setStop(i)}
          onKeyDown={barKeys}
          // The text keeps the focus and its selection.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply(tool)}
        >
          <Icon of={tool} />
        </button>
      ))}
    </div>
  );

  const link = linking !== undefined && (
    <div className="cr-text-editor__link">
      <input
        // It was just asked for.
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        type="text"
        inputMode="url"
        autoCapitalize="none"
        spellCheck={false}
        aria-label={say.address}
        placeholder="example.com"
        value={linking}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? `${id}-wrong` : undefined}
        onChange={(e) => {
          setWrong(false);
          setLinking(e.currentTarget.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            // Not the form around it.
            e.preventDefault();
            setLink(linking);
          }
        }}
      />
      {wrong && (
        <span id={`${id}-wrong`} role="alert" className="cr-text-editor__wrong">
          {say.notAddress}
        </span>
      )}
      <button type="button" aria-label={linking ? say.apply : say.remove} title={linking ? say.apply : say.remove} onClick={() => setLink(linking)}>
        <CheckIcon />
      </button>
      <button type="button" aria-label={say.cancel} title={say.cancel} onClick={cancelLink}>
        <CrossIcon />
      </button>
    </div>
  );

  const optionId = (i: number) => `${id}-block-${i}`;

  return (
    <div
      ref={box}
      className={cx('cr-text-editor', !plain && 'cr-input', className)}
      data-toolbar={toolbar}
      // Chrome forgets :focus-within for a field that floats.
      data-asking={asking || undefined}
      data-disabled={disabled || undefined}
      aria-invalid={aria['aria-invalid']}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setSlash(undefined);
        setOver(undefined);
      }}
    >
      <div
        ref={root}
        id={id}
        role="textbox"
        aria-multiline="true"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-placeholder={placeholder}
        aria-controls={slash ? `${id}-blocks` : undefined}
        aria-activedescendant={slash && found.length ? optionId(active) : undefined}
        {...aria}
        className="cr-text-editor__text"
        contentEditable={!disabled}
        suppressContentEditableWarning
        data-empty={empty || undefined}
        data-placeholder={placeholder}
        style={{ minHeight, maxHeight }}
        onFocus={() => command('defaultParagraphSeparator', 'p')}
        onInput={(e) => {
          if (busy.current) return;
          const el = e.currentTarget;
          const { inputType, data } = e.nativeEvent as InputEvent;
          const deletes = !!inputType?.startsWith('delete');
          busy.current = true;
          if (wiped.current && deletes && !el.textContent) {
            const styled = wiped.current === 'styled';
            wiped.current = undefined;
            reset(el, styled);
          }
          // With everything deleted, the next line starts as plain text.
          if (deletes && isBare(el) && el.querySelector('h2, h3, blockquote')) command('formatBlock', '<p>');
          // Firefox may start without a paragraph.
          if (inputType === 'insertText' && !el.firstElementChild) command('formatBlock', '<p>');
          busy.current = false;
          tell(/^insert(Composition)?Text$/.test(inputType) ? 'type' : /^deleteContent/.test(inputType) ? 'delete' : '');
          if (inputType === 'insertText' && data && /[*_~`]/.test(data)) readMarks();
          readSlash();
        }}
        onKeyDown={keyDown}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData('text/html');
          const text = e.clipboardData.getData('text/plain');
          const address = /^https?:\/\/\S+$/.test(text.trim()) ? safeLink(text) : undefined;
          // An address pasted over words becomes their link.
          const marked = html ? undefined : fromMarkdown(text);
          whole(() => {
            if (address && !getSelection()?.isCollapsed) command('createLink', address);
            else if (html || marked) command('insertHTML', cleanHtml(html || marked!));
            else command('insertText', text);
          });
        }}
        onDrop={(e) => {
          // Dropped content would come in with everything it has.
          if (e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes('text/html')) e.preventDefault();
        }}
      />
      {float && over && (
        <div
          ref={(el) => {
            bubble.current = el;
            raise(el);
          }}
          popover="manual"
          className="cr-text-editor__bubble cr-ink" data-linking={asking || undefined}>
          {buttons}
          {link}
        </div>
      )}
      {slash && (
        <ul
          ref={menuRef}
          popover="manual"
          id={`${id}-blocks`}
          role="listbox"
          aria-label={say.blocks}
          className="cr-text-editor__menu cr-popover cr-list"
          data-side={slash.up ? 'top' : 'bottom'}
          style={{ left: slash.x, [slash.up ? 'bottom' : 'top']: slash.y }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {found.map((tool, i) => (
            // Reached from the keyboard through the text.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li key={tool} id={optionId(i)} role="option" aria-selected={i === active} data-active={i === active || undefined} onMouseMove={() => i !== active && setActive(i)} onClick={() => pick(tool)}>
              <Icon of={tool} />
              {say[tool]}
              <kbd aria-hidden="true">{Object.keys(shortcuts).find((k) => shortcuts[k] === tool) ?? (tool === 'divider' ? '---' : '')}</kbd>
            </li>
          ))}
          {!found.length && (
            <li role="presentation" className="cr-text-editor__none">
              {say.none}
            </li>
          )}
        </ul>
      )}
      {(!float || actions) && (
        <div className="cr-text-editor__foot" data-linking={(!float && asking) || undefined}>
          {!float && buttons}
          {!float && link}
          {actions && <div className="cr-text-editor__actions">{actions}</div>}
        </div>
      )}
    </div>
  );
}
