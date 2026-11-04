import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PublicCardView } from './public-card-view';
const meta = {
  title: 'Entities/Card/PublicCardView',
  component: PublicCardView,
  args: {
    card: {
      name: 'Personal card',
      title: 'Alex Smith',
      subtitle: 'Designer and developer',
      avatarUrl: null,
      createdAt: '',
      blocks: [
        {
          type: 'TEXT',
          position: 0,
          data: { text: 'About me', variant: 'HEADING' },
        },
        {
          type: 'TEXT',
          position: 1,
          data: {
            text: 'I build useful products.\nAvailable for projects.',
            variant: 'BODY',
          },
        },
        {
          type: 'DIVIDER',
          position: 2,
          data: { variant: 'LINE_WITH_TEXT', text: 'Contacts' },
        },
        {
          type: 'BUTTON',
          position: 3,
          data: {
            buttonType: 'URL',
            title: 'Website',
            value: 'https://example.com',
            icon: 'LINK',
          },
        },
        {
          type: 'BUTTON',
          position: 4,
          data: {
            buttonType: 'EMAIL',
            title: 'Email me',
            value: 'hello@example.com',
            message: 'Hello!',
            icon: 'EMAIL',
          },
        },
        {
          type: 'BUTTON',
          position: 5,
          data: {
            buttonType: 'PHONE',
            title: 'Call me',
            value: '+123456789',
            icon: 'PHONE',
          },
        },
      ],
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-zinc-100 p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PublicCardView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Empty: Story = {
  args: {
    card: { ...meta.args.card, title: null, subtitle: null, blocks: [] },
  },
};
export const LongText: Story = {
  args: {
    card: {
      ...meta.args.card,
      title: 'A long public profile heading that wraps on a narrow screen',
      blocks: [
        {
          type: 'TEXT',
          position: 0,
          data: {
            text: 'Long profile description. '.repeat(20),
            variant: 'BODY',
          },
        },
      ],
    },
  },
};
