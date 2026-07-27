'use client';

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { FieldError } from './field-error';
import { OtpInput } from './otp-input';

const meta = {
  title: 'Shared/OtpInput',
  component: OtpInput,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    value: '',
    onChange: () => undefined,
  },
} satisfies Meta<typeof OtpInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function DefaultOtpInput() {
    const [value, setValue] = useState('');

    return (
      <div className="w-96">
        <OtpInput value={value} onChange={setValue} />
      </div>
    );
  },
};

export const Filled: Story = {
  args: {
    value: '123456',
  },
};

export const Error: Story = {
  render: function ErrorOtpInput() {
    const [value, setValue] = useState('123456');

    return (
      <div className="w-96">
        <OtpInput
          value={value}
          error
          aria-describedby="otp-error"
          onChange={setValue}
        />

        <FieldError id="otp-error" className="text-center">
          The verification code is invalid
        </FieldError>
      </div>
    );
  },
};

export const Disabled: Story = {
  args: {
    value: '123',
    disabled: true,
  },
};
