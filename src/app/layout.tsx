import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import { Analytics } from '@vercel/analytics/react';
import { siteConfig } from '@/config';
import './globals.css';

export const metadata: Metadata = {
  title: siteConfig.metadata.title,
  description: siteConfig.metadata.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='en'>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
