import Link from 'next/link';
import { memo } from 'react';
import { lessonHref } from '@/lib/site';
import type { LessonMeta } from '@/lib/types';
import { path, project } from './iso';
import { MODELS } from './models';
import { Plate, Scenery, Solid } from './Scenery';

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
  lessons: LessonMeta[];
  /** Bài khớp với từ đang tìm. Bỏ trống khi chưa tìm gì. */
  matched?: Set<string>;
  active: string | null;
  onPeek: (slug: string | null) => void;
}

/** Thành phố mô hình: mỗi khối là một bài, dựng theo cấu trúc của pattern. */
export function PatternCity({ lessons, matched, active, onPeek }: Props) {
  return (
    <svg viewBox="-372 -252 744 572" className="iso block h-auto w-full" role="group" aria-label="Các bài Design Pattern">
      <Ground />
      {lessons.slice(0, CELLS.length).map((lesson, i) => {
        const cell = CELLS[i];
        const model = MODELS[lesson.slug];
        if (!cell || !model) return null;
        const [tx, ty] = project([cell.x, cell.y, 0]);
        const state = active === lesson.slug || matched?.has(lesson.slug) ? 'on' : matched ? 'off' : 'idle';
        return (
          <Link
            key={lesson.slug}
            href={lessonHref(lesson.slug)}
            prefetch={false}
            aria-label={lesson.title}
            data-group={lesson.group}
            data-state={state}
            className="iso-item"
            onMouseEnter={() => onPeek(lesson.slug)}
            onMouseLeave={() => onPeek(null)}
            onFocus={() => onPeek(lesson.slug)}
            onBlur={() => onPeek(null)}
          >
            <g transform={`translate(${tx} ${ty})`}>
              <path className="iso-pad" d={FOOTPRINT} />
              <g className="iso-model" style={{ animationDelay: `${(cell.x + cell.y) * 45}ms` }}>
                {model.map((box, index) => (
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
