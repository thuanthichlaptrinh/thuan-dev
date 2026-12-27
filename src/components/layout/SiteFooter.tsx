import Link from 'next/link';
import { SITE } from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-6 text-sm text-muted sm:px-6">
        <p>{SITE.name}. Tài liệu tiếng Việt cho dev.</p>
        <nav aria-label="Cuối trang" className="flex flex-wrap gap-x-6">
          <Link href="/design-pattern" className="py-2 hover:text-ink">Design Pattern</Link>
          <Link href="/system-design" className="py-2 hover:text-ink">System Design</Link>
          <Link href="/backend" className="py-2 hover:text-ink">Backend</Link>
          <Link href="/co-so-du-lieu" className="py-2 hover:text-ink">Cơ sở dữ liệu</Link>
          <Link href="/#chu-de" className="py-2 hover:text-ink">Các chủ đề</Link>
        </nav>
      </div>
    </footer>
  );
}
