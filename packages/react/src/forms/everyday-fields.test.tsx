import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { DateField, DateRangeField, EmojiPicker, Field, PhoneField, TextEditor, TimeField } from '..';
import { cleanHtml, looksLikeLink, safeLink } from '../internal/richText';

const text = (label: string) => screen.getByLabelText<HTMLInputElement>(label).value;

test('a date is typed part by part, in the order of the locale', async () => {
  const change = vi.fn();
  render(
    <Field label="Day off">
      <DateField locale="en-GB" onValueChange={change} />
    </Field>,
  );
  expect(screen.getByRole('group', { name: 'Day off' })).toBeInTheDocument();
  await userEvent.click(screen.getByLabelText('Day'));
  await userEvent.keyboard('9122026');
  expect([text('Day'), text('Month'), text('Year')]).toEqual(['09', '12', '2026']);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change.mock.lastCall![0].toDateString()).toBe(new Date(2026, 11, 9).toDateString());
  await userEvent.keyboard('{Backspace}');
  await userEvent.click(screen.getByLabelText('Month'));
  await userEvent.keyboard('{Backspace}');
  expect(change).toHaveBeenLastCalledWith(null);
});

test('a date stays a real one', async () => {
  const change = vi.fn();
  render(<DateField aria-label="Day" locale="en-US" defaultValue={new Date(2026, 0, 31)} onValueChange={change} />);
  screen.getByLabelText('Month').focus();
  await userEvent.keyboard('{ArrowUp}');
  expect(change.mock.lastCall![0].toDateString()).toBe(new Date(2026, 1, 28).toDateString());
  const field = screen.getByLabelText('Month');
  fireEvent.paste(field, { clipboardData: { getData: () => '2027-03-09' } });
  expect(change.mock.lastCall![0].toDateString()).toBe(new Date(2027, 2, 9).toDateString());
  fireEvent.paste(field, { clipboardData: { getData: () => '13/45/2027' } });
  expect(change).toHaveBeenCalledTimes(2);
});

test('a date outside its limits marks the field', () => {
  render(<DateField aria-label="Day" locale="en-US" min={new Date(2026, 5, 1)} value={new Date(2026, 4, 1)} />);
  expect(screen.getByLabelText('Month')).toBeInvalid();
});

test('a year of two digits is filled up when the focus leaves', async () => {
  const change = vi.fn();
  render(<DateField aria-label="Day" locale="en-US" today={new Date(2026, 0, 1)} onValueChange={change} />);
  await userEvent.click(screen.getByLabelText('Month'));
  await userEvent.keyboard('030987{Tab}');
  expect(change.mock.lastCall![0].getFullYear()).toBe(1987);
});

test('a time keeps 24 hours, whatever it shows', async () => {
  const change = vi.fn();
  render(<TimeField aria-label="Start" locale="en-US" onValueChange={change} />);
  await userEvent.click(screen.getByLabelText('Hour'));
  await userEvent.keyboard('230p');
  expect(change).toHaveBeenLastCalledWith('14:30');
  await userEvent.keyboard('a');
  expect(change).toHaveBeenLastCalledWith('02:30');
  fireEvent.paste(screen.getByLabelText('Hour'), { clipboardData: { getData: () => '18:05' } });
  expect(change).toHaveBeenLastCalledWith('18:05');
  expect(text('Hour')).toBe('06');
});

test('the list of end times begins after the start', async () => {
  const change = vi.fn();
  render(<TimeField aria-label="End" hours={24} after="22:00" onValueChange={change} />);
  await userEvent.click(screen.getByRole('button', { name: 'Show times' }));
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['22:3030 min', '23:001 h', '23:301 h 30 min']);
  await userEvent.click(screen.getByRole('option', { name: /23:00/ }));
  expect(change).toHaveBeenLastCalledWith('23:00');
});

test('a phone number is grouped and kept with its code', async () => {
  const change = vi.fn();
  render(<PhoneField aria-label="Phone" defaultCountry="DE" onValueChange={change} />);
  const field = screen.getByLabelText<HTMLInputElement>('Phone');
  await userEvent.type(field, '0151 23456789');
  expect(field).toHaveValue('1512 3456789');
  expect(change).toHaveBeenLastCalledWith('+4915123456789', { country: 'DE', complete: true });
  fireEvent.change(field, { target: { value: '+33 6 12 34 56 78' } });
  expect(field).toHaveValue('6 12 34 56 78');
  expect(change).toHaveBeenLastCalledWith('+33612345678', { country: 'FR', complete: true });
});

