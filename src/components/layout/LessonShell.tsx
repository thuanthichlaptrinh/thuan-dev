'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import type { NavLesson, TopicId } from '@/lib/types';
import { LessonNav } from './LessonNav';

/**
 * Khung có danh sách bài bên trái. Nằm trong layout chứ không nằm trong trang,
 * nên khi chuyển bài danh sách được giữ nguyên, không cuộn lại từ đầu.
 */
export function LessonShell({ topic, lessons, children }: { topic: TopicId; lessons: NavLesson[]; children: ReactNode }) {
  const slug = useSelectedLayoutSegment();
  const scroller = useRef<HTMLDivElement>(null);

  // Mục đang đọc bị khuất (mở thẳng bài, hoặc chuyển bằng nút "Bài tiếp theo") thì cuộn danh sách tới đó
  useLayoutEffect(() => {
    const box = scroller.current;
    const item = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !item) return;
    const view = box.getBoundingClientRect();
    const target = item.getBoundingClientRect();
    if (target.top >= view.top && target.bottom <= view.bottom) return;
    box.scrollTop += target.top - view.top - (view.height - target.height) / 2;
  }, [slug]);

  // Trang danh mục không có danh sách bên trái
  if (!slug) return children;

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-12">
      <aside className="hidden border-r border-line lg:block">
        <div ref={scroller} className="sticky top-16 -ml-3 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain py-8 pr-4">
          <LessonNav key={topic} topic={topic} lessons={lessons} />
        </div>
      </aside>
      {children}
    </div>
  );
}
