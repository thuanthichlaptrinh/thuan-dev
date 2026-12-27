'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { findTopic } from '@/lib/topics';
import { TOPIC_CONFIGS, topicOf } from '@/lib/topic-config';
import type { NavLesson, TopicId } from '@/lib/types';
import { LessonNav } from './LessonNav';
import { TopicList } from './TopicList';

export function MobileNav({ lessons }: { lessons: Record<TopicId, NavLesson[]> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const current = findTopic(pathname);
  const topic = topicOf(pathname);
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
            <span className="font-display text-lg font-bold">{topic ? TOPIC_CONFIGS[topic].title : 'Chủ đề'}</span>
            <button
              type="button"
              aria-label="Đóng"
              onClick={close}
              className="grid size-11 place-items-center rounded-md hover:bg-sunken"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {topic && <LessonNav key={topic} topic={topic} lessons={lessons[topic]} onNavigate={close} />}
          <div className={topic ? 'mt-8 border-t border-line pt-6' : ''}>
            {topic && <p className="mb-2 px-3 font-display text-lg font-bold">Chủ đề</p>}
            <TopicList layout="stack" current={current} onNavigate={close} />
          </div>
        </div>
      </dialog>
    </div>
  );
}
