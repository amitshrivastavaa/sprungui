'use client';

import { Fragment, useState, type CSSProperties } from 'react';
import { cx } from '../../internal/cx';
import { CopyButton } from '../CopyButton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../Tabs';
import './Snippet.css';

type Commands = string | string[];

export interface SnippetProps {
  /** One command, or several run in order. For a choice, give them by name: `{ npm: 'npm i sprungui', pnpm: 'pnpm add sprungui' }`. */
  commands: Commands | Record<string, Commands>;
  /** With a choice: the name shown first. Default the first one. */
  defaultChoice?: string;
  onChoiceChange?: (choice: string) => void;
  /** Accessible name of the choice. Default "Package manager". */
  choiceLabel?: string;
  /** `dark` stands out in light pages; `light` blends in. Default dark. */
  tone?: 'dark' | 'light';
  /** The prompt sign shown before each line. It is never copied. Default "$". */
  prompt?: string;
  /** Accessible name of the copy button. Default "Copy command" or "Copy commands". */
  copyLabel?: string;
  className?: string;
}

const listOf = (commands: Commands) => (Array.isArray(commands) ? commands : [commands]);

/** The program stands out, its options stand back. */
const word = (text: string, i: number) => {
  const kind = i === 0 ? 'program' : text.startsWith('-') ? 'option' : /^["']/.test(text) ? 'string' : undefined;
  return kind ? (
    <span key={i} data-kind={kind}>
      {text}
    </span>
  ) : (
    <Fragment key={i}>{text}</Fragment>
  );
};

function Lines({ lines, prompt }: { lines: string[]; prompt: string }) {
  return (
    <pre className="cr-snippet__lines">
      {lines.map((line, i) => (
        <div key={i} className="cr-snippet__line" style={{ '--cr-snippet-line': i } as CSSProperties}>
          <span className="cr-snippet__prompt" aria-hidden="true">
            {prompt}
          </span>
          <code>{(line.match(/\s+|"[^"]*"|'[^']*'|[^\s"']+/g) ?? []).map(word)}</code>
        </div>
      ))}
    </pre>
  );
}

/** Shell commands with a prompt sign and a copy button that copies only the commands. It can offer them for several tools. */
export function Snippet({ commands, defaultChoice, onChoiceChange, choiceLabel = 'Package manager', tone = 'dark', prompt = '$', copyLabel, className }: SnippetProps) {
  const choices = typeof commands === 'object' && !Array.isArray(commands) ? commands : undefined;
  const names = choices ? Object.keys(choices) : [];
  const [picked, setPicked] = useState(defaultChoice ?? names[0] ?? '');
  // The names can change under it.
  const choice = names.includes(picked) ? picked : (names[0] ?? '');
  const lines = listOf(choices ? (choices[choice] ?? []) : (commands as Commands));
  const box = { className: cx('cr-snippet', tone === 'dark' && 'cr-ink', className), 'data-tone': tone };
  const copy = <CopyButton value={lines.join('\n')} label={copyLabel ?? (lines.length > 1 ? 'Copy commands' : 'Copy command')} />;

  if (!choices)
    return (
      <div {...box}>
        <Lines lines={lines} prompt={prompt} />
        {copy}
      </div>
    );
  return (
    <Tabs
      {...box}
      data-choice=""
      value={choice}
      onValueChange={(next) => {
        setPicked(next);
        onChoiceChange?.(next);
      }}
    >
      <div className="cr-snippet__head">
        <TabsList aria-label={choiceLabel}>
          {names.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        {copy}
      </div>
      {names.map((name) => (
        <TabsContent key={name} value={name}>
          <Lines lines={listOf(choices[name]!)} prompt={prompt} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
