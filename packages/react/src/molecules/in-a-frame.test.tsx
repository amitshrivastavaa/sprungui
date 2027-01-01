import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Button, Combobox, Dialog, DialogContent, Menu, MenuContent, MenuItem, MenuTrigger, MultiSelect, OverlayFrame, Popover, Tooltip } from '../all';

// A preview in a frame, with the controls for it on the page around it.
const tick = () => act(() => new Promise((done) => setTimeout(done, 20)));

it.each([
  [
    'Leave the table?',
    <Dialog key="d" defaultOpen>
      <DialogContent title="Leave the table?" />
    </Dialog>,
  ],
  [
    'Share',
    <Popover key="p" title="Share" trigger={<Button>Open</Button>} defaultOpen>
      Body
    </Popover>,
  ],
  [
    'Edit',
    <Menu key="m" defaultOpen>
      <MenuTrigger>More</MenuTrigger>
      <MenuContent>
        <MenuItem>Edit</MenuItem>
      </MenuContent>
    </Menu>,
  ],
])('%s stays open in its frame while the page around it is used', async (words, overlay) => {
  render(
    <>
      <input aria-label="Outside" />
      <OverlayFrame>{overlay}</OverlayFrame>
    </>,
  );
  await tick();
  const outside = screen.getByLabelText('Outside');
  fireEvent.pointerDown(outside);
  act(() => outside.focus());
  await tick();
  expect(screen.getByText(words)).toBeInTheDocument();
  expect(outside).toHaveFocus();
});

it('a dialog in a frame that closes leaves the focus where someone is working', async () => {
  const both = (open: boolean) => (
    <>
      <input aria-label="Outside" />
      <OverlayFrame>
        <Dialog open={open}>
          <DialogContent title="Leave the table?" />
        </Dialog>
      </OverlayFrame>
    </>
  );
  const { rerender } = render(both(true));
  await tick();
  act(() => screen.getByLabelText('Outside').focus());
  rerender(both(false));
  await tick();
  expect(screen.queryByText('Leave the table?')).toBeNull();
  expect(screen.getByLabelText('Outside')).toHaveFocus();
});

it('a field that is switched off shows no list', () => {
  const options = [{ value: 'a', label: 'Lisbon' }];
  render(
    <>
      <Combobox aria-label="One" options={options} defaultOpen disabled />
      <MultiSelect aria-label="Many" options={options} value={[]} onValueChange={() => {}} defaultOpen disabled />
    </>,
  );
  expect(screen.queryByRole('listbox')).toBeNull();
});

it('a tooltip with nothing to say shows nothing', () => {
  render(
    <Tooltip content="" defaultOpen>
      <button type="button">Undo</button>
    </Tooltip>,
  );
  expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  expect(screen.queryByRole('tooltip')).toBeNull();
});
