'use client';

/** The tags a TextEditor keeps, and what it calls the ones browsers use for the same thing. */
const kept: Record<string, string> = {
  P: 'p', DIV: 'p', H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h3', H5: 'h3', H6: 'h3', BLOCKQUOTE: 'blockquote', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br',
  STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', S: 's', STRIKE: 's', DEL: 's', U: 'u', CODE: 'code', A: 'a', HR: 'hr',
};
/** What must go with everything in it. */
const dropped = /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|IFRAME|OBJECT|EMBED|SVG|MATH|TITLE|HEAD|META|LINK|TEXTAREA|SELECT|BUTTON)$/i;
const blocks = /^(p|h2|h3|blockquote|ul|ol|hr)$/;

/** An address a link may have, or undefined: `javascript:` and the like never pass. */
export function safeLink(href: string): string | undefined {
  const text = href.trim();
  if (!text) return undefined;
  const whole = /^localhost(:|\/|$)/i.test(text) ? `http://${text}` : /^[a-z][a-z\d+.-]*:/i.test(text) || /^[/#]/.test(text) ? text : /^[^\s@]+@[^\s@]+$/.test(text) ? `mailto:${text}` : `https://${text}`;
  try {
    const url = new URL(whole, 'https://example.com');
    return /^(https?|mailto|tel):$/.test(url.protocol) ? whole : undefined;
  } catch {
    return undefined;
  }
}

/** Whether someone who typed this meant an address: `example.com`, `/prices`, `name@example.com`. Two words are none. */
export function looksLikeLink(text: string): boolean {
  const it = text.trim();
  return !!safeLink(it) && !/\s/.test(it) && (/^([/#]|mailto:|tel:)./i.test(it) || /^(https?:\/\/)?(localhost|[^\s/@]*[^\s/@.]\.[^\s/@.\d][^\s/@.]+)([:/?#]|$)/i.test(it) || /^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(it) || /^(https?:\/\/)?\d+(\.\d+){3}([:/?#]|$)/i.test(it));
}

function clean(from: Node, to: Node, doc: Document) {
  for (const node of from.childNodes) {
    if (node.nodeType === 3) {
      to.appendChild(doc.createTextNode(node.nodeValue ?? ''));
      continue;
    }
    if (node.nodeType !== 1 || dropped.test(node.nodeName)) continue;
    const el = node as HTMLElement;
    // A table becomes a line for each of its rows, with a bar between the cells.
    if (el.nodeName === 'TR') {
      const line = to.appendChild(doc.createElement('p'));
      [...el.children].forEach((cell, i) => {
        if (i) line.append(' | ');
        const inner = doc.createElement('div');
        clean(cell, inner, doc);
        if (inner.querySelector('p, ul, ol, h2, h3, blockquote, hr')) line.append([...inner.childNodes].map((n) => n.textContent?.trim()).filter(Boolean).join(' '));
        else line.append(...inner.childNodes);
      });
      continue;
    }
    if (/^(TABLE|THEAD|TBODY|TFOOT|COLGROUP)$/.test(el.nodeName)) {
      // Without the line breaks between its tags.
      for (const part of [...el.childNodes]) if (part.nodeType === 3) part.remove();
      clean(el, to, doc);
      continue;
    }
    let tag: string | undefined = kept[el.nodeName];
    // Google Docs wraps everything in a <b> that isn't bold.
    // It marks the words that are by their style.
    if (el.nodeName === 'SPAN') tag = /^(bold|[6-9]00)$/.test(el.style.fontWeight) ? 'strong' : el.style.fontStyle === 'italic' ? 'em' : undefined;
    if (tag === 'strong' && /^(normal|400)$/.test(el.style.fontWeight)) tag = undefined;
    const href = tag === 'a' ? safeLink(el.getAttribute('href') ?? '') : undefined;
    // A block in a paragraph takes its place.
    if (tag === 'p' && [...el.children].some((c) => blocks.test(kept[c.nodeName] ?? ''))) tag = undefined;
    if (!tag || (tag === 'a' && !href) || (tag === 'p' && /^(LI|BLOCKQUOTE)$/.test(to.nodeName) && el.parentNode!.childNodes.length === 1)) {
      clean(el, to, doc);
      continue;
    }
    // Nothing but the tag comes along: no style, no class, no handler.
    const copy = to.appendChild(doc.createElement(tag));
    if (href) {
      copy.setAttribute('href', href);
      copy.setAttribute('rel', 'noopener noreferrer nofollow');
    }
    clean(el, copy, doc);
  }
}

/** Puts words that stand between the blocks into paragraphs, and takes out empty ones. */
function wrap(out: HTMLElement, doc: Document) {
  let line: HTMLElement | undefined;
  for (const node of [...out.childNodes]) {
    if (node.nodeType === 1 && blocks.test(node.nodeName.toLowerCase())) {
      line = undefined;
      if (node.nodeName === 'P' && !node.childNodes.length) node.remove();
      continue;
    }
    if (!line && !node.textContent?.trim() && node.nodeName !== 'BR') {
      node.remove();
      continue;
    }
    if (!line) {
      line = doc.createElement('p');
      out.insertBefore(line, node);
    }
    line.append(node);
  }
}

/** HTML with only plain formatting left. Runs nothing and loads nothing while it reads. In the browser only. */
export function cleanHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = doc.createElement('div');
  clean(doc.body, out, doc);
  // Browsers put a list of the second level beside the item it belongs to.
  for (const list of out.querySelectorAll(':is(ul, ol) > :is(ul, ol)')) {
    if (list.previousElementSibling?.nodeName === 'LI') list.previousElementSibling.append(list);
  }
  wrap(out, doc);
  return out.innerHTML;
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The marks in a line of Markdown: code first, as nothing in it counts. */
const inline = (line: string) =>
  line
    .split(/(`[^`]+`)/)
    .map((part, i) =>
      i % 2
        ? `<code>${escape(part.slice(1, -1))}</code>`
        : escape(part)
            .replace(/\[([^\]]+)\]\(([^()\s]+)\)/g, '<a href="$2">$1</a>')
            .replace(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?!\w)/g, '$1<em>$2</em>')
            .replace(/(^|[^\w/])_([^_\s](?:[^_]*[^_\s])?)_(?!\w)/g, '$1<em>$2</em>')
            .replace(/~~([^~\s](?:[^~]*[^~\s])?)~~/g, '<s>$1</s>'),
    )
    .join('');

/** Pasted text that is Markdown, as HTML, or undefined for any other text. `cleanHtml` it like all that comes from outside. */
export function fromMarkdown(text: string): string | undefined {
  if (!/^ {0,3}(#{1,6} \S|[-*+] \S|\d{1,3}[.)] \S|> ?\S|(-{3,}|\*{3,})$)/m.test(text) && !/\*\*[^*\s][^*]*\*\*|`[^`\n]+`|\]\(https?:/.test(text)) return undefined;
  let html = '';
  let list = '';
  let lines: string[] = [];
  const flush = () => {
    if (lines.length) html += `<p>${lines.map(inline).join('<br>')}</p>`;
    lines = [];
  };
  const end = () => {
    if (list) html += `</${list}>`;
    list = '';
  };
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const [, marks, title] = /^ {0,3}(#{1,6}) +(.+?) *#*$/.exec(line) ?? [];
    const [, dot, number, item] = /^\s*(?:([-*+])|(\d{1,3})[.)]) +(.+)$/.exec(line) ?? [];
    const [, said] = /^ {0,3}> ?(.*)$/.exec(line) ?? [];
    const rule = /^ {0,3}(-{3,}|\*{3,})\s*$/.test(line);
    if (rule || title || item || said !== undefined || !line.trim()) flush();
    const kind = dot ? 'ul' : number ? 'ol' : '';
    if (item) {
      if (list !== kind) {
        end();
        html += `<${kind}>`;
        list = kind;
      }
      html += `<li>${inline(item)}</li>`;
      continue;
    }
    // An empty line doesn't end a list, as the next item may follow.
    if (!line.trim()) continue;
    end();
    if (rule) html += '<hr>';
    else if (title) html += marks!.length === 1 ? `<h2>${inline(title)}</h2>` : `<h3>${inline(title)}</h3>`;
    else if (said !== undefined) html += `<blockquote>${inline(said)}</blockquote>`;
    else lines.push(line);
  }
  flush();
  end();
  return html.replace(/<\/blockquote><blockquote>/g, '<br>');
}
