import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { CardBlockType } from '@/entities/card-block';

import { BlockTypePicker } from './block-type-picker';

const meta = {
  title: 'Features/Cards/BlockTypePicker',
  component: BlockTypePicker,
  tags: ['autodocs'],
  args: { onChange: () => undefined },
  parameters: { layout: 'centered' },
  render: function PickerStory(args) {
    const [value, setValue] = useState<CardBlockType | undefined>(args.value);
    return (
      <div className="w-full max-w-sm">
        <BlockTypePicker {...args} value={value} onChange={setValue} />
      </div>
    );
  },
} satisfies Meta<typeof BlockTypePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Selected: Story = { args: { value: 'TEXT' } };
