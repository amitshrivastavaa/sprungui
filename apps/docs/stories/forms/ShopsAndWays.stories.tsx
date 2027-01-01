import type { Meta, StoryObj } from '@storybook/react-vite';
import { DrillMenu, } from '@sprungui/react';

const meta = { title: 'Forms/Shops and ways' } satisfies Meta;
export default meta;
type Story = StoryObj;
export const Drill: Story = { render: () => <DrillMenu label="Player" defaultPath={['words']} items={[{ id: 'words', label: 'Subtitles', items: [{ id: 'da', label: 'Danish', checked: true }, { id: 'look', label: 'How they look', hint: 'Large', items: [{ id: 'l', label: 'Large' }] }] }]} /> };
