'use client';

import { ChevronDown } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { findTopic } from '@/lib/topics';
import { TopicPanel } from './TopicPanel';

export function TopicMenu() {
  const current = findTopic(usePathname());
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative hidden lg:block"
      onBlur={(event) => {
        // Tab ra khỏi bảng thì đóng lại
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="bang-chu-de"
        onClick={() => setOpen(!open)}
        className={`flex h-10 items-center gap-1.5 rounded-md px-3 text-[15px] font-medium hover:bg-sunken ${open ? 'bg-sunken' : ''}`}
      >
        {current ? (
          <>
            <span className="sr-only">Chủ đề: </span>
            {current.title}
          </>
        ) : (
          'Chủ đề'
        )}
        <ChevronDown aria-hidden className={`size-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        id="bang-chu-de"
        hidden={!open}
        className="absolute left-0 top-full mt-2 max-h-[calc(100dvh-5rem)] w-[46rem] overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface shadow-[0_20px_48px_-16px_rgb(0_0_0/0.45)]"
      >
        {open && <TopicPanel current={current} onNavigate={() => setOpen(false)} />}
      </div>
    </div>
  );
}
