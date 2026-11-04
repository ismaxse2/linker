import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from './button';
import { Textarea } from './textarea';

const meta = {
  title: 'Shared/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  args: { 'aria-label': 'Text', placeholder: 'Write something…' },
  decorators: [
    (Story) => (
      <div className="w-full max-w-sm">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Prefilled: Story = {
  args: {
    defaultValue: Array.from(
      { length: 12 },
      (_, index) => `Line ${index + 1}`,
    ).join('\n'),
  },
};
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Disabled textarea' },
};
export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [value, setValue] = useState('');
    return (
      <div className="space-y-3">
        <Textarea
          {...args}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <Button onClick={() => setValue('')}>Clear</Button>
        <Button onClick={() => setValue('A line of text.\n'.repeat(12))}>
          Fill
        </Button>
      </div>
    );
  },
};
export const FormReset: Story = {
  render: (args) => (
    <form className="space-y-3">
      <Textarea {...args} defaultValue="Initial text" />
      <Button type="reset">Reset</Button>
    </form>
  ),
};
