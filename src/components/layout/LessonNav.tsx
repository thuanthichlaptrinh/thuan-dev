'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { lessonHref, STAGES } from '@/lib/site';
import type { LessonMeta } from '@/lib/types';

const PAGES = [
  { href: '/design-pattern', label: 'Tất cả pattern' },
  { href: lessonHref('lo-trinh'), label: 'Lộ trình' },
];

export function LessonNav({ lessons, onNavigate }: { lessons: LessonMeta[]; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Các bài học" className="space-y-6 text-[15px]">
      <ul className="border-b border-line pb-4">
        {PAGES.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-9 items-center rounded-md px-3 py-1.5 font-medium max-lg:min-h-11 ${
                  active ? 'bg-sunken' : 'hover:bg-sunken'
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      {STAGES.map((stage, index) => (
        <div key={stage.title}>
          <p className="mb-1.5 px-3 text-sm font-semibold">{stage.title}</p>
          <ul>
            {lessons
              .filter((lesson) => lesson.stage === index && lesson.slug !== 'lo-trinh')
              .map((lesson) => {
                const active = pathname === lessonHref(lesson.slug);
                return (
                  <li key={lesson.slug} data-group={lesson.group}>
                    <Link
                      href={lessonHref(lesson.slug)}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 leading-snug max-lg:min-h-11 ${
                        active ? 'bg-g-soft font-semibold text-g-deep' : 'text-muted hover:bg-sunken hover:text-ink'
                      }`}
                    >
                      <span aria-hidden className="size-2 shrink-0 rotate-45 bg-g" />
                      {lesson.title}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
