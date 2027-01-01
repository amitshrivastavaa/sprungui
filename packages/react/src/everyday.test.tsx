import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { keysOf } from './atoms/Kbd/keys';
import { Avatar, Breadcrumbs, Button, Calendar, Checkbox, Citation, Description, Entity, Input, Kbd, LoadMoreButton, Select, Separator, Sheet, SheetContent, Sources, Switch, Table } from './all';

/** jsdom has no layout and no PointerEvent with coordinates. */
const press = (el: Element, type: string, clientX: number) => {
  const e = new MouseEvent(type, { bubbles: true, clientX, clientY: 10, button: 0 });
  Object.assign(e, { pointerId: 1 });
  fireEvent(el, e);
};
const sized = (el: HTMLElement, width: number, height: number) => {
  el.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
  Object.defineProperty(el, 'offsetWidth', { value: width });
  Object.defineProperty(el, 'offsetHeight', { value: height });
};

describe('answering from where it is touched', () => {
  it('tells a button where it was pressed, and still calls your handler', () => {
    const down = vi.fn();
    render(<Button onPointerDown={down}>Send</Button>);
    const button = screen.getByRole('button');
    sized(button, 100, 40);
    press(button, 'pointerdown', 75);
    expect(button.style.getPropertyValue('--cr-tx')).toBe('75.0px');
    expect(button.style.getPropertyValue('--cr-lx')).toBe('0.50');
    expect(down).toHaveBeenCalledOnce();
  });

  it('keeps refs and handlers of a field', () => {
    const ref = { current: null as HTMLInputElement | null };
    const change = vi.fn();
    render(<Input ref={ref} aria-label="Name" onChange={change} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ines' } });
    expect(ref.current?.value).toBe('Ines');
    expect(change).toHaveBeenCalledOnce();
  });
});

describe('Switch, dragged', () => {
  const Setting = () => {
    const [on, setOn] = useState(false);
    return <Switch label="Night mode" checked={on} onChange={() => setOn(!on)} />;
  };
  const dragTo = (x: number) => {
    const input = screen.getByRole('switch');
    sized(input, 44, 26);
    press(input, 'pointerdown', 10);
    press(input, 'pointermove', x);
    press(input, 'pointerup', x);
    fireEvent.click(input);
    return input;
  };
  it('switches when it is let go on the other side', () => {
    render(<Setting />);
    expect(dragTo(34)).toBeChecked();
  });
  it('stays as it was when it is brought back', () => {
    render(<Setting />);
    expect(dragTo(15)).not.toBeChecked();
  });
});

describe('small additions', () => {
  it('reads the words of a separator, and hides a plain one', () => {
    const { container } = render(
      <>
        <Separator />
        <Separator pluck>or</Separator>
      </>,
    );
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('or').closest('[aria-hidden]')).toBeNull();
  });

  it('names a checkbox by its label when it can be crossed out', () => {
    render(<Checkbox strike label="Passports" defaultChecked />);
    expect(screen.getByRole('checkbox', { name: 'Passports' })).toBeChecked();
  });

  it('changes a select without a stylesheet or motion', () => {
    render(
      <Select aria-label="Tour" defaultValue="en">
        <option value="en">English</option>
        <option value="de">German</option>
      </Select>,
    );
    fireEvent.change(screen.getByLabelText('Tour'), { target: { value: 'de' } });
    expect(screen.getByLabelText('Tour')).toHaveValue('de');
  });

  it('measures the bars of a column against its largest value', () => {
    const { container } = render(
      <Table caption="Orders" rows={[{ id: 'a', total: 200 }, { id: 'b', total: 50 }]} rowKey={(r) => r.id} columns={[{ key: 'total', header: 'Total', cell: (r) => r.total, bar: (r) => r.total }]} />,
    );
    const shares = [...container.querySelectorAll<HTMLElement>('.cr-table__bar')].map((b) => b.style.getPropertyValue('--cr-share'));
    expect(shares).toEqual(['1', '0.25']);
  });
});

it('reads the keys out of a label', () => {
  expect(keysOf('⌘K')).toEqual(['meta', 'k']);
  expect(keysOf('Ctrl+S')).toEqual(['control', 's']);
  expect(keysOf('+')).toEqual(['+']);
  expect(keysOf('Space')).toEqual(['space']);
});

it('a key goes down with the real one, and comes up when the page loses it', () => {
  render(<><Kbd>Shift</Kbd><Kbd>E</Kbd></>);
  fireEvent.keyDown(document.body, { key: 'Shift' });
  fireEvent.keyDown(document.body, { key: 'E' });
  expect(screen.getByText('Shift')).toHaveAttribute('data-down');
  expect(screen.getByText('E')).toHaveAttribute('data-down');
  fireEvent.keyUp(document.body, { key: 'e' });
  expect(screen.getByText('E')).not.toHaveAttribute('data-down');
  fireEvent.blur(window);
  expect(screen.getByText('Shift')).not.toHaveAttribute('data-down');
});

