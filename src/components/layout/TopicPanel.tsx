'use client';

import Link from 'next/link';
import { type KeyboardEvent, useRef, useState } from 'react';
import { AREAS, OPEN_TOPICS, type Topic, UPCOMING_AREAS } from '@/lib/topics';
import { TopicCard } from './TopicCard';

/** Rê chuột lướt ngang qua một nhóm thì chưa đổi, dừng lại mới đổi. */
const HOVER_DELAY = 90;

const TABS = [
  { title: 'Đang có', summary: 'Mọi chủ đề đã có bài. Chưa biết bắt đầu từ đâu thì xem lộ trình.', topics: OPEN_TOPICS },
  ...AREAS,
];

const upcoming = UPCOMING_AREAS.flatMap((area) => area.topics.map(({ title }) => title.replaceAll(' ', '\u00a0'))).join(', ');

export interface StageLink {
  title: string;
  href: string;
}

interface Props {
  /** Các giai đoạn của nhóm chỉ có một chủ đề, khóa là tên nhóm. */
  stages: Record<string, StageLink[]>;
  current?: Topic;
  onNavigate: () => void;
}

/** Bảng chủ đề ở header: cột trái chọn nhóm, cột phải là các chủ đề của nhóm. */
export function TopicPanel({ stages, current, onNavigate }: Props) {
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function onKeyDown(event: KeyboardEvent) {
    const moves: Record<string, number> = { ArrowDown: selected + 1, ArrowUp: selected - 1, Home: 0, End: TABS.length - 1 };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target + TABS.length) % TABS.length;
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return (
    <>
      <div className="grid grid-cols-[12.5rem_1fr]">
        <div role="tablist" aria-label="Nhóm chủ đề" aria-orientation="vertical" onKeyDown={onKeyDown} className="flex flex-col gap-1 border-r border-line p-3">
          {TABS.map(({ title }, index) => (
            <button
              key={title}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`nhom-${index}`}
              aria-selected={index === selected}
              aria-controls={`bang-nhom-${index}`}
              tabIndex={index === selected ? 0 : -1}
              onClick={() => setSelected(index)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') timer.current = setTimeout(() => setSelected(index), HOVER_DELAY);
              }}
              onPointerLeave={() => clearTimeout(timer.current)}
              className={`rounded-md px-3 py-2.5 text-left text-[15px] font-medium ${index === selected ? 'bg-sunken text-ink' : 'text-muted hover:text-ink'}`}
            >
              {title}
            </button>
          ))}
        </div>

        {/* Các nhóm nằm chồng lên nhau trong một ô, nên bảng cao bằng nhóm dài nhất và không nhảy khi đổi nhóm */}
        <div className="grid">
          {TABS.map(({ title, summary, topics }, index) => (
            <div
              key={title}
              role="tabpanel"
              id={`bang-nhom-${index}`}
              aria-labelledby={`nhom-${index}`}
              className={`p-5 [grid-area:1/1] ${index === selected ? '' : 'invisible'}`}
            >
              <p className="font-display text-xl font-bold">{title}</p>
              <p className="mt-0.5 text-sm text-muted">{summary}</p>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {topics.map((topic) => (
                  <TopicCard key={topic.title} topic={topic} current={topic === current} onNavigate={onNavigate} />
                ))}
              </ul>
              {stages[title] && (
                <>
                  <p className="mt-5 text-sm font-semibold">Học theo giai đoạn</p>
                  <ol className="mt-1.5 grid grid-cols-2 gap-x-3">
                    {stages[title].map((stage, position) => (
                      <li key={stage.href}>
                        <Link href={stage.href} onClick={onNavigate} className="flex gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sunken hover:text-accent">
                          <span className="tabular-nums text-muted">{position + 1}.</span>
                          {stage.title}
                        </Link>
                      </li>
                    ))}
                  </ol>
                </>
              )}
              {index === 0 && (
                <p className="mt-5 text-sm leading-relaxed text-muted">
                  <span className="font-semibold text-ink">Sắp mở:</span> {upcoming}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="border-t border-line bg-sunken px-6 py-3.5 text-sm">
        Đang vướng một lỗi cụ thể?{' '}
        <Link href="/" onClick={onNavigate} className="font-semibold text-accent underline underline-offset-4">
          Tìm bài theo vấn đề
        </Link>
      </p>
    </>
  );
}
