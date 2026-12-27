import Link from 'next/link';
import { getLessons } from '@/lib/content';
import { lessonHref } from '@/lib/site';
import { TOPIC_CONFIGS } from '@/lib/topic-config';
import type { TopicId } from '@/lib/types';

/** Lộ trình rút gọn của một chủ đề ở trang chủ. Trang tổng hợp và lộ trình đầy đủ không liệt kê ở đây. */
export function TopicOutline({ topic, className = '' }: { topic: TopicId; className?: string }) {
  const { outline, stages, groups } = TOPIC_CONFIGS[topic];
  const lessons = getLessons(topic).filter((lesson) => groups.includes(lesson.group));
  const shown = stages.map((stage, index) => ({ ...stage, index, lessons: lessons.filter((lesson) => lesson.stage === index) })).filter((stage) => stage.lessons.length > 0);

  return (
    <section className={`border-t border-line ${className}`}>
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-[-0.01em]">{outline.heading}</h2>
            <p className="mt-2 max-w-[60ch] text-muted">{outline.text}</p>
          </div>
          <Link
            href={lessonHref(topic, outline.start.slug)}
            className="inline-flex min-h-11 items-center rounded-md bg-brand-fill px-5 font-semibold text-white hover:bg-brand"
          >
            {outline.start.label}
          </Link>
        </div>

        <ol className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((stage, position) => (
            <li key={stage.title}>
              <h3 className="text-xl font-bold">
                {position + 1}. {stage.title}
              </h3>
              <p className="mt-1 text-[15px] text-muted">{stage.note}</p>
              <ul className="mt-4 divide-y divide-line border-t border-line">
                {stage.lessons.map((lesson) => (
                  <li key={lesson.slug} data-group={lesson.group}>
                    <Link href={lesson.href} className="group flex min-h-11 items-baseline gap-3 py-2.5 leading-snug">
                      <span aria-hidden className="size-2 shrink-0 -translate-y-0.5 rotate-45 bg-g" />
                      <span>
                        <span className="font-semibold group-hover:underline">{lesson.title}</span>
                        <span className="block text-[15px] text-muted">{lesson.hint}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
