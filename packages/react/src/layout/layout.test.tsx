import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Grid, GridItem } from './Grid';
import { Stack } from './Stack';

const steps = (el: Element) => ['base', 'sm', 'md', 'lg'].map((s) => (el as HTMLElement).style.getPropertyValue(`--cr-grid-${s}`));

test('a number of columns grows from one, by two, to all of them', () => {
  const { container, rerender } = render(<Grid columns={4} />);
  expect(steps(container.firstElementChild!)).toEqual(['1', '2', '4', '4']);
  rerender(<Grid columns={1} />);
  expect(steps(container.firstElementChild!)).toEqual(['1', '1', '1', '1']);
});

test('a width that is left out takes the one below it', () => {
  const { container } = render(<Grid columns={{ base: 2, md: 5 }} />);
  expect(steps(container.firstElementChild!)).toEqual(['2', '2', '5', '5']);
});

test('a cell says its span, and full takes the row', () => {
  const { getByText } = render(
    <Grid>
      <GridItem span={2}>two</GridItem>
      <GridItem span="full">all</GridItem>
    </Grid>,
  );
  expect(getByText('two').style.getPropertyValue('--cr-grid-span')).toBe('2');
  expect(getByText('all')).toHaveAttribute('data-full');
});

test('space comes from the scale, and a style of your own wins', () => {
  const { container, rerender } = render(<Stack gap={2} as="ul" />);
  const stack = container.firstElementChild as HTMLElement;
  expect(stack.tagName).toBe('UL');
  expect(stack.style.gap).toBe('var(--cr-space-2)');
  rerender(<Stack as="ul" style={{ gap: 7 }} />);
  expect(stack.style.gap).toBe('7px');
});
