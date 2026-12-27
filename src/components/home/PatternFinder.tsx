'use client';

import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useMemo, useState } from 'react';
import { InlineCode } from '@/components/InlineCode';
import { fold } from '@/lib/fold';
import { lessonHref } from '@/lib/site';
import { TOPIC_CONFIGS, TOPIC_IDS } from '@/lib/topic-config';
import type { LessonCard, Problem } from '@/lib/types';
import { PatternCity } from './city/PatternCity';

const SUGGESTIONS = ['if/else', 'undo', 'cache', 'database chậm', 'gửi trùng'];
const VISIBLE = 4;

interface Props {
  lessons: LessonCard[];
  /** Bảng vấn đề của từng chủ đề. */
  problems: Problem[][];
  byline: ReactNode;
}

export function PatternFinder({ lessons, problems, byline }: Props) {
  const [query, setQuery] = useState('');
  const [peek, setPeek] = useState<string | null>(null);
  const byHref = useMemo(() => new Map(lessons.map((lesson) => [lesson.href, lesson])), [lessons]);
  // Xen kẽ các chủ đề để danh sách mặc định có đủ mỗi bên
  const all = useMemo(() => {
    const longest = Math.max(...problems.map((list) => list.length));
    return Array.from({ length: longest }, (_, i) => problems.flatMap((list) => list.slice(i, i + 1))).flat();
  }, [problems]);

  const matches = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return all;
    return all.filter(({ text, href }) => {
      const lesson = byHref.get(href);
      const haystack = fold(`${text} ${lesson?.title ?? ''} ${lesson?.hint ?? ''} ${lesson?.description ?? ''}`);
      return words.every((word) => haystack.includes(word));
    });
  }, [query, all, byHref]);

  const searching = query.trim() !== '';
  const lit = new Set(matches.map((match) => match.href));
  const peeked = peek ? byHref.get(peek) : undefined;

  return (
    <section className="mx-auto grid max-w-[1360px] items-start gap-x-14 gap-y-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pb-16 lg:pt-16">
      <div>
        <h1 className="text-[clamp(2.1rem,4.2vw,3.4rem)] font-bold leading-[1.1] tracking-[-0.02em]">
          Code của bạn đang vướng ở đâu?
        </h1>
        <p className="mt-4 max-w-[48ch] text-lg text-muted">
          Mô tả vấn đề để tìm design pattern hoặc giải pháp hệ thống phù hợp, kèm sơ đồ, ví dụ và cái giá phải trả.
        </p>
        {byline}

        <label className="mt-5 flex h-14 items-center gap-3 rounded-lg border-2 border-ink bg-surface px-4 focus-within:border-brand focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent">
          <Search aria-hidden className="size-5 shrink-0 text-muted" />
          <span className="sr-only">Vấn đề bạn đang gặp</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ví dụ: hoàn tác, trạng thái"
            autoComplete="off"
            className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted"
          />
        </label>

        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Gợi ý">
          {SUGGESTIONS.map((word) => {
            const active = query === word;
            return (
              <button
                key={word}
                type="button"
                aria-pressed={active}
                onClick={() => setQuery(active ? '' : word)}
                className={`min-h-9 rounded-md border px-3 text-sm max-sm:min-h-11 ${
                  active ? 'border-brand-fill bg-brand-fill text-white' : 'border-line bg-surface text-muted hover:border-ink hover:text-ink'
                }`}
              >
                {word}
              </button>
            );
          })}
        </div>

        <p role="status" className="sr-only">
          {searching ? `${matches.length} gợi ý` : ''}
        </p>
        <ul className="mt-5 divide-y divide-line border-y border-line lg:min-h-[14.5rem] lg:border-b-0">
          {matches.slice(0, VISIBLE).map(({ text, href }) => {
            const lesson = byHref.get(href);
            if (!lesson) return null;
            return (
              <li key={text} data-group={lesson.group}>
                <Link
                  href={href}
                  onMouseEnter={() => setPeek(href)}
                  onMouseLeave={() => setPeek(null)}
                  className="group flex items-center gap-3 py-3 leading-snug"
                >
                  <span className="min-w-0 flex-1 text-[15px]">
                    <InlineCode text={text} />
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-accent group-hover:underline max-sm:max-w-[38%]">
                    {lesson.title}
                    <ArrowRight aria-hidden className="size-4 shrink-0" />
                  </span>
                </Link>
              </li>
            );
          })}
          {matches.length === 0 && (
            <li className="py-4 text-[15px] text-muted">
              Chưa có gợi ý cho “{query}”. Thử từ ngắn hơn, hoặc xem{' '}
              {TOPIC_IDS.map((topic, i) => (
                <span key={topic}>
                  {i > 0 && ', '}
                  <Link href={`/${topic}`} className="font-medium text-accent underline underline-offset-4">
                    {TOPIC_CONFIGS[topic].title}
                  </Link>
                </span>
              ))}
              .
            </li>
          )}
          {matches.length > VISIBLE && (
            <li className="flex flex-wrap gap-x-5 py-3 text-sm text-muted">
              <span>{searching ? `Còn ${matches.length - VISIBLE} gợi ý khác, xem cả bảng:` : `Xem cả ${all.length} vấn đề:`}</span>
              {TOPIC_IDS.map((topic) => (
                <Link
                  key={topic}
                  href={lessonHref(topic, TOPIC_CONFIGS[topic].problems.slug)}
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  {TOPIC_CONFIGS[topic].title}
                </Link>
              ))}
            </li>
          )}
        </ul>
      </div>

      <div>
        <PatternCity lessons={lessons} matched={searching ? lit : undefined} active={peek} onPeek={setPeek} />
        <p className="mt-3 min-h-[3.25rem] text-[15px] leading-relaxed text-muted" aria-hidden>
          {peeked ? (
            <>
              <strong className="font-semibold text-ink">{peeked.title}.</strong> {peeked.description}
            </>
          ) : (
            peek === '/system-design' ? (
            <>
              <strong className="font-semibold text-ink">System Design.</strong> {TOPIC_CONFIGS['system-design'].catalog.intro}
            </>
          ) : (
            'Mỗi khối là một pattern, dựng theo cấu trúc của nó. Chọn một khối để mở bài, hoặc chọn khu System Design phía sau.'
          )
          )}
        </p>
      </div>
    </section>
  );
}
