'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId, useState } from 'react';
import { lessonHref } from '@/lib/site';
import { TOPIC_CONFIGS } from '@/lib/topic-config';
import type { NavLesson, TopicId } from '@/lib/types';

interface Props {
  topic: TopicId;
  lessons: NavLesson[];
  onNavigate?: () => void;
}

const ROW = 'flex min-h-9 w-full items-center px-3 py-1.5 text-left font-medium max-lg:min-h-11';

/** Khi dùng cần đặt `key={topic}`, vì các giai đoạn đang mở được nhớ theo số thứ tự trong một chủ đề. */
export function LessonNav({ topic, lessons, onNavigate }: Props) {
  const { allLabel, stages } = TOPIC_CONFIGS[topic];
  const pages = [
    { href: `/${topic}`, label: allLabel },
    { href: lessonHref(topic, 'lo-trinh'), label: 'Lộ trình' },
  ];
  const listed = lessons.filter((lesson) => lesson.slug !== 'lo-trinh');
  const id = useId();
  const pathname = usePathname();
  const stageOf = (path: string) => listed.find((lesson) => lesson.href === path)?.stage;

  const [open, setOpen] = useState<ReadonlySet<number | undefined>>(() => new Set([stageOf(pathname)]));
  // Mục vừa bấm sáng lên ngay, không đợi bài mới tải xong. Trang đổi rồi thì bỏ, để nút Back vẫn đúng
  const [clicked, setClicked] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setClicked(null);
    // Chỉ mở thêm, không tự đóng giai đoạn khác, để danh sách không xê dịch dưới con trỏ
    setOpen(new Set([...open, stageOf(pathname)]));
  }
  const activePath = clicked ?? pathname;

  const toggle = (stage: number) => {
    const next = new Set(open);
    if (!next.delete(stage)) next.add(stage);
    setOpen(next);
  };

  return (
    <nav aria-label="Các bài học" className="text-[15px]">
      <ul>
        {pages.map(({ href, label }) => {
          const active = activePath === href;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                onNavigate={() => setClicked(href)}
                aria-current={active ? 'page' : undefined}
                className={`${ROW} ${active ? 'text-accent' : 'hover:text-accent'}`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <hr className="mx-3 my-4 border-line" />
      <ul className="space-y-1">
        {stages.map((stage, index) => {
          const inStage = listed.filter((lesson) => lesson.stage === index);
          if (inStage.length === 0) return null; // giai đoạn chưa có bài
          const expanded = open.has(index);
          return (
            <li key={stage.title}>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`${id}-${index}`}
                onClick={() => toggle(index)}
                className={`${ROW} group cursor-pointer justify-between gap-3`}
              >
                {stage.title}
                <ChevronRight
                  aria-hidden
                  className={`size-4 shrink-0 text-muted transition-transform duration-150 group-hover:text-ink ${expanded ? 'rotate-90' : ''}`}
                />
              </button>
              <ul id={`${id}-${index}`} hidden={!expanded} className="mb-3 ml-3 mt-1 border-l border-line">
                {inStage.map((lesson) => {
                  const active = activePath === lesson.href;
                  return (
                    <li key={lesson.slug}>
                      <Link
                        href={lesson.href}
                        onClick={onNavigate}
                        onNavigate={() => setClicked(lesson.href)}
                        aria-current={active ? 'page' : undefined}
                        className={`-ml-px flex min-h-8 items-center border-l py-1 pl-4 pr-2 leading-snug max-lg:min-h-11 ${
                          active ? 'border-brand text-accent' : 'border-transparent text-muted hover:text-ink'
                        }`}
                      >
                        {lesson.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
