import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Button, LinkProvider, } from '..';

const go = vi.fn();
/** Stands for a router's link: it goes there itself and keeps the browser from loading the page. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>(function RouterLink({ href, onClick, children, ...props }, ref) {
  return (
    <a
      ref={ref}
      href={href}
      data-router=""
      {...props}
      onClick={(e) => {
        onClick?.(e);
        e.preventDefault();
        go(href);
      }}
    >
      {children}
    </a>
  );
});

it('sends a link button through the app’s router', async () => {
  render(
    <LinkProvider component={RouterLink}>
      <Button href="/practice">Practise</Button>
    </LinkProvider>,
  );
  await userEvent.click(screen.getByRole('link', { name: 'Practise' }));
  expect(go).toHaveBeenCalledWith('/practice');
});

it('leaves links out of the app, and places on the page, to the browser', () => {
  render(
    <LinkProvider component={RouterLink}>
      {['https://example.com', '//example.com', 'mailto:a@example.com', '#top'].map((href) => (
        <Button key={href} href={href}>
          {href}
        </Button>
      ))}
    </LinkProvider>,
  );
  for (const link of screen.getAllByRole('link')) expect(link).not.toHaveAttribute('data-router');
});

it('is a plain link without a provider', () => {
  render(<Button href="/practice">Practise</Button>);
  expect(screen.getByRole('link')).not.toHaveAttribute('data-router');
});
