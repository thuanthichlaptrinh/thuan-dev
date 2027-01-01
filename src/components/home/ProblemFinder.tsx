'use client';

import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { InlineCode } from '@/components/InlineCode';
import { fold } from '@/lib/fold';
import type { Problem } from '@/lib/types';

const SUGGESTIONS = ['if/else', 'truy vấn chậm', 'deadlock', 'cache', 'token'];
const VISIBLE = 6;

export interface FinderEntry extends Problem {
  /** Tên bài, và biểu tượng của chủ đề chứa bài. */
  title: string;
  icon: string;
  /** Mọi chữ dùng để tìm, đã bỏ dấu. */
  keywords: string;
}

interface Props {
  entries: FinderEntry[];
  /** Bảng vấn đề đầy đủ của từng chủ đề. */
  tables: { title: string; href: string }[];
}

/** Ô tìm bài theo vấn đề đang gặp. */
export function ProblemFinder({ entries, tables }: Props) {
  const [query, setQuery] = useState('');
  const matches = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return entries.filter(({ keywords }) => words.every((word) => keywords.includes(word)));
  }, [query, entries]);
  const searching = query.trim() !== '';

  return (
    <section id="tim-bai" className="border-t border-line">
      <div className="mx-auto grid max-w-[1360px] items-start gap-x-14 gap-y-8 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-20">
        <div>
          <h2 className="text-3xl font-bold tracking-[-0.01em]">Đang gặp lỗi? Tìm theo vấn đề</h2>
          <p className="mt-2 max-w-[48ch] text-lg text-muted">Gõ điều bạn đang vướng, không cần biết tên kỹ thuật.</p>
          <label className="mt-6 flex h-14 items-center gap-3 rounded-lg border-2 border-ink bg-surface px-4 focus-within:border-brand focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent">
            <Search aria-hidden className="size-5 shrink-0 text-muted" />
            <span className="sr-only">Vấn đề bạn đang gặp</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ví dụ: truy vấn chậm"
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
        </div>

        <div>
          <p role="status" className="sr-only">
            {searching ? `${matches.length} gợi ý` : ''}
          </p>
          {/* Chiều cao tối thiểu giữ cho phần dưới trang không nhảy khi gõ */}
          <ul className="divide-y divide-line border-y border-line lg:min-h-[19.25rem] lg:border-b-0">
            {matches.slice(0, VISIBLE).map(({ text, href, title, icon }) => (
              <li key={text}>
                <Link href={href} className="group grid grid-cols-[auto_1fr] items-center gap-x-3.5 py-3 leading-snug sm:grid-cols-[auto_1fr_auto]">
                  <img src={`/topics/${icon}.svg`} alt="" width={26} height={26} className="size-6.5 max-sm:row-span-2" />
                  <span>
                    <InlineCode text={text} />
                  </span>
                  <span className="flex items-center gap-1.5 text-[15px] font-semibold text-accent max-sm:col-start-2 max-sm:mt-1">
                    <span className="group-hover:underline group-hover:underline-offset-4">{title}</span>
                    <ArrowRight aria-hidden className="size-4 shrink-0" />
                  </span>
                </Link>
              </li>
            ))}
            {matches.length === 0 && <li className="py-4 text-muted">Chưa có gợi ý cho “{query}”. Thử từ ngắn hơn, hoặc mở bảng đầy đủ bên dưới.</li>}
          </ul>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted">
            <span>{searching && matches.length > VISIBLE ? `Còn ${matches.length - VISIBLE} gợi ý khác, xem cả bảng:` : `Xem cả ${entries.length} vấn đề:`}</span>
            {tables.map(({ title, href }) => (
              <Link key={href} href={href} className="font-medium text-accent underline-offset-4 hover:underline">
                {title}
              </Link>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
