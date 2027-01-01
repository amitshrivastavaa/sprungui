import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ApprovalPrompt } from './ApprovalPrompt';
import { ToolCallCard } from './ToolCallCard';

const prompt = { action: 'npm install zod@3', target: 'web/package.json', reason: 'Missing dependency' } as const;

/** Moves the clock past the pause in which keys and repeat answers are ignored. */
async function settle(ms = 1100) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

describe('ApprovalPrompt keyboard and repeat answers', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  test('takes focus, is labelled and described, and answers to shortcuts', async () => {
    const user = setup();
    const onAllow = vi.fn();
    const onDeny = vi.fn();
    render(<ApprovalPrompt {...prompt} risk="medium" onAllow={onAllow} onDeny={onDeny} />);

    const group = screen.getByRole('group', { name: /wants to run npm install zod@3 on web\/package.json/ });
    expect(group).toHaveFocus();
    expect(group).toHaveAccessibleDescription('Missing dependency');

    await settle();
    await user.keyboard('a');
    expect(onAllow).toHaveBeenLastCalledWith('once');
    await settle();
    await user.keyboard('{Shift>}A{/Shift}');
    expect(onAllow).toHaveBeenLastCalledWith('always');
    await settle();
    await user.keyboard('d');
    expect(onDeny).toHaveBeenCalledOnce();

    // Modifier combos belong to the browser, not the prompt.
    await settle();
    await user.keyboard('{Control>}a{/Control}');
    expect(onAllow).toHaveBeenCalledTimes(2);
  });

  test.each([
    ['a text field', <textarea key="t" aria-label="Message" />],
    ['an editable element', <div key="e" contentEditable suppressContentEditableWarning role="textbox" aria-label="Message" tabIndex={0} />],
  ])('leaves focus in %s the person is typing in', async (_, field) => {
    const user = setup();
    const onAllow = vi.fn();
    const { rerender } = render(<>{field}</>);
    const box = screen.getByRole('textbox');
    await user.click(box);
    rerender(
      <>
        {field}
        <ApprovalPrompt {...prompt} risk="medium" onAllow={onAllow} />
      </>,
    );
    expect(box).toHaveFocus();
    await settle();
    await user.keyboard('a');
    expect(onAllow).not.toHaveBeenCalled();
  });

  test('ignores keys that were already on their way when it appeared, and letters inside a word', async () => {
    const user = setup();
    const onAllow = vi.fn();
    const onDeny = vi.fn();
    render(<ApprovalPrompt {...prompt} risk="low" onAllow={onAllow} onDeny={onDeny} />);
    await user.keyboard('a');
    await settle();
    await user.keyboard('what did');
    expect(onAllow).not.toHaveBeenCalled();
    expect(onDeny).not.toHaveBeenCalled();
    await settle();
    await user.keyboard('a');
    expect(onAllow).toHaveBeenCalledOnce();
  });

  test('high risk can be denied by key but allowed only with the button', async () => {
    const user = setup();
    const onAllow = vi.fn();
    const onDeny = vi.fn();
    render(<ApprovalPrompt {...prompt} risk="high" allowAlways onAllow={onAllow} onDeny={onDeny} />);
    await settle();
    await user.keyboard('a');
    await settle();
    await user.keyboard('{Shift>}A{/Shift}');
    expect(onAllow).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Allow once' })).not.toHaveAttribute('aria-keyshortcuts');
    await settle();
    await user.keyboard('d');
    expect(onDeny).toHaveBeenCalledOnce();
    await settle();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onAllow).toHaveBeenCalledExactlyOnceWith('once');
  });

  test('a double click, or two different answers at once, answers once', async () => {
    const user = setup();
    const onAllow = vi.fn();
    const onDeny = vi.fn();
    render(<ApprovalPrompt {...prompt} risk="medium" onAllow={onAllow} onDeny={onDeny} />);
    await user.dblClick(screen.getByRole('button', { name: 'Allow once' }));
    await user.click(screen.getByRole('button', { name: 'Deny' }));
    expect(onAllow).toHaveBeenCalledOnce();
    expect(onDeny).not.toHaveBeenCalled();
  });

  test('the second click of a double click does not answer the next prompt', () => {
    const onAllow = vi.fn();
    render(<ApprovalPrompt {...prompt} risk="medium" onAllow={onAllow} />);
    fireEvent.click(screen.getByRole('button', { name: 'Allow once' }), { detail: 2 });
    expect(onAllow).not.toHaveBeenCalled();
  });

  test('stays answered while a promise is pending, and can be answered again once it settles', async () => {
    const user = setup();
    let finish = () => {};
    const onAllow = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<ApprovalPrompt {...prompt} risk="medium" onAllow={onAllow} />);
    const button = screen.getByRole('button', { name: 'Allow once' });
    await user.click(button);
    await settle(5000);
    await user.click(button);
    expect(onAllow).toHaveBeenCalledOnce();
    finish();
    await settle();
    await user.click(button);
    expect(onAllow).toHaveBeenCalledTimes(2);
  });
});

