'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { animateDot, prefersStill, setMotion, useMotion } from './motion';

/**
 * Cho các chấm trong sơ đồ chạy lặp lại, chỉ khi sơ đồ đang hiện trên màn hình.
 * Nút dừng áp dụng cho mọi sơ đồ và được nhớ lại. Không có JavaScript thì sơ đồ đứng yên.
 */
export function DiagramMotion() {
  const button = useRef<HTMLButtonElement>(null);
  const on = useMotion();

  useEffect(() => {
    const figure = button.current?.closest('figure');
    if (!figure || !on || prefersStill()) return;

    let animations: Animation[] = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) animations.forEach((animation) => animation.pause());
      else if (animations.length > 0) animations.forEach((animation) => animation.play());
      else animations = [...figure.querySelectorAll<HTMLElement>('.diagram-dot')].flatMap(animateDot);
    });
    observer.observe(figure);
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [on]);

  const Icon = on ? Pause : Play;
  return (
    <button
      ref={button}
      type="button"
      className="diagram-motion"
      aria-label={on ? 'Dừng chuyển động của các sơ đồ' : 'Cho các sơ đồ chuyển động'}
      onClick={() => setMotion(!on)}
    >
      <Icon aria-hidden size={13} />
      {on ? 'Dừng' : 'Chạy'}
    </button>
  );
}
