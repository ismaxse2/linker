import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { Card } from '@/entities/card';

import { CardActions } from './card-actions';
const card: Card = {
  id: 'manage-demo',
  publicId: 'demo',
  name: 'Personal card',
  title: null,
  subtitle: null,
  avatarUrl: null,
  createdAt: '2026-01-01T00:00:00Z',
};
function Demo({ initial, mode }: { initial: Card; mode: string }) {
  const [current, setCurrent] = useState(initial);
  const [ready, setReady] = useState(false);
  const [calls, setCalls] = useState(0);
  useEffect(() => {
    const original = window.fetch;
    window.fetch = async (input, options) => {
      if (String(input).endsWith('/cards/manage-demo')) {
        setCalls((value) => value + 1);
        if (mode === 'saving')
          await new Promise((resolve) => setTimeout(resolve, 2000));
        if (mode === 'error')
          return Response.json(
            { message: 'Demo request failed.' },
            { status: 500 },
          );
        if (options?.method === 'DELETE')
          return new Response(null, { status: 204 });
        return Response.json({
          ...initial,
          ...JSON.parse(String(options?.body)),
        });
      }
      return original(input, options);
    };
    queueMicrotask(() => setReady(true));
    return () => {
      window.fetch = original;
    };
  }, [initial, mode]);
  return ready ? (
    <div className="flex items-center gap-1">
      <span className="max-w-[200px] truncate">{current.name}</span>
      <CardActions card={current} onRenamed={setCurrent} />
      <p>Requests: {calls}</p>
    </div>
  ) : null;
}
const meta = {
  title: 'Features/Cards/CardActions',
  component: CardActions,
  parameters: { nextjs: { appDirectory: true }, layout: 'centered' },
  args: { card, onRenamed: () => {} },
  render: (args, context) => (
    <Demo
      initial={args.card}
      mode={context.parameters.requestMode ?? 'success'}
    />
  ),
} satisfies Meta<typeof CardActions>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const LongName: Story = {
  args: {
    card: { ...card, name: 'A very long name for a personal business card' },
  },
};
export const Saving: Story = { parameters: { requestMode: 'saving' } };
export const Error: Story = { parameters: { requestMode: 'error' } };
