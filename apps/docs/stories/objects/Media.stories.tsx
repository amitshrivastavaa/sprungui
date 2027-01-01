import type { Meta, StoryObj } from '@storybook/react-vite';
import { CompareSlider, } from '@sprungui/react';

const meta = { title: 'Objects/Media and boxes' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

// Pictures drawn here, so that a story never waits for a file.
const art = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><rect width="400" height="400" fill="${a}"/><circle cx="200" cy="210" r="110" fill="${b}"/></svg>`)}`;
const sun = art('#ffd66b', '#1f57d6');
const rose = art('#ffb9bd', '#c8402b');
export const CompareSliderStory: Story = {
  render: () => <CompareSlider label="Before and after" names={['Before', 'After']} before={<img src={sun} alt="Before" />} after={<img src={rose} alt="After" />} />,
};
