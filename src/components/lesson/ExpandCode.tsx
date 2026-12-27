'use client';

import { ChevronDown } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';

/** Nút mở cả file cho khối code chỉ hiện đoạn chính. CSS ẩn hiện các dòng theo `data-expanded` của khối. */
export function ExpandCode({ children }: { children: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);

  function toggle() {
    const element = button.current;
    const figure = element?.closest('figure');
    if (!element || !figure) return;
    const before = element.getBoundingClientRect().top;
    figure.toggleAttribute('data-expanded', !expanded);
    setExpanded(!expanded);
    // Thu gọn làm trang ngắn lại phía trên nút, nên cuộn bù để nút đứng yên
    if (expanded) window.scrollBy({ top: element.getBoundingClientRect().top - before, behavior: 'instant' });
  }

  return (
    <button ref={button} type="button" className="code-expand" aria-expanded={expanded} onClick={toggle}>
      {expanded ? 'Chỉ xem đoạn chính' : children}
      <ChevronDown aria-hidden size={14} />
    </button>
  );
}
