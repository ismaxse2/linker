import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { Card } from '@/entities/card';

import { CardSwitcher } from './card-switcher';

const card: Card = {
  id: 'card-1',
  publicId: 'demo',
  name: 'Personal card',
  title: null,
  subtitle: null,
  avatarUrl: null,
  createdAt: '2026-01-01T00:00:00Z',
};
function MockSwitcher({ mode, current }: { mode: string; current: Card }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const original = window.fetch;
    window.fetch = async (input, options) => {
      if (
        String(input).endsWith('/cards') &&
        (!options?.method || options.method === 'GET')
      ) {
        if (mode === 'loading')
          await new Promise((resolve) => setTimeout(resolve, 10000));
        if (mode === 'error')
          return Response.json({ message: 'Unavailable' }, { status: 500 });
        return Response.json([
          current,
          { ...card, id: 'card-2', name: 'Work card' },
        ]);
      }
      return original(input, options);
    };
    queueMicrotask(() => setReady(true));
    return () => {
      window.fetch = original;
    };
  }, [mode, current]);
  return ready ? (
    <div className="w-64">
      <CardSwitcher card={current} />
    </div>
  ) : null;
}
const meta = {
  title: 'Features/Cards/CardSwitcher',
  component: CardSwitcher,
  parameters: { nextjs: { appDirectory: true }, layout: 'centered' },
  args: { card },
  render: (args, context) => (
    <MockSwitcher
      current={args.card}
      mode={context.parameters.requestMode ?? 'success'}
    />
  ),
} satisfies Meta<typeof CardSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { parameters: { requestMode: 'loading' } };
export const Error: Story = { parameters: { requestMode: 'error' } };
export const LongName: Story = {
  args: {
    card: {
      ...card,
      name: 'A very long personal card name that must be truncated',
    },
  },
};
