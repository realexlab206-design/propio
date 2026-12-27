import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: {
    default: 'Vibe Coding Arena',
    template: '%s — Vibe Coding Arena',
  },
  description: 'Plateforme communautaire de compétitions de Vibe Coding : challenges, équipes, projets, votes et classements.',
  openGraph: {
    title: 'Vibe Coding Arena',
    description: 'BUILD. CREATE. COMPETE.',
    images: ['/vibe-coding-arena-logo.png'],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <SiteHeader />
        <main className="site-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
