'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { findTopic } from '@/lib/topics';
import type { LessonMeta } from '@/lib/types';
import { LessonNav } from './LessonNav';
import { TopicList } from './TopicList';

export function MobileNav({ lessons }: { lessons: LessonMeta[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const current = findTopic(usePathname());
  const close = () => dialog.current?.close();

  return (
    <div className="-ml-2 lg:hidden">
      <button
        type="button"
        aria-label="Mở menu"
        onClick={() => dialog.current?.showModal()}
        className="grid size-11 place-items-center rounded-md hover:bg-sunken"
      >
        <Menu aria-hidden className="size-5" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        onClick={(event) => event.target === event.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-[min(20rem,86vw)] max-w-none overscroll-contain bg-bg text-ink backdrop:bg-black/50"
      >
        <div className="p-4 pb-10">
          <div className="mb-4 flex items-center justify-between pl-3">
            <span className="font-display text-lg font-bold">Design Pattern</span>
            <button
              type="button"
              aria-label="Đóng"
              onClick={close}
              className="grid size-11 place-items-center rounded-md hover:bg-sunken"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <LessonNav lessons={lessons} onNavigate={close} />
          <div className="mt-8 border-t border-line pt-6">
            <p className="mb-2 px-3 font-display text-lg font-bold">Chủ đề</p>
            <TopicList current={current} onNavigate={close} />
          </div>
        </div>
      </dialog>
    </div>
  );
}
