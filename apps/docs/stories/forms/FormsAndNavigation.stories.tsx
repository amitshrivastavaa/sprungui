import type { Meta, StoryObj } from '@storybook/react-vite';
import { CodeInput, TabBar, } from '@sprungui/react';

const meta = { title: 'Forms/Forms and navigation' } satisfies Meta;
export default meta;
type Story = StoryObj;

const dot = (color: string) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em">
    <circle cx="12" cy="12" r="10" fill={color} />
  </svg>
);
export const Code: Story = { render: () => <CodeInput label="Code" defaultValue="407" /> };
export const CodeFailed: Story = { render: () => <CodeInput label="Code" defaultValue="407193" status="failed" /> };
export const Bottom: Story = { render: () => <TabBar items={['Today', 'Routes', 'Saved', 'You'].map((label) => ({ id: label, label, icon: dot('currentColor') }))} defaultValue="Routes" /> };
