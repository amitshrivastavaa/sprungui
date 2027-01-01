import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Sidebar } from './molecules/Sidebar';
import { Tour } from './navigation/Tour';

test('a closed group of the sidebar is out of reach', () => {
  render(
    <Sidebar
      label="Main"
      groups={[
        { title: 'Work', collapsible: true, defaultOpen: true, items: [{ label: 'Runs', href: '/runs' }] },
        { title: 'Team', collapsible: true, items: [{ label: 'People', href: '/people' }] },
      ]}
    />,
  );
  expect(screen.getByText('Runs').closest('[inert]')).toBeNull();
  expect(screen.getByText('People').closest('[inert]')).not.toBeNull();
});

test('the app under a tour can only be used once the tour is over', () => {
  const stops = [{ target: 'new', title: 'New', text: 'Start here' }];
  const app = <button data-tour="new">New run</button>;
  const { rerender } = render(<Tour label="Welcome" stops={stops} at={0}>{app}</Tour>);
  expect(screen.getByText('New run').parentElement).toHaveAttribute('inert');
  rerender(<Tour label="Welcome" stops={stops} at={null}>{app}</Tour>);
  expect(screen.getByText('New run').parentElement).not.toHaveAttribute('inert');
});
