import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgentTerminal, } from '@sprungui/react';

const meta = {
  title: 'Harness/Kit',
  tags: ['autodocs'],
  decorators: [(Story) => <div style={{ width: 560, maxWidth: '100%' }}><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const AgentTerminalExample: Story = {
  name: 'AgentTerminal',
  render: () => (
    <AgentTerminal
      title="warehouse"
      commands={[
        { id: '1', command: 'dbt test', output: ['Found 64 tests', { text: '✗ not_null revenue.currency', tone: 'bad' }], status: 'failed', summary: '1 failed' },
        { id: '2', command: 'dbt run', output: ['2 models', { text: '✓ Completed', tone: 'good' }, { text: 'Logs in target/', tone: 'dim' }], status: 'done', summary: '2 models' },
      ]}
    />
  ),
};
