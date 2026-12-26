import Link from 'next/link';
import { memo } from 'react';
import type { LessonCard } from '@/lib/types';
import { path, project } from './iso';
import { modelOf } from './models';
import { Plate, Scenery, Solid, SystemIsland } from './Scenery';

const GRID = 5;

/** Các ô của lưới, xếp từ sau ra trước để khối gần che khối xa. */
const CELLS = Array.from({ length: GRID * GRID }, (_, i) => ({ x: i % GRID, y: Math.floor(i / GRID) })).sort(
  (a, b) => a.x + a.y - (b.x + b.y) || a.y - b.y,
);

const FOOTPRINT = path([0.03, 0.03, 0], [0.97, 0.03, 0], [0.97, 0.97, 0], [0.03, 0.97, 0]);

const Ground = memo(function Ground() {
  return (
    <>
      <Scenery />
      <g aria-hidden>
        <Plate x={-0.15} y={-0.15} w={5.3} d={5.85} label="Design Pattern" at={[0.12, 5.5, 0]} open />
      </g>
    </>
  );
});

interface Props {
  lessons: LessonCard[];
  /** Đường dẫn các bài khớp với từ đang tìm. Bỏ trống khi chưa tìm gì. */
  matched?: Set<string>;
  /** Đường dẫn đang được trỏ tới. */
  active: string | null;
  onPeek: (href: string | null) => void;
}

/** Thành phố mô hình: mỗi khối là một bài, dựng theo cấu trúc của pattern. */
const SYSTEM = '/system-design';

export function PatternCity({ lessons, matched, active, onPeek }: Props) {
  const patterns = lessons.filter(({ topic }) => topic === 'design-pattern').slice(0, CELLS.length);
  const systemMatched = [...(matched ?? [])].some((href) => href.startsWith(`${SYSTEM}/`));
  const systemState = systemMatched || active?.startsWith(SYSTEM) ? 'on' : matched ? 'off' : 'idle';
  const peekProps = (href: string) => ({
    onMouseEnter: () => onPeek(href),
    onMouseLeave: () => onPeek(null),
    onFocus: () => onPeek(href),
    onBlur: () => onPeek(null),
  });

  return (
    <svg viewBox="-372 -252 744 572" className="iso block h-auto w-full" role="group" aria-label="Các bài Design Pattern và khu System Design">
      <Link href={SYSTEM} aria-label="System Design" data-group="data" data-state={systemState} className="iso-item" {...peekProps(SYSTEM)}>
        <SystemIsland />
      </Link>
      <Ground />
      {patterns.map((lesson, i) => {
        const cell = CELLS[i];
        if (!cell) return null;
        const [tx, ty] = project([cell.x, cell.y, 0]);
        const state = active === lesson.href || matched?.has(lesson.href) ? 'on' : matched ? 'off' : 'idle';
        return (
          <Link
            key={lesson.slug}
            href={lesson.href}
            prefetch={false}
            aria-label={lesson.title}
            data-group={lesson.group}
            data-state={state}
            className="iso-item"
            {...peekProps(lesson.href)}
          >
            <g transform={`translate(${tx} ${ty})`}>
              <path className="iso-pad" d={FOOTPRINT} />
              <g className="iso-model" style={{ animationDelay: `${(cell.x + cell.y) * 45}ms` }}>
                {modelOf(lesson).map((box, index) => (
                  <Solid key={index} box={box} />
                ))}
              </g>
            </g>
          </Link>
        );
      })}
    </svg>
  );
}
