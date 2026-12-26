'use client';

import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { InlineCode } from '@/components/InlineCode';
import { Tile } from '@/components/tiles/Tile';
import { fold } from '@/lib/fold';
import { lessonHref } from '@/lib/site';
import type { LessonMeta, Problem } from '@/lib/types';

const SUGGESTIONS = ['if/else', 'undo', 'cache', 'constructor', 'thư viện'];
const VISIBLE = 4;

export function PatternFinder({ lessons, problems }: { lessons: LessonMeta[]; problems: Problem[] }) {
  const [query, setQuery] = useState('');
  const [peek, setPeek] = useState<string | null>(null);
  const bySlug = useMemo(() => new Map(lessons.map((lesson) => [lesson.slug, lesson])), [lessons]);

  const matches = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return problems;
    return problems.filter(({ text, slug }) => {
      const lesson = bySlug.get(slug);
      const haystack = fold(`${text} ${lesson?.title ?? ''} ${lesson?.hint ?? ''} ${lesson?.description ?? ''}`);
      return words.every((word) => haystack.includes(word));
    });
  }, [query, problems, bySlug]);

  const searching = query.trim() !== '';
  const lit = new Set(matches.map((match) => match.slug));
  const peeked = peek ? bySlug.get(peek) : undefined;

  return (
    <section className="mx-auto grid max-w-[1360px] items-start gap-x-14 gap-y-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pb-16 lg:pt-16">
      <div>
        <h1 className="text-[clamp(2.1rem,4.2vw,3.4rem)] font-bold leading-[1.1] tracking-[-0.02em]">
          Code của bạn đang vướng ở đâu?
        </h1>
        <p className="mt-4 max-w-[48ch] text-lg text-muted">
          Mô tả vấn đề để tìm design pattern phù hợp. Mỗi bài có ví dụ Java chạy được, sơ đồ và bài tập.
        </p>

        <label className="mt-7 flex h-14 items-center gap-3 rounded-lg border-2 border-ink bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent">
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
                  active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:border-ink hover:text-ink'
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
          {matches.slice(0, VISIBLE).map(({ text, slug }) => {
            const lesson = bySlug.get(slug);
            if (!lesson) return null;
            return (
              <li key={slug} data-group={lesson.group}>
                <Link
                  href={lessonHref(slug)}
                  onMouseEnter={() => setPeek(slug)}
                  onMouseLeave={() => setPeek(null)}
                  className="group flex items-center gap-3 py-3 leading-snug"
                >
                  <span className="min-w-0 flex-1 text-[15px]">
                    <InlineCode text={text} />
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-g-deep group-hover:underline max-sm:max-w-[38%]">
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
              <Link href="/design-pattern" className="font-medium text-accent underline underline-offset-4">
                tất cả pattern
              </Link>
              .
            </li>
          )}
          {matches.length > VISIBLE && (
            <li className="py-3 text-sm">
              <Link
                href="/design-pattern/tong-hop#1-chọn-pattern-theo-vấn-đề"
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                {searching ? `Còn ${matches.length - VISIBLE} gợi ý khác, xem cả bảng` : `Xem cả ${problems.length} vấn đề`}
              </Link>
            </li>
          )}
        </ul>
      </div>

      <div>
        <ul className="grid grid-cols-6 overflow-hidden rounded-lg bg-sunken" onMouseLeave={() => setPeek(null)}>
          {lessons.map((lesson) => {
            const dim = searching ? !lit.has(lesson.slug) : false;
            return (
              <li key={lesson.slug} className="relative">
                <Link
                  href={lessonHref(lesson.slug)}
                  aria-label={lesson.title}
                  onMouseEnter={() => setPeek(lesson.slug)}
                  onFocus={() => setPeek(lesson.slug)}
                  onBlur={() => setPeek(null)}
                  className={`-mb-px -mr-px block transition-[opacity,scale] duration-300 focus-visible:relative focus-visible:z-10 focus-visible:-outline-offset-4 ${
                    dim && peek !== lesson.slug ? 'scale-[0.82] opacity-20' : ''
                  }`}
                >
                  <Tile slug={lesson.slug} group={lesson.group} className="block" />
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 min-h-[3.25rem] text-[15px] leading-relaxed text-muted" aria-hidden>
          {peeked ? (
            <>
              <strong className="font-semibold text-ink">{peeked.title}.</strong> {peeked.description}
            </>
          ) : (
            'Mỗi viên gạch là một bài. Hoa văn vẽ theo cấu trúc của pattern.'
          )}
        </p>
      </div>
    </section>
  );
}
