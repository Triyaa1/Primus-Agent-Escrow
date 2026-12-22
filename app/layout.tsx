import type { Metadata } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { AppShell } from '@/components/app-shell';
import { EscrowProvider } from '@/components/escrow-provider';
import { ToastProvider } from '@/components/toast-provider';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Primus Agent Escrow — AI-Verified Freelance Escrow',
  description:
    'Trustless freelance escrow where an AI agent verifies deliverables via Primus zkTLS and releases funds on BNB Chain without exposing private files or credentials.',
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: ['/favicon.svg'],
  },
  openGraph: {
    title: 'Primus Agent Escrow — AI-Verified Freelance Escrow',
    description:
      'Trustless freelance escrow where an AI agent verifies deliverables via Primus zkTLS and releases funds on BNB Chain without exposing private files or credentials.',
    type: 'website',
    images: [{ url: '/logo.svg', width: 360, height: 80, alt: 'Primus Agent Escrow' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Primus Agent Escrow — AI-Verified Freelance Escrow',
    description:
      'Trustless freelance escrow where an AI agent verifies deliverables via Primus zkTLS and releases funds on BNB Chain without exposing private files or credentials.',
    images: ['/logo.svg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${plusJakartaSans.variable} ${ibmPlexMono.variable}`}>
      <body suppressHydrationWarning className="font-sans antialiased bg-[#070B14] text-[#F8FAFC]">
        <ToastProvider>
          <EscrowProvider>
            <AppShell>{children}</AppShell>
          </EscrowProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