it('the middle of a trail of links comes out in place, with the focus kept in it', () => {
  render(<Breadcrumbs maxItems={3} items={['Library', 'Maps', 'Europe', 'Iceland'].map((label) => ({ label, href: '#' }))} />);
  const more = screen.getByRole('button', { name: 'Show 2 hidden levels' });
  more.focus();
  fireEvent.click(more);
  expect(screen.getAllByRole('link').map((el) => el.textContent)).toEqual(['Library', 'Maps', 'Europe', 'Iceland']);
  expect(screen.getByRole('link', { name: 'Maps' })).toHaveFocus();
});

describe('things that can be pulled', () => {
  const day = (n: number) => screen.getByRole('button', { name: new RegExp(`March ${n},`) });

  it('draws a range with the mouse, and still takes two clicks', () => {
    const onChange = vi.fn();
    render(<Calendar mode="range" locale="en-US" defaultMonth={new Date(2027, 2, 1)} onValueChange={onChange} />);
    fireEvent.mouseDown(day(9));
    fireEvent.mouseEnter(day(12), { buttons: 1 });
    fireEvent.mouseUp(day(12));
    expect(onChange).toHaveBeenLastCalledWith({ start: new Date(2027, 2, 9, 12), end: new Date(2027, 2, 12, 12) });
    for (const n of [22, 20]) {
      fireEvent.mouseDown(day(n));
      fireEvent.mouseUp(day(n));
      fireEvent.click(day(n));
    }
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ start: new Date(2027, 2, 20, 12), end: new Date(2027, 2, 22, 12) });
  });

  it('closes a sheet that is pulled far enough by its head, and not by its body', () => {
    const onOpenChange = vi.fn();
    render(
      <Sheet defaultOpen onOpenChange={onOpenChange}>
        <SheetContent title="Cabin 14">Two nights</SheetContent>
      </Sheet>,
    );
    sized(screen.getByRole('dialog'), 400, 600);
    const pull = (from: Element, by: number) => {
      press(from, 'pointerdown', 0);
      press(document.body, 'pointermove', by);
      press(document.body, 'pointerup', by);
    };
    pull(screen.getByText('Two nights'), 300);
    expect(onOpenChange).not.toHaveBeenCalled();
    pull(screen.getByText('Cabin 14'), 300);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

it('an avatar keeps its initials until the picture is there, and when it never comes', () => {
  const { container } = render(<Avatar name="Ines Okafor" kind="human" src="/ines.jpg" />);
  const picture = container.querySelector('img')!;
  expect(screen.getByRole('img', { name: 'Ines Okafor' })).toHaveTextContent('IO');
  expect(picture).not.toHaveAttribute('data-loaded');
  fireEvent.load(picture);
  expect(picture).toHaveAttribute('data-loaded');
});

it('marks a value of a description list that changed, and only that one', () => {
  const items = (time: string) => [{ term: 'Seat', details: '41' }, { term: 'Leaves', details: time }];
  const { container, rerender } = render(<Description items={items('08:53')} />);
  expect(container.querySelector('[data-changed]')).toBeNull();
  rerender(<Description items={items('09:07')} />);
  const marked = container.querySelectorAll('[data-changed]');
  expect(marked).toHaveLength(1);
  expect(marked[0]).toHaveTextContent('09:07');
});

it('says who is here, and how far a list is', () => {
  render(<Entity name="Noor" kind="human" presence="away" presenceLabel="abwesend" />);
  expect(screen.getByText('abwesend')).toBeInTheDocument();
  render(<LoadMoreButton shown={24} total={120} />);
  expect(screen.getByRole('button')).toHaveAccessibleName(/Load more\s*24 of 120/);
});

it('lights a number in the text and its source together, within one answer', () => {
  const items = [{ title: 'Harbour history', href: '#a' }, { title: 'City archive', href: '#b' }];
  const answer = (name: string) => (
    <div data-testid={name}>
      <p>
        Closed in 1996 <Citation index={2} />
      </p>
      <Sources items={items} />
    </div>
  );
  render(
    <>
      {answer('one')}
      {answer('two')}
    </>,
  );
  const lit = () => Array.from(document.querySelectorAll('[data-lit]'));
  const [number] = screen.getAllByRole('button', { name: 'Source 2' });
  fireEvent.pointerEnter(number!);
  expect(lit()).toEqual([screen.getAllByRole('link', { name: /City archive/ })[0]]);
  fireEvent.pointerLeave(number!);
  expect(lit()).toEqual([]);
  fireEvent.focus(screen.getAllByRole('link', { name: /City archive/ })[1]!);
  expect(lit()).toEqual([screen.getAllByRole('button', { name: 'Source 2' })[1]]);
});
