import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { Card } from '@/entities/card';
import { Button } from '@/shared/ui';

import { EditCardProfileDialog } from './edit-card-profile-dialog';

const profile: Card = {
  id: 'profile-demo',
  publicId: 'demo',
  name: 'My card',
  title: 'Alex Smith',
  subtitle: 'Designer and developer',
  avatarUrl: null,
  createdAt: '2026-01-01T00:00:00Z',
};

const meta = {
  title: 'Features/Cards/EditCardProfileDialog',
  component: EditCardProfileDialog,
  args: {
    open: false,
    card: profile,
    initialFocus: 'title',
    onClose: () => {},
    onSaved: () => {},
  },
  render: function ProfileStory(args, context) {
    const [card, setCard] = useState(args.card);
    const [open, setOpen] = useState(false);
    const [version, setVersion] = useState(0);
    useEffect(() => {
      const original = window.fetch;
      window.fetch = async (input, options) => {
        if (
          String(input).endsWith('/cards/profile-demo/profile') &&
          options?.method === 'PATCH'
        ) {
          if (context.parameters.profileRequest === 'saving')
            await new Promise((resolve) => setTimeout(resolve, 2500));
          if (context.parameters.profileRequest === 'error')
            return Response.json(
              { message: 'Demo: profile could not be saved.' },
              { status: 500 },
            );
          return Response.json({
            ...args.card,
            ...JSON.parse(String(options.body)),
          });
        }
        return original(input, options);
      };
      return () => {
        window.fetch = original;
      };
    }, [args.card, context.parameters.profileRequest]);
    return (
      <>
        <Button
          onClick={() => {
            setVersion((value) => value + 1);
            setOpen(true);
          }}
        >
          Edit profile
        </Button>
        <p className="mt-3">Title: {card.title || '(empty)'}</p>
        <p>Subtitle: {card.subtitle || '(empty)'}</p>
        <EditCardProfileDialog
          {...args}
          key={version}
          card={card}
          open={open}
          onClose={() => setOpen(false)}
          onSaved={setCard}
        />
      </>
    );
  },
} satisfies Meta<typeof EditCardProfileDialog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Filled: Story = {};
export const SubtitleFocus: Story = { args: { initialFocus: 'subtitle' } };
export const Empty: Story = {
  args: { card: { ...profile, title: null, subtitle: null } },
};
export const Saving: Story = { parameters: { profileRequest: 'saving' } };
export const Error: Story = { parameters: { profileRequest: 'error' } };
