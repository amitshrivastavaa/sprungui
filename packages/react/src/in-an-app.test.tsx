import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Banner, Combobox, CopyButton, PlanEditor, QuestionCard,
} from './all';

// Faults an app runs into and a page of examples does not: lists that are still loading, two of a kind on one
// page, a server in another country, a clipboard that says no.

const none = () => {};

describe('a list that is still loading', () => {

  it('puts a plan that comes later into the editor, but never over what a person changed', () => {
    const { rerender } = render(<PlanEditor agentName="Ada" steps={[]} onStart={none} />);
    rerender(<PlanEditor agentName="Ada" steps={[{ id: '1', text: 'Read the file' }]} onStart={none} />);
    expect(screen.getByText('Read the file')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /add a step/i }));
    rerender(<PlanEditor agentName="Ada" steps={[{ id: '2', text: 'Write the file' }]} onStart={none} />);
    expect(screen.getByText('Read the file')).toBeInTheDocument();
    expect(screen.queryByText('Write the file')).toBeNull();
  });

  it('chooses the first answer of a question whose answers come later', () => {
    const { rerender } = render(<QuestionCard agentName="Ada" question="Which?" options={[]} onAnswer={none} />);
    rerender(<QuestionCard agentName="Ada" question="Which?" options={[{ value: 'a', label: 'Aisle' }, { value: 'w', label: 'Window' }]} onAnswer={none} />);
    expect(screen.getByRole('radio', { name: 'Aisle' })).toBeChecked();
  });
});

describe('drawn by a server first', () => {
  afterEach(() => vi.restoreAllMocks());

  const hydrate = async (ui: ReactElement, before = none) => {
    const box = document.createElement('div');
    box.innerHTML = renderToString(ui);
    before();
    const said: unknown[] = [];
    vi.spyOn(console, 'error').mockImplementation((...e) => void said.push(e));
    await act(async () => void hydrateRoot(box, ui, { onRecoverableError: (e) => said.push(e) }));
    return { box, said };
  };

  it('takes away a banner this browser has dismissed', async () => {
    const { box, said } = await hydrate(<Banner storageKey="news">News</Banner>, () => localStorage.setItem('news', 'dismissed'));
    localStorage.removeItem('news');
    expect(said).toEqual([]);
    expect(box.textContent).toBe('');
  });
});

describe('copying', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('never says that something was copied when it was not', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: () => Promise.reject(new Error('no')) } });
    const copied = vi.fn();
    render(<CopyButton value="x" label="Copy" onCopy={copied} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy"));
    expect(copied).not.toHaveBeenCalled();
  });

  it('copies the old way on a page without a clipboard', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: undefined });
    const exec = vi.fn(() => true);
    Object.assign(document, { execCommand: exec });
    const copied = vi.fn();
    render(<CopyButton value="x" label="Copy" onCopy={copied} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(copied).toHaveBeenCalledWith('x'));
    expect(exec).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
    Reflect.deleteProperty(document, 'execCommand');
  });
});

it('leaves Enter to the input method while a word is being written', () => {
  const pick = vi.fn();
  render(<Combobox aria-label="City" options={[{ value: 'tokyo', label: '東京' }]} onValueChange={pick} />);
  const field = screen.getByRole('combobox');
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value: '東' } });
  fireEvent.keyDown(field, { key: 'ArrowDown' });
  fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
  expect(pick).not.toHaveBeenCalled();
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(pick).toHaveBeenCalledWith('tokyo');
});
