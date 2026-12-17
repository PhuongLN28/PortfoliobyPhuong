import type { Metadata, Viewport } from 'next';
import '@phuong/ui/fonts.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Studio', template: '%s · Studio' },
  description: 'Private writing space for phuong.ai',
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { themeColor: '#FAFAF7' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-bg font-sans text-text antialiased">{children}</body>
    </html>
  );
}
