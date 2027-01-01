import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { CheckpointRewind, DiffReview, KillSwitch, PermissionLedger, PlanEditor, QuestionCard, ToolCallCard,
} from '..';

const none = () => {};
afterEach(() => void vi.useRealTimers());

test('CheckpointRewind goes back to the checkpoint on cancel', async () => {
  render(<CheckpointRewind checkpoints={[{ id: 'b', label: 'Tests' }, { id: 'a', label: 'Start' }]} onRewind={none} />);
  await userEvent.click(screen.getByRole('radio', { name: /Start/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('radio', { name: /Start/ })).toHaveFocus();
});

test('DiffReview puts the focus on the result once applied', async () => {
  function Review() {
    const [applied, setApplied] = useState<{ accepted: string[]; rejected: string[] }>();
    return <DiffReview file="a.ts" hunks={[{ id: 'h', header: '@@', lines: [] }]} applied={applied} onApply={setApplied} />;
  }
  render(<Review />);
  await userEvent.click(screen.getByRole('button', { name: 'Accept all' }));
  await userEvent.click(screen.getByRole('button', { name: 'Apply 1 of 1' }));
  expect(document.activeElement).toHaveTextContent('Applied 1 of 1 hunks');
});

test('KillSwitch announces the stop in a region that was there, and keeps the focus both ways', async () => {
  vi.useFakeTimers();
  function Switch() {
    const [stopped, setStopped] = useState(false);
    return <KillSwitch stopped={stopped} onStop={() => setStopped(true)} onResume={() => setStopped(false)} />;
  }
  render(<Switch />);
  const status = screen.getByRole('status');
  const button = screen.getByRole('button');
  button.focus();
  fireEvent.keyDown(button, { key: ' ' });
  act(() => void vi.advanceTimersByTime(1000));
  expect(status).toHaveTextContent('Agent stopped');
  expect(status).toHaveFocus();
  screen.getByRole('button', { name: 'Resume run' }).focus();
  fireEvent.click(screen.getByRole('button', { name: 'Resume run' }));
  expect(screen.getByRole('button', { name: 'Hold to stop' })).toHaveFocus();
});

test('PermissionLedger moves the focus to the undo line and back', async () => {
  function Ledger() {
    const [revoked, setRevoked] = useState(false);
    return <PermissionLedger permissions={[{ id: 'a', tool: 'push', agent: 'Ada', scope: 'All', granted: 'Today', uses: 1, revoked }]} onRevoke={() => setRevoked(true)} onRestore={() => setRevoked(false)} />;
  }
  render(<Ledger />);
  await userEvent.click(screen.getByRole('button', { name: 'Revoke push for Ada' }));
  expect(screen.getByRole('status')).toHaveFocus();
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Revoke push for Ada' })).toHaveFocus();
});

test('PlanEditor keeps the focus through remove, restore and an added step that is given up', async () => {
  render(<PlanEditor agentName="Ada" steps={[{ id: '1', text: 'Read' }, { id: '2', text: 'Write' }]} onStart={none} />);
  await userEvent.click(screen.getByRole('button', { name: 'Remove step 1' }));
  expect(screen.getByRole('button', { name: 'Restore' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Edit step 1: Read' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Add a step' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Add a step' })).toHaveFocus();
});

test('PlanEditor lets the focus go on when a step loses it', async () => {
  render(
    <>
      <PlanEditor agentName="Ada" steps={[{ id: '1', text: 'Read' }]} onStart={none} />
      <input aria-label="Next" />
    </>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Edit step 1: Read' }));
  await userEvent.click(screen.getByRole('textbox', { name: 'Next' }));
  expect(screen.getByRole('textbox', { name: 'Next' })).toHaveFocus();
});

test('QuestionCard puts the focus on the answer', async () => {
  function Card() {
    const [answer, setAnswer] = useState<string>();
    return <QuestionCard agentName="Ada" question="Which?" options={[{ value: 'a', label: 'Main' }]} onAnswer={setAnswer} {...(answer !== undefined && { answer })} />;
  }
  render(<Card />);
  await userEvent.click(screen.getByRole('button', { name: 'Answer' }));
  expect(document.activeElement).toHaveTextContent('You answered Main');
});

test('ToolCallCard keeps the focus after Retry', async () => {
  function Card() {
    const [status, setStatus] = useState<'error' | 'running'>('error');
    return <ToolCallCard tool="push" status={status} onRetry={() => setStatus('running')} />;
  }
  render(<Card />);
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('article')).toHaveFocus();
});
