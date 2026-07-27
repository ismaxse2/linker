import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { FieldError } from './field-error';

const meta = {
  title: 'Shared/FieldError',
  component: FieldError,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'This field is required',
  },
} satisfies Meta<typeof FieldError>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
