import type { Meta, StoryObj } from '@storybook/react-vite';
import { AmountPad, Stepper, Tour, } from '@sprungui/react';

const meta = { title: 'Forms/Pickers and pages' } satisfies Meta;
export default meta;
type Story = StoryObj;
export const Count: Story = { render: () => <Stepper label="Plates" defaultValue={3}><svg viewBox="0 0 48 48" width="48"><circle cx="24" cy="24" r="20" fill="#d9964a" /></svg></Stepper> };
export const Amount: Story = { render: () => <AmountPad label="Send to Ada" hint="You have €1,840.20" defaultValue="128.5" /> };
export const Walk: Story = { render: () => <Tour label="New here" stops={[{ target: 'rain', title: 'It knows about rain', text: 'Wet beds drop off the list.' }, { target: 'add', title: 'Sow something', text: 'Say what and where.' }]}><div style={{ height: 320, padding: 24 }}><button type="button" data-tour="rain">6 mm</button> <button type="button" data-tour="add">Sow</button></div></Tour> };
