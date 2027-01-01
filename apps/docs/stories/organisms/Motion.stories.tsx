import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, RollingNumber, StreamText } from '@sprungui/react';

const meta = { title: 'Organisms/Motion' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const NumbersAndText: Story = {
  render: function NumbersAndText() {
    const [spent, setSpent] = useState(128.4);
    const words = 'The build stops because zod is missing. I can add it, but I will ask you first.'.split(' ');
    const [count, setCount] = useState(5);
    return (
      <div style={{ display: 'grid', justifyItems: 'start', gap: 16 }}>
        <RollingNumber value={spent} format={{ style: 'currency', currency: 'USD' }} />
        <Button onClick={() => setSpent(spent + 13.37)}>Spend more</Button>
        <StreamText text={words.slice(0, count).join(' ')} streaming={count < words.length} />
        <Button onClick={() => setCount(count < words.length ? count + 4 : 1)}>Write more</Button>
      </div>
    );
  },
};