test('a shared code stays with the country that was chosen', () => {
  render(<PhoneField aria-label="Phone" defaultCountry="CA" value="+16045550123" />);
  expect(screen.getByRole('button', { name: 'Country: Canada +1' })).toBeInTheDocument();
});

test('two dates are typed in one go, and change places when they are the wrong way round', async () => {
  const change = vi.fn();
  render(
    <Field label="Stay">
      <DateRangeField locale="en-GB" name="stay" onValueChange={change} />
    </Field>,
  );
  expect(screen.getByRole('group', { name: 'Stay' })).toBeInTheDocument();
  await userEvent.click(screen.getByLabelText('Start: Day'));
  await userEvent.keyboard('1003202702032027');
  expect(text('End: Day')).toBe('02');
  expect(change).not.toHaveBeenCalled();
  await userEvent.tab();
  await userEvent.tab();
  expect([text('Start: Day'), text('End: Day')]).toEqual(['02', '10']);
  expect(change).toHaveBeenCalledTimes(1);
  expect(document.querySelector<HTMLInputElement>('[name="stay-end"]')!.value).toBe('2027-03-10');
});

test('a range is drawn across two months, and the field follows', async () => {
  const change = vi.fn();
  render(<DateRangeField aria-label="Stay" locale="en-GB" today={new Date(2027, 0, 5)} defaultOpen onValueChange={change} />);
  const day = (name: string) => screen.getByRole('button', { name });
  await userEvent.click(day('Friday, 29 January 2027'));
  await userEvent.hover(day('Tuesday, 2 February 2027'));
  expect([text('Start: Day'), text('End: Day'), text('End: Month')]).toEqual(['29', '02', '02']);
  expect(screen.getByText('5 days')).toBeInTheDocument();
  // Escape ends the choice, and not yet the calendar.
  await userEvent.keyboard('{Escape}');
  expect(text('Start: Day')).toBe('');
  await userEvent.click(day('Friday, 29 January 2027'));
  await userEvent.click(day('Tuesday, 2 February 2027'));
  expect(change).toHaveBeenCalledTimes(1);
  expect(change.mock.lastCall![0].end.toDateString()).toBe(new Date(2027, 1, 2).toDateString());
});

test('emoji are found by other words, and come in the skin tone', async () => {
  const pick = vi.fn();
  render(<EmojiPicker onPick={pick} defaultTone={5} />);
  const search = screen.getByRole('searchbox');
  await screen.findByRole('button', { name: 'grinning face' });
  await userEvent.type(search, 'waving hand{Enter}');
  expect(pick).toHaveBeenLastCalledWith('👋🏿', { name: 'waving hand' });
  await userEvent.clear(search);
  await userEvent.type(search, 'lol{ArrowDown}');
  expect(screen.getByRole('button', { name: 'face with tears of joy' })).toHaveFocus();
  await userEvent.clear(search);
  await userEvent.type(search, 'qwertz');
  expect(screen.getByRole('status')).toHaveTextContent('No emoji found');
});

test('text comes in without anything that runs or styles', () => {
  expect(cleanHtml('<p onclick="x()" style="color:red">a<script>x()</script><img src=x onerror=x()></p>')).toBe('<p>a</p>');
  expect(cleanHtml('<a href="javascript:x()">a</a>')).toBe('<p>a</p>');
  expect(cleanHtml('<a href=" JaVa\nScript:x()">a</a>')).toBe('<p>a</p>');
  expect(cleanHtml('<svg><a href="https://a.b">x</a></svg><math><mi>y</mi></math>b')).toBe('<p>b</p>');
  expect(cleanHtml('<div><div>one</div><div>two <b>bold</b></div></div>')).toBe('<p>one</p><p>two <strong>bold</strong></p>');
  expect(cleanHtml('<b style="font-weight:normal"><p><span style="font-weight:700">Docs</span></p></b>')).toBe('<p><strong>Docs</strong></p>');
  expect(safeLink('sprungui.com')).toBe('https://sprungui.com');
  expect(safeLink('me@example.com')).toBe('mailto:me@example.com');
  expect(safeLink('data:text/html,x')).toBeUndefined();
});

test('the editor is named by its field, cleans what it is given, and tells what is typed', () => {
  const change = vi.fn();
  const { rerender } = render(
    <Field label="Note">
      <TextEditor value="<p>Hi <i>you</i></p><script>x</script>" onValueChange={change} />
    </Field>,
  );
  const box = screen.getByRole('textbox', { name: 'Note' });
  expect(box.innerHTML).toBe('<p>Hi <em>you</em></p>');
  act(() => {
    box.innerHTML = '<div>Bye</div>';
    fireEvent.input(box);
  });
  expect(change).toHaveBeenLastCalledWith('<p>Bye</p>');
  rerender(
    <Field label="Note">
      <TextEditor value="" onValueChange={change} />
    </Field>,
  );
  expect(box).toBeEmptyDOMElement();
});

