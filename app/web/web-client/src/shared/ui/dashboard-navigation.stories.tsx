import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DashboardNavigation } from './dashboard-navigation';

const meta = {
  title: 'Shared/DashboardNavigation',
  component: DashboardNavigation,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    nextjs: {
      appDirectory: true,
      navigation: { pathname: '/cards' },
    },
  },
} satisfies Meta<typeof DashboardNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cards: Story = {};
export const CardEditor: Story = {
  parameters: { nextjs: { navigation: { pathname: '/cards/example-card' } } },
};
export const Profile: Story = {
  parameters: { nextjs: { navigation: { pathname: '/profile' } } },
};
export const HiddenOnQrPage: Story = {
  parameters: {
    nextjs: { navigation: { pathname: '/cards/example-card/qr' } },
  },
};
