import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Select } from './Select';

// jsdom has no top layer. With one, and no menu of the browser's to style, Select draws its own.
beforeEach(() => {
  vi.stubGlobal('CSS', { supports: () => false });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  HTMLElement.prototype.showPopover = function () {
    this.style.display = 'block';
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
});

const box = () => screen.getByTestId('select').parentElement!;

it('opens its own menu, and a choice is a change like any other', () => {
  const changed = vi.fn();
  render(
    <label htmlFor="colour">
      Colour
      <Select id="colour" data-testid="select" defaultValue="Green" onChange={(e) => changed(e.target.value)}>
        <option>Red</option>
        <option>Green</option>
        <option disabled>Blue</option>
      </Select>
    </label>,
  );
  fireEvent.click(box());
  const list = screen.getByRole('listbox', { name: 'Colour' });
  expect(list).toHaveFocus();
  expect(screen.queryByRole('combobox', { name: 'Search' })).toBeNull();

  const option = (name: string) => [...list.querySelectorAll('[role=option]')].find((o) => o.textContent === name)!;
  expect(option('Green')).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(option('Blue'));
  expect(changed).not.toHaveBeenCalled();
  fireEvent.click(option('Red'));
  expect(changed).toHaveBeenCalledExactlyOnceWith('Red');
  expect(list).not.toBeInTheDocument();
  expect(screen.getByTestId('select')).toHaveFocus();
});

it('finds an option in a long list, the best match first, and Escape leaves the choice alone', () => {
  render(
    <Select data-testid="select" aria-label="Page" searchLabel="Search pages" emptyMessage="Nothing">
      <optgroup label="Charts">
        {['CalendarTable', 'ScaleTable', 'BarChart', 'LineChart', 'PieChart', 'Radar', 'Funnel'].map((o) => <option key={o}>{o}</option>)}
      </optgroup>
      <optgroup label="Forms">
        {['WallCalendar', 'Calendar', 'Input', 'Switch', 'Slider', 'Rating'].map((o) => <option key={o}>{o}</option>)}
      </optgroup>
    </Select>,
  );
  fireEvent.click(box());
  const list = screen.getByRole('listbox', { name: 'Page' });
  const search = screen.getByRole('combobox', { name: 'Search pages' });
  const names = () => [...list.querySelectorAll('[role=option]')].map((o) => o.textContent);
  expect(names()).toHaveLength(13);
  fireEvent.change(search, { target: { value: 'cal' } });
  expect(names()).toEqual(['Calendar', 'WallCalendar', 'CalendarTable', 'ScaleTable']);
  fireEvent.change(search, { target: { value: 'zzz' } });
  expect(screen.getByRole('status')).toHaveTextContent('Nothing');
  fireEvent.keyDown(search, { key: 'Escape' });
  expect(list).not.toBeInTheDocument();
  expect(screen.getByTestId('select')).toHaveValue('CalendarTable');

  fireEvent.click(box());
  fireEvent.change(screen.getByRole('combobox', { name: 'Search pages' }), { target: { value: 'cal' } });
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search pages' }), { key: 'Enter' });
  expect(screen.getByTestId('select')).toHaveValue('Calendar');
});
