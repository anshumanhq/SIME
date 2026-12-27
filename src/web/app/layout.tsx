import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from './components/AppShell';

export const metadata: Metadata = {
  title: 'SIME — SAREC Campus Social',
  description:
    'Mobile-first campus social network for students of Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur.',
};

const THEME_INIT_SCRIPT = `
  (function () {
    try {
      var saved = window.localStorage.getItem('sime-theme');
      var isDark = saved === 'dark';
      var root = document.documentElement;
      root.classList.toggle('dark', isDark);
      root.dataset.theme = isDark ? 'dark' : 'light';
    } catch (_) {}
  })();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}