import { modelOf } from '@/components/home/city/models';
import { Solid } from '@/components/home/city/Scenery';
import { hasTile, Tile } from '@/components/tiles/Tile';
import type { LessonMeta } from '@/lib/types';

interface Props {
  lesson: Pick<LessonMeta, 'topic' | 'slug' | 'group'>;
  size: number;
  className?: string;
}

/** Hình của một bài: gạch bông với Design Pattern, mô hình khối với các chủ đề khác. */
export function LessonArt({ lesson, size, className = '' }: Props) {
  const { topic, slug, group } = lesson;
  if (topic === 'design-pattern' || hasTile(slug)) {
    return <Tile slug={slug} group={group} size={size} className={`shrink-0 rounded-md ${className}`} />;
  }
  return (
    <svg viewBox="-44 -34 88 88" width={size} height={size} data-group={group} aria-hidden className={`iso block shrink-0 rounded-md bg-g-soft ${className}`}>
      <g className="iso-item">
        {modelOf(lesson).map((box, index) => (
          <Solid key={index} box={box} />
        ))}
      </g>
    </svg>
  );
}
