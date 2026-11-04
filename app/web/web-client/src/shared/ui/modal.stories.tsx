import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from './button';
import { Modal, type ModalProps } from './modal';

function ModalExample(args: ModalProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open modal</Button>
      <Modal
        {...args}
        open={open}
        onClose={() => setOpen(false)}
        footer={
          args.footer ?? (
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {args.closeDisabled ? 'Finish demo' : 'Cancel'}
            </Button>
          )
        }
      />
    </>
  );
}

const meta = {
  title: 'Shared/Modal',
  component: Modal,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  args: {
    open: false,
    onClose: () => {},
    title: 'Add block',
    children: 'Choose the content for your card.',
  },
  argTypes: {
    open: { control: false },
    footer: { control: false },
    children: { control: false },
  },
  render: (args) => <ModalExample {...args} />,
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BlockForm: Story = {
  args: {
    description: 'Add a link to your card.',
    children: (
      <form
        id="modal-block-demo"
        className="space-y-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="block text-sm">
          Title
          <input
            name="title"
            className="mt-2 block w-full rounded-lg border border-[var(--input-border)] p-3"
            placeholder="My website"
          />
        </label>
        <label className="block text-sm">
          URL
          <input
            name="url"
            type="url"
            className="mt-2 block w-full rounded-lg border border-[var(--input-border)] p-3"
            placeholder="https://example.com"
          />
        </label>
      </form>
    ),
    footer: (
      <Button type="submit" form="modal-block-demo">
        Save block
      </Button>
    ),
  },
};

export const LongContent: Story = {
  args: {
    children: Array.from({ length: 30 }, (_, index) => (
      <p key={index} className="mb-4">
        Block {index + 1}: preview content for the card editor.
      </p>
    )),
  },
};

export const Saving: Story = {
  args: {
    title: 'Saving block',
    description:
      'Closing is disabled while saving. Use Finish demo to reset this example.',
    closeDisabled: true,
    children: <p role="status">Saving changes…</p>,
  },
};
