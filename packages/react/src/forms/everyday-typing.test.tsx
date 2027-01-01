import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { DateField, DateRangeField, EmojiPicker, PhoneField, Popover, TimeField } from '..';
import { fromMarkdown } from '../internal/richText';

const paste = (el: HTMLElement, text: string) => fireEvent.paste(el, { clipboardData: { getData: () => text } });

test.each([
  ['1345', '13:45'],
  ['1800', '18:00'],
  ['0015', '00:15'],
  ['2130', '21:30'],
  ['230p', '14:30'],
  ['0230a', '02:30'],
  ['1230p', '12:30'],
])('%s on a 12-hour clock is %s', async (keys, time) => {
  const change = vi.fn();
  render(<TimeField aria-label="Start" locale="en-US" onValueChange={change} />);
  await userEvent.click(screen.getByLabelText('Hour'));
  await userEvent.keyboard(keys);
  expect(change).toHaveBeenLastCalledWith(time);
});

test.each([
  ['en-US', 'Mar 5 – 12, 2027', [2, 5], [2, 12]],
  ['en-US', 'March 5, 2027 - April 2, 2027', [2, 5], [3, 2]],
  ['en-GB', 'Fri 5 March – Sun 7 March 2027', [2, 5], [2, 7]],
  ['de-DE', '5. März 2027 bis 9. April 2027', [2, 5], [3, 9]],
  ['en-US', '03/05/2027 - 03/12/2027', [2, 5], [2, 12]],
])('%s reads "%s"', (locale, words, a, b) => {
  const change = vi.fn();
  render(<DateRangeField aria-label="Days" locale={locale} onValueChange={change} />);
  paste(screen.getAllByRole('spinbutton')[0]!, words);
  const { start, end } = change.mock.lastCall![0];
  expect([start, end].map((d: Date) => [d.getFullYear(), d.getMonth(), d.getDate()])).toEqual([[2027, ...a], [2027, ...b]]);
});

test('text that is no date changes nothing', () => {
  const change = vi.fn();
  render(<DateField aria-label="Day" locale="en-US" onValueChange={change} />);
  const field = screen.getAllByRole('spinbutton')[0]!;
  paste(field, 'maybe in March');
  paste(field, 'April 31, 2027');
  expect(change).not.toHaveBeenCalled();
  paste(field, 'April 12, 2027');
  expect(change).toHaveBeenCalledTimes(1);
});

test('0049 is a country code, and an area code tells the country', async () => {
  const change = vi.fn();
  render(<PhoneField aria-label="Phone" locale="en" defaultCountry="DE" onValueChange={change} />);
  const field = screen.getByLabelText<HTMLInputElement>('Phone');
  await userEvent.type(field, '004366412345');
  expect(change).toHaveBeenLastCalledWith('+4366412345', expect.objectContaining({ country: 'AT' }));
  await userEvent.clear(field);
  await userEvent.type(field, '+14165550123');
  expect(change).toHaveBeenLastCalledWith('+14165550123', { country: 'CA', complete: true });
  await userEvent.clear(field);
  await userEvent.type(field, '+442079460958');
  expect(field.value).toBe('20 7946 0958');
});

test('the emoji search knows what people call them', async () => {
  const pick = vi.fn();
  render(<EmojiPicker onPick={pick} />);
  await act(async () => void (await import('../internal/emoji.data')));
  const search = screen.getByRole('searchbox');
  for (const [word, emoji] of [['fire', '🔥'], ['coffee', '☕'], ['smile', '😀'], [':heart_eyes:', '😍'], ['tada', '🎉'], ['+1', '👍'], ['lol', '😂'], ['cat', '🐈']]) {
    await userEvent.clear(search);
    await userEvent.type(search, `${word}{Enter}`);
    expect(pick.mock.lastCall![0], word).toBe(emoji);
  }
});

test('Escape gives the focus back at once', async () => {
  render(
    <Popover trigger={<button type="button">Share</button>} title="Share">
      <input aria-label="Link" />
    </Popover>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Share' }));
  expect(screen.getByLabelText('Link')).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Share' })).toHaveFocus();
});

test('Markdown becomes text with a shape, and other text stays as it is', () => {
  expect(fromMarkdown('# Title\n\nSome **bold** and `a*b*`\n- a\n- [b](https://x.org)\n\n> said\n---\n1. one')).toBe(
    '<h2>Title</h2><p>Some <strong>bold</strong> and <code>a*b*</code></p><ul><li>a</li><li><a href="https://x.org">b</a></li></ul><blockquote>said</blockquote><hr><ol><li>one</li></ol>',
  );
  expect(fromMarkdown('# <img src=x onerror=alert(1)>')).toBe('<h2>&lt;img src=x onerror=alert(1)&gt;</h2>');
  expect(['Just a line', 'two\nlines', '2*3*4 snake_case', '#tag', 'a - b'].map(fromMarkdown)).toEqual([undefined, undefined, undefined, undefined, undefined]);
});
