import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CardQr } from './card-qr';
const meta = {
  title: 'Features/Cards/CardQr',
  component: CardQr,
  args: { name: 'Personal card', url: 'https://example.com/c/public-123' },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-md p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CardQr>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const HomeScreenInstructions: Story = {
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>(
      'button[aria-controls]',
    );
    trigger?.click();
  },
};
export const LongName: Story = {
  args: {
    name: 'A very long name for a personal business card that should wrap',
  },
};
