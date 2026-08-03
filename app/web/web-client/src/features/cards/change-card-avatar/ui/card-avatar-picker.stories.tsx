import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CardAvatarPicker } from './card-avatar-picker';

const meta = {
  title: 'Features/Cards/CardAvatarPicker',
  component: CardAvatarPicker,
  parameters: {
    layout: 'centered',
  },
  args: {
    disabled: false,
    onChange: () => undefined,
    onError: () => undefined,
  },
} satisfies Meta<typeof CardAvatarPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  render: function EmptyStory(args) {
    const [avatar, setAvatar] = useState<File>();
    const [error, setError] = useState<string>();

    return (
      <div className="w-80">
        <CardAvatarPicker
          {...args}
          value={avatar}
          onChange={setAvatar}
          onError={setError}
        />

        {error ? (
          <p className="mt-4 text-center text-sm text-[var(--field-error-text)]">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
  render: function DisabledStory(args) {
    return (
      <CardAvatarPicker
        {...args}
        value={undefined}
        onChange={() => undefined}
        onError={() => undefined}
      />
    );
  },
};
