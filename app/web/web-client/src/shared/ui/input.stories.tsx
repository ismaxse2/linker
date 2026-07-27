import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Eye, EyeOff } from 'lucide-react';

import { cn } from '@/shared/lib';

import { Input } from './input';

const meta = {
  title: 'Shared/Input',
  component: Input,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    placeholder: 'Enter value',
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: 'Disabled value',
  },
};

export const Password: Story = {
  render: function PasswordInput() {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    const actionLabel = isPasswordVisible ? 'Hide password' : 'Show password';

    return (
      <Input
        type={isPasswordVisible ? 'text' : 'password'}
        placeholder="Enter password"
        endAction={
          <button
            type="button"
            aria-label={actionLabel}
            title={actionLabel}
            className={cn(
              'cursor-pointer text-[var(--input-action)] transition',
              'hover:text-[var(--input-action-hover)]',
              'focus-visible:outline-2 focus-visible:outline-offset-2',
            )}
            onClick={() => {
              setIsPasswordVisible((currentValue) => !currentValue);
            }}
          >
            {isPasswordVisible ? (
              <EyeOff aria-hidden="true" size={18} />
            ) : (
              <Eye aria-hidden="true" size={18} />
            )}
          </button>
        }
      />
    );
  },
};