test('a day that does not exist stays as it was typed, and the field says why', async () => {
  const change = vi.fn();
  render(
    <Field label="Day off">
      <DateField locale="en-US" onValueChange={change} />
    </Field>,
  );
  await userEvent.click(screen.getByLabelText('Month'));
  await userEvent.keyboard('04312027');
  expect([text('Month'), text('Day'), text('Year')]).toEqual(['04', '31', '2027']);
  expect(change).not.toHaveBeenCalledWith(expect.any(Date));
  expect(screen.queryByText('April has only 30 days')).toBeNull();
  await userEvent.tab();
  await userEvent.tab();
  expect(screen.getByText('April has only 30 days')).toBeInTheDocument();
  expect(screen.getByLabelText('Day')).toBeInvalid();
  await userEvent.click(screen.getByLabelText('Day'));
  await userEvent.keyboard('30');
  expect(change.mock.lastCall![0].toDateString()).toBe(new Date(2027, 3, 30).toDateString());
  expect(screen.queryByText('April has only 30 days')).toBeNull();
});

test('a date typed the way machines write it is read as one', async () => {
  const change = vi.fn();
  render(<DateRangeField aria-label="Days" locale="en-US" onValueChange={change} />);
  await userEvent.click(screen.getByLabelText('Start: Month'));
  await userEvent.keyboard('2027-03-052027-03-09');
  const { start, end } = change.mock.lastCall![0];
  expect([start.toDateString(), end.toDateString()]).toEqual([new Date(2027, 2, 5).toDateString(), new Date(2027, 2, 9).toDateString()]);
});

test('a time that comes too soon is explained, unless the Field has its own words', () => {
  const end = (error?: string) => (
    <Field label="To" error={error}>
      <TimeField hours={24} after="09:30" value="08:00" />
    </Field>
  );
  const { rerender } = render(end());
  expect(screen.getByText('Has to be later than 09:30')).toBeInTheDocument();
  rerender(end('Ends before it starts'));
  expect(screen.queryByText(/Has to be later/)).toBeNull();
});

test('the country list opens at the country it has, and Enter changes nothing', async () => {
  const change = vi.fn();
  render(<PhoneField aria-label="Phone" locale="en" defaultCountry="DE" defaultValue="+4915123456789" onValueChange={change} />);
  const before = text('Phone');
  await userEvent.click(screen.getByRole('button', { name: /Germany/ }));
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: /Germany/ })).toBeInTheDocument();
  expect(text('Phone')).toBe(before);
  expect(change).not.toHaveBeenCalled();
});

test('a phone number with a code nobody has is kept and called wrong', async () => {
  const change = vi.fn();
  render(
    <Field label="Phone">
      <PhoneField locale="en" onValueChange={change} />
    </Field>,
  );
  await userEvent.type(screen.getByLabelText('Phone'), '+99912345');
  expect(text('Phone')).toBe('+99912345');
  await userEvent.tab();
  expect(screen.getByText('No country has this code')).toBeInTheDocument();
  await userEvent.clear(screen.getByLabelText('Phone'));
  await userEvent.type(screen.getByLabelText('Phone'), '+4366412');
  expect(screen.getByRole('button', { name: /Austria/ })).toBeInTheDocument();
  expect(change).toHaveBeenLastCalledWith('+4366412', { country: 'AT', complete: false });
});

test('only an address counts as one', () => {
  expect(['example.com', 'https://example.com/a?b=1', 'localhost:3000', '/prices', '#top', 'me@example.com', 'mailto:me@example.com', '127.0.0.1:80/x', 'müller.de'].filter((t) => !looksLikeLink(t))).toEqual([]);
  expect(['not a url', 'hello', 'example.', '3.50', 'javascript:alert(1)', 'http://', ''].filter(looksLikeLink)).toEqual([]);
});

test('a list of the second level goes into the item it belongs to', () => {
  expect(cleanHtml('<ul><li>a</li><ul><li>b</li></ul></ul>')).toBe('<ul><li>a<ul><li>b</li></ul></li></ul>');
});

test('the same digit twice is two digits', async () => {
  const change = vi.fn();
  render(<DateField aria-label="Day off" locale="en-US" onValueChange={change} />);
  await userEvent.click(screen.getByLabelText('Month'));
  await userEvent.keyboard('11112022');
  expect([text('Month'), text('Day'), text('Year')]).toEqual(['11', '11', '2022']);
  expect(change.mock.lastCall![0].toDateString()).toBe(new Date(2022, 10, 11).toDateString());
});
