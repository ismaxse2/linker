import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Input } from './input';
import { Label } from './label';

const meta = {
  title: 'Shared/Label',
  component: Label,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'Email',
  },
};

export const WithRequiredMark: Story = {
  args: {
    children: (
      <>
        Password <span aria-hidden="true">*</span>
      </>
    ),
  },
};

export const WithInput: Story = {
  render: () => (
    <div className="w-80">
      <Label htmlFor="email">Email</Label>

      <Input
        id="email"
        type="email"
        placeholder="name@example.com"
        className="mt-2"
      />
    </div>
  ),
};
