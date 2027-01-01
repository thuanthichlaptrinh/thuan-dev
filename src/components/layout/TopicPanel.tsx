'use client';

import Link from 'next/link';
import { type KeyboardEvent, useRef, useState } from 'react';
import { type Area, AREAS, OPEN_TECHS, OPEN_TOPICS, type Topic } from '@/lib/topics';
import { MenuHeading, TechCard } from './TechCard';
import { TopicCard } from './TopicCard';

/** Rê chuột lướt ngang qua một nhóm thì chưa đổi, dừng lại mới đổi. */
const HOVER_DELAY = 90;

const TABS: Area[] = [
  { title: 'Đang có', summary: 'Mọi thứ đọc được ngay. Chưa biết bắt đầu từ đâu thì chọn một lộ trình.', techs: OPEN_TECHS, topics: OPEN_TOPICS },
  ...AREAS,
];

interface Props {
  current?: Topic;
  onNavigate: () => void;
}

/** Bảng chủ đề ở header: cột trái chọn nhóm, cột phải là các công nghệ và lộ trình của nhóm. */
export function TopicPanel({ current, onNavigate }: Props) {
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
          {TABS.map(({ title, summary, techs, topics }, index) => (
            <div
              key={title}
              role="tabpanel"
              id={`bang-nhom-${index}`}
              aria-labelledby={`nhom-${index}`}
              className={`p-5 [grid-area:1/1] ${index === selected ? '' : 'invisible'}`}
            >
              <p className="font-display text-xl font-bold">{title}</p>
              <p className="mt-0.5 text-sm text-muted">{summary}</p>
              {techs && (
                <section className="mt-5">
                  <MenuHeading>Công nghệ</MenuHeading>
                  <ul className="grid grid-cols-3 gap-2">
                    {techs.map((tech) => (
                      <TechCard key={tech.title} tech={tech} onNavigate={onNavigate} />
                    ))}
                  </ul>
                </section>
              )}
              <section className="mt-6">
                <MenuHeading>Lộ trình học</MenuHeading>
                <ul className="grid grid-cols-2 gap-2">
                  {topics.map((topic) => (
                    <TopicCard key={topic.title} topic={topic} current={topic === current} onNavigate={onNavigate} />
                  ))}
                </ul>
              </section>
            </div>
          ))}
        </div>
      </div>
      <p className="border-t border-line bg-sunken px-6 py-3.5 text-sm">
        Đang vướng một lỗi cụ thể?{' '}
        <Link href="/#tim-bai" onClick={onNavigate} className="font-semibold text-accent underline underline-offset-4">
          Tìm bài theo vấn đề
        </Link>
      </p>
    </>
  );
}
