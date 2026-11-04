import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { CardBlock } from '@/entities/card-block';

import { reorderBlocks } from '../lib/reorder-blocks';

import { SortableCardBlocks } from './sortable-card-blocks';

const blocks: CardBlock[] = [
  {
    id: 'text',
    cardId: 'card',
    position: 0,
    type: 'TEXT',
    data: { text: 'About me\nDesigner and developer', variant: 'BODY' },
  },
  {
    id: 'button',
    cardId: 'card',
    position: 1,
    type: 'BUTTON',
    data: {
      buttonType: 'URL',
      title: 'Website',
      value: 'https://example.com',
      icon: 'LINK',
    },
  },
  {
    id: 'spacer',
    cardId: 'card',
    position: 2,
    type: 'DIVIDER',
    data: { variant: 'SPACER' },
  },
];
const meta = {
  title: 'Features/Cards/SortableCardBlocks',
  component: SortableCardBlocks,
  args: { blocks, onMove: () => {}, onEdit: () => {} },
  render: function ListStory(args) {
    const [items, setItems] = useState(args.blocks);
    const [edited, setEdited] = useState('');
    return (
      <div className="w-full max-w-[400px] sm:max-w-[496px]">
        <div className="max-h-96 overflow-y-auto bg-[var(--background-secondary)] sm:px-12">
          <div className="bg-white p-6">
            <SortableCardBlocks
              {...args}
              blocks={items}
              onMove={(id, position) =>
                setItems((previous) => reorderBlocks(previous, id, position))
              }
              onEdit={(block) => setEdited(block.id)}
            />
          </div>
        </div>
        <p role="status">
          {args.disabled
            ? 'Saving order…'
            : `Order: ${items.map((b) => b.id).join(', ')}`}
        </p>
        {edited ? <p>Editing: {edited}</p> : null}
      </div>
    );
  },
} satisfies Meta<typeof SortableCardBlocks>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Saving: Story = { args: { disabled: true } };
export const Single: Story = { args: { blocks: blocks.slice(0, 1) } };
export const Empty: Story = { args: { blocks: [] } };
export const LongList: Story = {
  args: {
    blocks: Array.from({ length: 20 }, (_, i) => ({
      ...blocks[i % 3],
      id: `block-${i}`,
      position: i,
    })),
  },
};

export const ExternalHandles: Story = {};
