import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './axe';

async function start(page: Page) {
  await page.goto('/');
  await page.getByLabel('Scenario').selectOption('Fix a deploy');
  await page.getByLabel('Speed').selectOption('4');
  await expect(page.getByRole('heading', { level: 1, name: 'Deploy Fixer' })).toBeVisible();
}

test('the demo runs the full scenario: tool calls, failure and retry, approval, diff review, handoff', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);

  // A tool call fails and the agent retries it; the retried call still shows the first failure.
  const timeline = page.getByRole('region', { name: 'Run timeline' });
  await expect(timeline.getByText('attempt 2')).toBeVisible({ timeout: 20_000 });
  await timeline.getByRole('button', { name: /run_tests/ }).click();
  await expect(page.getByRole('list', { name: 'Earlier attempts' })).toContainText('Attempt 1 failed: ECONNRESET');

  // The approval takes focus and answers to its shortcut.
  const prompt = page.getByRole('group', { name: /Deploy Fixer wants to run npm install zod@3/ });
  await expect(prompt).toBeFocused({ timeout: 20_000 });
  await expectNoAxeViolations(page);
  // Keys pressed as the prompt appears are ignored; by now a person has had time to read it.
  await page.waitForTimeout(700);
  await page.keyboard.press('a');

  // The diff review blocks until every hunk is decided.
  const review = page.getByRole('region', { name: /Review changes to deploy\/config.yaml/ });
  await expect(review).toBeVisible({ timeout: 20_000 });
  await expectNoAxeViolations(page);
  await review.getByRole('button', { name: 'Accept all' }).click();
  await review.getByRole('button', { name: 'Apply 2 of 2' }).click();

  // The handoff banner takes focus.
  const handoff = page.getByRole('heading', { name: 'Deploy Fixer finished and handed back to you' });
  await expect(handoff).toBeFocused({ timeout: 30_000 });
  await expect(page.getByText('Completed', { exact: false }).first()).toBeVisible();
  await expectNoAxeViolations(page);

  // The inbox drawer opens, is accessible, and closes with Escape.
  await page.getByRole('button', { name: /Needs you/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Inbox' });
  await expect(drawer).toBeVisible();
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('a supervised run: plan, question, checkpoints and permissions', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page);
  await page.getByLabel('Scenario').selectOption('Seed a database');
  await page.getByRole('button', { name: /Start/ }).click({ timeout: 20_000 });

  await page.getByRole('radio', { name: /staging-eu/ }).check({ timeout: 20_000 });
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: /Answer|Send/ }).click();

  const review = page.getByRole('region', { name: /Review changes to seed\/config.yaml/ });
  await review.getByRole('button', { name: 'Accept all' }).click({ timeout: 20_000 });
  await review.getByRole('button', { name: 'Apply 1 of 1' }).click();

  await expect(page.getByRole('heading', { name: 'Order Seeder finished and handed back to you' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('radio', { name: /Database chosen/ }).check();
  await expect(page.getByText('Forget 2 steps: Update the seed config, Load the orders')).toBeVisible();
  await expect(page.getByRole('row', { name: /list_databases/ })).toContainText('1 time');
  await expectNoAxeViolations(page);
});

test('holding stop ends the run and closes what was waiting', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page);
  const prompt = page.getByRole('group', { name: /wants to run npm install zod@3/ });
  await expect(prompt).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: /Hold to stop/ }).click({ delay: 1_300 });
  await expect(prompt).toBeHidden();
  await expect(page.getByText('Stopped').first()).toBeVisible();
  await expectNoAxeViolations(page);
});

test('denying the approval stops the run and hands back', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page);
  const prompt = page.getByRole('group', { name: /wants to run npm install zod@3/ });
  await expect(prompt).toBeVisible({ timeout: 20_000 });
  await prompt.getByRole('button', { name: 'Deny' }).click();
  await expect(page.getByRole('heading', { name: 'Deploy Fixer stopped and handed back to you' })).toBeVisible({ timeout: 20_000 });
});

test('the first story plans a weekend: a second try, a question, a payment, and a message left as a draft', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByLabel('Speed').selectOption('4');
  await page.getByRole('radio', { name: /lemon tree/ }).check({ timeout: 20_000 });
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: /Answer|Send/ }).click();
  await page.getByRole('group', { name: /Trip Planner wants to run Pay €240/ }).getByRole('button', { name: /Allow once/ }).click({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Trip Planner finished and handed back to you' })).toBeVisible({ timeout: 20_000 });
  await expectNoAxeViolations(page);
});
