import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Field } from './field';
import { FieldError } from './field-error';
import { Input } from './input';
import { Label } from './label';

const meta = {
  title: 'Shared/Field',
  component: Field,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Field className="w-80">
      <Label htmlFor="email">Email</Label>

      <Input id="email" type="email" placeholder="name@example.com" />
    </Field>
  ),
};

export const WithError: Story = {
  render: () => (
    <Field className="w-80">
      <Label htmlFor="email-error-example">Email</Label>

      <Input
        id="email-error-example"
        type="email"
        aria-invalid="true"
        aria-describedby="email-error"
      />

      <FieldError id="email-error">Enter a valid email address</FieldError>
    </Field>
  ),
};
