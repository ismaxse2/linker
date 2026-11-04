import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QrCode, Trash2 } from 'lucide-react';

import { Button } from './button';

const meta = {
  title: 'Shared/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    children: 'Button',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'link', 'ghost'],
    },
    loading: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
  },
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    variant: 'primary',
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
  },
};

export const Link: Story = {
  args: {
    variant: 'link',
    children: 'Send code again',
  },
};

export const Loading: Story = {
  args: {
    variant: 'primary',
    loading: true,
    children: 'Loading...',
  },
};

export const SecondaryLoading: Story = {
  args: {
    variant: 'secondary',
    loading: true,
    children: 'Loading...',
  },
};

export const LinkLoading: Story = {
  args: {
    variant: 'link',
    loading: true,
    children: 'Sending...',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const FullWidth: Story = {
  args: {
    className: 'w-full',
    children: 'Full width button',
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

export const Ghost: Story = { args: { variant: 'ghost' } };
export const GhostDisabled: Story = {
  args: { variant: 'ghost', disabled: true },
};
export const GhostIcon: Story = {
  args: {
    variant: 'ghost',
    'aria-label': 'Delete block',
    className: 'size-10 p-0 text-[var(--text-error)]',
    children: <Trash2 className="size-5" aria-hidden="true" />,
  },
};

export const AsLink: Story = {
  args: {
    asChild: true,
    children: <a href="#destination">Go to destination</a>,
  },
};
export const AsLinkWithIcon: Story = {
  args: {
    asChild: true,
    variant: 'ghost',
    children: (
      <a href="#destination">
        <QrCode className="size-4" aria-hidden="true" />
        Get link
      </a>
    ),
  },
};
export const DisabledLink: Story = { args: { ...AsLink.args, disabled: true } };
export const LoadingLink: Story = { args: { ...AsLink.args, loading: true } };
export const DisabledChildHandler: Story = {
  args: {
    asChild: true,
    disabled: true,
    children: (
      <a
        href="#destination"
        onClick={() => {
          throw new Error('Disabled child handler must not run');
        }}
      >
        Disabled child
      </a>
    ),
  },
};
