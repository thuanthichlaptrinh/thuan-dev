'use client';

import { Pause, Play } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { setMotion, useMotion } from '@/components/diagram/motion';

/** Phần có hiệu ứng chạy lặp. Ra khỏi màn hình hoặc người đọc bấm dừng thì mọi hiệu ứng bên trong dừng, qua biến CSS --run. */
export function MotionZone({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const on = useMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true), { rootMargin: '80px' });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className={className} style={{ '--run': on && visible ? 'running' : 'paused' } as CSSProperties}>
      {children}
    </div>
  );
}

/** Nút dừng chung, cùng thiết lập với nút Dừng của các sơ đồ trong bài. */
export function MotionToggle({ className = '' }: { className?: string }) {
  const on = useMotion();
  const Icon = on ? Pause : Play;
  return (
    <button
      type="button"
      aria-label={on ? 'Dừng dải logo' : 'Cho dải logo chạy'}
      onClick={() => setMotion(!on)}
      className={`inline-flex min-h-9 items-center gap-2 rounded-md px-2.5 text-sm text-muted hover:bg-sunken hover:text-ink motion-reduce:hidden max-sm:min-h-11 ${className}`}
    >
      <Icon aria-hidden className="size-3.5" />
      {on ? 'Dừng' : 'Chạy'}
    </button>
  );
}
