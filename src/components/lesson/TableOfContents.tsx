'use client';

import { useEffect, useState } from 'react';
import type { Heading } from '@/lib/types';

export function TableOfContents({ headings, variant }: { headings: Heading[]; variant: 'rail' | 'inline' }) {
  const [active, setActive] = useState<string | undefined>(headings[0]?.id);

  useEffect(() => {
    if (variant !== 'rail') return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Mục hiện tại là tiêu đề cuối cùng đã cuộn qua mép dưới của header
      let current = headings[0]?.id;
      for (const { id } of headings) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= 120) current = id;
      }
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActive(atEnd ? headings.at(-1)?.id : current);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [headings, variant]);

  if (headings.length < 2) return null;

  const list = (
    <ul className={`text-[15px] ${variant === 'rail' ? 'border-l border-line' : 'space-y-0.5'}`}>
      {headings.map((heading) => {
        const current = variant === 'rail' && active === heading.id;
        return (
          <li
            key={heading.id}
            className={`${heading.depth === 3 ? 'pl-4' : ''} ${variant === 'rail' ? `-ml-px border-l-2 ${current ? 'border-brand' : 'border-transparent'}` : ''}`}
          >
            <a
              href={`#${heading.id}`}
              aria-current={current ? 'location' : undefined}
              className={`block py-1 leading-snug max-xl:py-2.5 ${variant === 'rail' ? 'pl-3.5' : ''} ${
                current ? 'font-semibold text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              {heading.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  if (variant === 'inline') {
    return (
      <details className="mb-8 rounded-lg border border-line bg-surface px-4 xl:hidden">
        <summary className="cursor-pointer py-3 font-semibold">Trong bài này</summary>
        <div className="pb-3">{list}</div>
      </details>
    );
  }

  return (
    <nav aria-label="Trong bài này">
      <p className="mb-2 text-sm font-semibold">Trong bài này</p>
      {list}
    </nav>
  );
}