test('ApprovalPrompt buttons expose their shortcuts and work by click', async () => {
  const user = userEvent.setup();
  const onAllow = vi.fn();
  render(<ApprovalPrompt {...prompt} risk="low" onAllow={onAllow} />);
  const always = screen.getByRole('button', { name: 'Always allow' });
  expect(always).toHaveAttribute('aria-keyshortcuts', 'Shift+A');
  await user.click(always);
  expect(onAllow).toHaveBeenCalledWith('always');
});

test('high risk hides Always allow and ignores its shortcut', async () => {
  const user = userEvent.setup();
  const onAllow = vi.fn();
  render(<ApprovalPrompt {...prompt} risk="high" onAllow={onAllow} />);
  expect(screen.queryByRole('button', { name: 'Always allow' })).not.toBeInTheDocument();
  await user.keyboard('{Shift>}A{/Shift}');
  expect(onAllow).not.toHaveBeenCalled();
});

test('after a decision the buttons go and focus moves to the outcome', async () => {
  const user = userEvent.setup();
  function Harness() {
    const [decision, setDecision] = React.useState<'allow-once' | undefined>();
    return <ApprovalPrompt {...prompt} risk="medium" decision={decision} onAllow={() => setDecision('allow-once')} />;
  }
  render(<Harness />);
  await user.click(screen.getByRole('button', { name: 'Allow once' }));
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.getByText('Allowed once').closest('p')).toHaveFocus();
});

test('a prompt that was already decided when it appeared leaves focus alone', () => {
  render(<React.StrictMode><ApprovalPrompt {...prompt} risk="medium" decision="allow-once" /></React.StrictMode>);
  expect(document.body).toHaveFocus();
});

test('ToolCallCard shows the error and retries', async () => {
  const user = userEvent.setup();
  const onRetry = vi.fn();
  render(<ToolCallCard tool="run_tests" status="error" error="ECONNRESET" onRetry={onRetry} input={{ suite: 'deploy' }} />);
  expect(screen.getByRole('heading', { name: 'Tool call: run_tests' })).toBeInTheDocument();
  expect(screen.getByText('ECONNRESET')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledOnce();
});

test('ToolCallCard hides Retry when the failure is not retryable', () => {
  render(<ToolCallCard tool="shell" status="error" error="Permission denied" retryable={false} onRetry={() => {}} />);
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
});

test('deprecated onApprove still works, warns once in development, and onAllow wins when both are set', async () => {
  const user = userEvent.setup();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const onApprove = vi.fn();
  const { unmount } = render(<ApprovalPrompt {...prompt} risk="medium" onApprove={onApprove} />);
  await user.click(screen.getByRole('button', { name: 'Allow once' }));
  expect(onApprove).toHaveBeenCalledWith('once');
  unmount();
  render(<ApprovalPrompt {...prompt} risk="medium" onApprove={onApprove} autoFocus={false} />);
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]?.[0]).toMatch(/onApprove` is deprecated.*onAllow/);

  const onAllow = vi.fn();
  render(<ApprovalPrompt {...prompt} action="other" risk="low" onApprove={onApprove} onAllow={onAllow} autoFocus={false} />);
  await user.click(screen.getAllByRole('button', { name: 'Always allow' }).at(-1)!);
  expect(onAllow).toHaveBeenCalledWith('always');
  expect(onApprove).toHaveBeenCalledTimes(1);
  warn.mockRestore();
});

import * as React from 'react';
