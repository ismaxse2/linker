import './globals.css';

import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';

import { Providers } from './providers';

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['cyrillic', 'latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Linker',
    template: '%s | Linker',
  },
  description: 'Create and share digital business cards.',
};

type RootLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body className={manrope.variable}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
