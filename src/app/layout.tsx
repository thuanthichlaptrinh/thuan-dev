import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { LANGUAGE_CSS, LANGUAGE_IDS } from '@/lib/languages';
import { SITE } from '@/lib/site';
import './globals.css';

const body = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-body',
});
const heading = Bricolage_Grotesque({ subsets: ['latin', 'vietnamese'], variable: '--font-heading' });
const code = JetBrains_Mono({ subsets: ['latin', 'vietnamese'], variable: '--font-code' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: tài liệu tiếng Việt cho dev`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, locale: 'vi_VN', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
  ],
};

// Chạy trước khi vẽ trang để không bị nháy sai màu nền hoặc sai ngôn ngữ của ví dụ
const BOOT_SCRIPT = `(function(){var t,c;try{t=localStorage.getItem('theme');c=localStorage.getItem('code')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.documentElement.dataset.theme=t;if(${JSON.stringify(LANGUAGE_IDS)}.indexOf(c)>=0)document.documentElement.dataset.code=c})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${body.variable} ${heading.variable} ${code.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: LANGUAGE_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#noi-dung"
          className="sr-only z-50 rounded bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Tới nội dung chính
        </a>
        <SiteHeader />
        <main id="noi-dung" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
