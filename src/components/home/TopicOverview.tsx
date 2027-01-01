import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { getLessons } from '@/lib/content';
import { TOPIC_CONFIGS, TOPIC_IDS } from '@/lib/topic-config';
import { findTopic, UPCOMING_AREAS } from '@/lib/topics';
import type { TopicId } from '@/lib/types';

const ORDERED = [...TOPIC_IDS].sort((a, b) => TOPIC_CONFIGS[a].home.order - TOPIC_CONFIGS[b].home.order);

function TopicPanel({ topic }: { topic: TopicId }) {
  const { title, home, stages, groups } = TOPIC_CONFIGS[topic];
  const lessons = getLessons(topic);
  const count = lessons.filter(({ group }) => groups.includes(group)).length;
  const first = lessons.find(({ slug }) => slug === home.start);
  // Giai đoạn cuối là các trang tổng hợp. Giai đoạn chưa có bài thì bỏ qua
  const steps = stages.slice(0, -1).flatMap((stage, index) => {
    const lesson = lessons.find((item) => item.stage === index);
    return lesson ? [{ title: stage.title, href: lesson.href }] : [];
  });

  return (
    <li className="flex flex-col rounded-xl border border-line bg-bg p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <img src={`/topics/${findTopic(`/${topic}`)?.icon}.svg`} alt="" width={48} height={48} className="size-12 shrink-0" />
        <div>
          <h3 className="text-2xl font-bold leading-tight">
            <Link href={`/${topic}`} className="hover:text-accent">
              {title}
            </Link>
          </h3>
          <p className="mt-1 text-[15px] leading-snug text-muted">{home.audience}</p>
        </div>
      </div>
      <p className="mt-4 max-w-[58ch]">{home.text}</p>

      {/* Trên điện thoại danh sách này quá dài, trang của chủ đề đã có đủ */}
      <ol className="mt-4 hidden grid-cols-2 gap-x-6 border-t border-line pt-3 sm:grid">
        {steps.map((step, index) => (
          <li key={step.href}>
            <Link href={step.href} className="group flex min-h-10 items-center gap-2.5 py-1 text-[15px] leading-snug">
              <span className="w-4 shrink-0 text-muted tabular-nums">{index + 1}.</span>
              <span className="group-hover:text-accent group-hover:underline group-hover:underline-offset-4">{step.title}</span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pt-4">
        {first && (
          <Link href={first.href} className="group inline-flex min-h-11 items-center gap-2 font-semibold text-accent">
            <span className="group-hover:underline group-hover:underline-offset-4">Bắt đầu: {first.title}</span>
            <ArrowRight aria-hidden className="size-4 shrink-0" />
          </Link>
        )}
        <Link href={`/${topic}`} className="inline-flex min-h-11 items-center text-[15px] text-muted hover:text-ink hover:underline hover:underline-offset-4">
          Xem cả {count} bài
        </Link>
      </div>
    </li>
  );
}

/** Các chủ đề ở trang chủ: dành cho ai, gồm những giai đoạn nào, bắt đầu từ bài nào. */
export function TopicOverview() {
  return (
    <section id="chu-de" className="border-t border-line bg-surface">
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:py-20">
        <h2 className="text-3xl font-bold tracking-[-0.01em]">Chọn một chủ đề</h2>
        <p className="mt-2 max-w-[60ch] text-lg text-muted">Mới học thì chọn Backend. Đã đi làm thì chọn thứ bạn đang cần.</p>

        <ul className="mt-8 grid gap-5 lg:grid-cols-2">
          {ORDERED.map((topic) => (
            <TopicPanel key={topic} topic={topic} />
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 text-[15px] text-muted">
          <h3 className="font-sans font-semibold text-ink">Sắp mở</h3>
          <ul className="contents">
            {UPCOMING_AREAS.flatMap((area) => area.topics).map(({ title, icon }) => (
              <li key={title} className="flex items-center gap-2">
                <img src={`/topics/${icon}.svg`} alt="" width={22} height={22} className="size-5.5 opacity-70" />
                {title}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
