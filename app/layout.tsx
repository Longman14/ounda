import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import './globals.css';

export const metadata: Metadata = {
  title: 'SpaceScope — understand your disk',
  description: 'Map local storage, find large files, and clean up with care.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="spacescope-token" content="__TOKEN__" />
        <meta name="theme-color" content="#151914" />
      </head>
      <body>{children}</body>
    </html>
  );
}
