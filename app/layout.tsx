import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono, Lora } from 'next/font/google';
import { PwaRegister } from '@/components/PwaRegister';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const loraSerif = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-lora',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#09090b',
};

export const metadata: Metadata = {
  title: 'QuickNook — Fast Minimalist Notepad',
  description:
    'Ultra-fast, minimal local-first notepad and checklist workspace inspired by Notesnook.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'QuickNook',
  },
  openGraph: {
    title: 'QuickNook — Fast Minimalist Notepad',
    description:
      'Ultra-fast, minimal local-first notepad and checklist workspace inspired by Notesnook.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QuickNook — Fast Minimalist Notepad',
    description:
      'Ultra-fast, minimal local-first notepad and checklist workspace inspired by Notesnook.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${loraSerif.variable} dark`}
      data-accent="emerald"
      data-surface="obsidian"
      suppressHydrationWarning
    >
      <body
        className="bg-[var(--qn-bg-editor)] text-zinc-900 dark:text-zinc-100 antialiased overflow-hidden"
        suppressHydrationWarning
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
