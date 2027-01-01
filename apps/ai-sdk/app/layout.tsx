import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import './app.css';
import type { ReactNode } from 'react';

export const metadata = { title: 'Sprung UI with the Vercel AI SDK', description: 'A real model fixes a sample project; Sprung UI shows its run, asks before it changes anything, and lets you stop it.' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
