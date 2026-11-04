import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from '@/shared/ui';

import { CardBlockDialog } from './card-block-dialog';

const meta = {
  title: 'Features/Cards/CardBlockDialog',
  component: CardBlockDialog,
  args: {
    open: false,
    type: 'TEXT',
    onClose: () => {},
    onSave: async () => {},
    onDelete: async () => {},
  },
  render: function DialogStory(args) {
    const [open, setOpen] = useState(false);
    const [version, setVersion] = useState(0);
    return (
      <>
        <Button
          onClick={() => {
            setVersion((value) => value + 1);
            setOpen(true);
          }}
        >
          Add block
        </Button>
        <CardBlockDialog
          {...args}
          key={version}
          open={open}
          onClose={() => setOpen(false)}
        />
      </>
    );
  },
} satisfies Meta<typeof CardBlockDialog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Text: Story = {};
export const ButtonBlock: Story = { args: { type: 'BUTTON' } };
export const Divider: Story = { args: { type: 'DIVIDER' } };
export const EditText: Story = {
  args: {
    type: 'TEXT',
    block: {
      id: 'text',
      cardId: 'card',
      position: 0,
      type: 'TEXT',
      data: { text: 'About me\nDesigner and developer', variant: 'HEADING' },
    },
  },
};
export const EditEmail: Story = {
  args: {
    type: 'BUTTON',
    block: {
      id: 'email',
      cardId: 'card',
      position: 1,
      type: 'BUTTON',
      data: {
        buttonType: 'EMAIL',
        title: 'Contact me',
        subtitle: 'Discuss a project',
        value: 'hello@example.com',
        message: 'Hello! I would like to discuss a project.',
        icon: 'EMAIL',
      },
    },
  },
};
export const EditDivider: Story = {
  args: {
    type: 'DIVIDER',
    block: {
      id: 'divider',
      cardId: 'card',
      position: 2,
      type: 'DIVIDER',
      data: { variant: 'LINE_WITH_TEXT', text: 'Contacts' },
    },
  },
};
export const Saving: Story = {
  args: { onSave: () => new Promise((resolve) => setTimeout(resolve, 3000)) },
};
export const Error: Story = {
  args: {
    onSave: async () => {
      throw new globalThis.Error('Demo error');
    },
  },
};

export const Deleting: Story = {
  args: {
    ...EditText.args,
    onDelete: () => new Promise((resolve) => setTimeout(resolve, 2500)),
  },
};
export const DeleteError: Story = {
  args: {
    ...EditText.args,
    onDelete: async () => {
      throw new globalThis.Error('Demo delete error');
    },
  },
};
