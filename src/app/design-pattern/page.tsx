import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { Tile } from '@/components/tiles/Tile';
import { getPatterns } from '@/lib/content';
import { GROUPS, PATTERN_GROUPS } from '@/lib/groups';
import { catalogJsonLd, pageMetadata } from '@/lib/seo';
import { lessonHref } from '@/lib/site';

export const metadata = pageMetadata({
  title: '23 design pattern, ví dụ Java, TypeScript, Python, PHP',
  description: 'Danh mục 23 design pattern của GoF bằng tiếng Việt, chia theo nhóm khởi tạo, cấu trúc và hành vi. Ví dụ bằng Java, TypeScript, Python, PHP.',
  path: '/design-pattern',
});

const GUIDES = [
  { slug: 'nen-tang', label: 'Ôn OOP, SOLID và UML' },
  { slug: 'tong-hop', label: 'Phân biệt các cặp dễ nhầm' },
  { slug: 'on-tap', label: 'Tự kiểm tra kiến thức' },
];

export default function CatalogPage() {
  const patterns = getPatterns();

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
      <JsonLd data={catalogJsonLd()} />
      <h1 className="text-4xl font-bold tracking-[-0.02em] sm:text-5xl">Design Pattern</h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted">
        23 pattern của GoF, chia theo việc chúng giải quyết. Chưa biết nên học gì trước thì xem{' '}
        <Link href="/design-pattern/lo-trinh" className="font-medium text-accent underline underline-offset-4">
          lộ trình
        </Link>
        .
      </p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={lessonHref(guide.slug)}
              className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-4 text-[15px] font-medium hover:border-ink"
            >
              {guide.label}
            </Link>
          </li>
        ))}
      </ul>

      {PATTERN_GROUPS.map((group) => {
        const items = patterns.filter((pattern) => pattern.group === group);
        return (
          <section key={group} data-group={group} className="mt-14 border-t border-line pt-8 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="text-2xl font-bold text-g-deep">{GROUPS[group].label}</h2>
              <p className="mt-1 text-[15px] text-muted">
                {GROUPS[group].summary}
                <span className="block">{items.length} pattern</span>
              </p>
            </div>
            <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:mt-0 xl:grid-cols-3">
              {items.map((pattern) => (
                <li key={pattern.slug}>
                  <Link href={lessonHref(pattern.slug)} className="group flex gap-4 sm:block">
                    <Tile
                      slug={pattern.slug}
                      group={pattern.group}
                      size={104}
                      className="size-20 shrink-0 rounded-md transition-transform duration-300 group-hover:rotate-90 sm:size-26"
                    />
                    <span className="block">
                      <span className="block font-display text-xl font-bold leading-tight group-hover:underline sm:mt-3.5">
                        {pattern.title}
                      </span>
                      <span className="mt-1.5 block text-[15px] leading-relaxed text-muted">{pattern.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
