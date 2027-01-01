'use client';

import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { InlineCode } from '@/components/InlineCode';
import { findMatches } from '@/lib/find';

export interface SearchEntry {
  /** Vấn đề bài này giải quyết, hoặc câu mô tả bài. */
  text: string;
  href: string;
  title: string;
  /** Biểu tượng của chủ đề chứa bài. */
  icon: string;
  /** Mọi chữ dùng để tìm, xem src/lib/find.ts. */
  keywords: string;
}

const SUGGESTIONS = ['API là gì', 'truy vấn chậm', 'if/else', 'JOIN', 'cache', 'deadlock'];
const VISIBLE = 5;

interface Props {
  entries: SearchEntry[];
  /** Bảng vấn đề đầy đủ của từng chủ đề. */
  tables: { title: string; href: string }[];
}

/** Ô tìm lớn ở giữa trang chủ. Kết quả hiện ngay bên dưới, chưa gõ thì chỉ có gợi ý. */
export function HomeSearch({ entries, tables }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const searching = query.trim() !== '';
  const matches = useMemo(() => {
    // Một bài có thể giải quyết nhiều vấn đề, chỉ giữ dòng khớp nhất của mỗi bài
    const found = new Map<string, SearchEntry>();
    for (const entry of findMatches(entries, query)) if (!found.has(entry.href)) found.set(entry.href, entry);
    return [...found.values()];
  }, [query, entries]);

  function suggest(word: string) {
    setQuery(word);
    input.current?.focus();
  }

  return (
    <div
      id="tim-bai"
      className="relative mx-auto mt-8 max-w-[44rem] text-left"
      onFocus={() => setOpen(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <label className="flex h-16 items-center gap-3.5 rounded-xl border-2 border-ink bg-surface px-5 focus-within:border-brand">
        <Search aria-hidden className="size-6 shrink-0 text-muted" />
        <span className="sr-only">Tìm bài</span>
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && setQuery('')}
          placeholder="Bạn muốn học gì, hay đang gặp lỗi gì?"
          autoComplete="off"
          className="h-full w-full min-w-0 text-ellipsis bg-transparent text-lg outline-none placeholder:text-muted"
        />
      </label>

      <p role="status" className="sr-only">
        {searching ? `${matches.length} bài khớp` : ''}
      </p>
      {searching && open && (
        // Giữ focus ở ô tìm khi bấm vào bảng, nếu không Safari đóng bảng trước khi link kịp mở
        <div
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-18 z-20 overflow-hidden rounded-xl border border-line bg-surface shadow-[0_24px_60px_-20px_rgb(0_0_0/0.55)]"
        >
          <ul className="divide-y divide-line">
            {matches.slice(0, VISIBLE).map(({ text, href, title, icon }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3.5 px-5 py-3 leading-snug hover:bg-sunken focus-visible:-outline-offset-2">
                  <img src={`/topics/${icon}.svg`} alt="" width={26} height={26} className="size-6.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold group-hover:text-accent">{title}</span>
                    <span className="line-clamp-1 text-sm text-muted">
                      <InlineCode text={text} />
                    </span>
                  </span>
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
            {matches.length === 0 && <li className="px-5 py-4 text-muted">Chưa có bài khớp với “{query}”. Thử từ ngắn hơn.</li>}
          </ul>
          <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line bg-sunken px-5 py-2.5 text-sm text-muted">
            {matches.length > VISIBLE ? `Còn ${matches.length - VISIBLE} bài khác. Xem bảng vấn đề:` : 'Xem bảng vấn đề:'}
            {tables.map(({ title, href }) => (
              <Link key={href} href={href} className="font-medium text-accent underline-offset-4 hover:underline">
                {title}
              </Link>
            ))}
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Gợi ý">
        {SUGGESTIONS.map((word) => (
          <button
            key={word}
            type="button"
            onClick={() => suggest(word)}
            className="min-h-9 rounded-md border border-line bg-surface px-3 text-sm text-muted hover:border-ink hover:text-ink max-sm:min-h-11"
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}
