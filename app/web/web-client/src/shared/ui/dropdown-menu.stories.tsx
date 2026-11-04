import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { EllipsisVertical, Pencil, Trash2 } from 'lucide-react';

import { DropdownMenu } from './dropdown-menu';
const meta = {
  title: 'Shared/DropdownMenu',
  component: DropdownMenu,
  parameters: { layout: 'centered' },
  args: {
    label: 'Card actions',
    trigger: <EllipsisVertical className="size-5" />,
    items: [
      {
        id: 'rename',
        label: 'Rename',
        icon: <Pencil className="size-4" />,
        onSelect: () => {},
      },
      {
        id: 'delete',
        label: 'Delete',
        icon: <Trash2 className="size-4" />,
        destructive: true,
        onSelect: () => {},
      },
    ],
  },
} satisfies Meta<typeof DropdownMenu>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
