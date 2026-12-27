'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { lessonHref } from '@/lib/site';
import { TOPIC_CONFIGS } from '@/lib/topic-config';
import type { NavLesson, TopicId } from '@/lib/types';

interface Props {
  topic: TopicId;
  lessons: NavLesson[];
  onNavigate?: () => void;
}

export function LessonNav({ topic, lessons, onNavigate }: Props) {
  const { allLabel, stages } = TOPIC_CONFIGS[topic];
  const pages = [
    { href: `/${topic}`, label: allLabel },
    { href: lessonHref(topic, 'lo-trinh'), label: 'Lộ trình' },
  ];
  const pathname = usePathname();
  // Mục vừa bấm sáng lên ngay, không đợi bài mới tải xong. Trang đổi rồi thì bỏ, để nút Back vẫn đúng
  const [clicked, setClicked] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setClicked(null);
  }
  const activePath = clicked ?? pathname;

  return (
    <nav aria-label="Các bài học" className="space-y-6 text-[15px]">
      <ul className="border-b border-line pb-4">
        {pages.map(({ href, label }) => {
          const active = activePath === href;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                onNavigate={() => setClicked(href)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-9 items-center rounded-md px-3 py-1.5 font-medium max-lg:min-h-11 ${
                  active ? 'bg-accent-soft font-semibold text-accent' : 'hover:bg-sunken'
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      {stages.map((stage, index) => (
        <div key={stage.title}>
          <p className="mb-1.5 px-3 text-sm font-semibold">{stage.title}</p>
          <ul>
            {lessons
              .filter((lesson) => lesson.stage === index && lesson.slug !== 'lo-trinh')
              .map((lesson) => {
                const active = activePath === lesson.href;
                return (
                  <li key={lesson.slug} data-group={lesson.group}>
                    <Link
                      href={lesson.href}
                      onClick={onNavigate}
                      onNavigate={() => setClicked(lesson.href)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 leading-snug max-lg:min-h-11 ${
                        active ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-sunken hover:text-ink'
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
