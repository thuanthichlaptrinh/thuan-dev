import Link from 'next/link';
import { modelOf } from '@/components/home/city/models';
import { Solid } from '@/components/home/city/Scenery';
import { AREAS, type Topic } from '@/lib/topics';

interface Props {
  current?: Topic;
  onNavigate?: () => void;
  /** `menu`: bảng ở header. `stack`: menu điện thoại, một cột. `wide`: trang chủ, bốn cột. */
  layout?: 'menu' | 'stack' | 'wide';
}

const OPEN = AREAS.flatMap((area) => area.topics).filter((topic) => topic.href);
const UPCOMING = AREAS.map((area) => ({ ...area, topics: area.topics.filter((topic) => !topic.href) })).filter(
  (area) => area.topics.length > 0,
);

const GRID = {
  menu: 'grid grid-cols-2 gap-3',
  stack: 'grid gap-3',
  wide: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4',
};

function TopicArt({ topic }: { topic: Topic }) {
  return (
    <span aria-hidden data-group={topic.art?.[0]?.group} className="flex items-end justify-center gap-1 rounded-lg bg-(--g-soft) px-3 pb-2 pt-3">
      {topic.art?.map(({ topic: id, slug, group }) => (
        <svg key={slug} viewBox="-42 -32 84 84" data-group={group} className="iso block min-w-0 max-w-20 flex-1">
          <g className="iso-item transition-transform duration-200 group-hover:-translate-y-1">
            {modelOf({ topic: id, slug }).map((box, index) => (
              <Solid key={index} box={box} />
            ))}
          </g>
        </svg>
      ))}
    </span>
  );
}

export function TopicList({ current, onNavigate, layout = 'menu' }: Props) {
  const upcoming = UPCOMING.map((area) => (
    <li key={area.title} className={layout === 'wide' ? 'flex flex-col rounded-xl border border-dashed border-line p-4' : 'px-2'}>
      {layout === 'wide' && <span className="mb-1 text-sm text-muted">Sắp mở</span>}
      <span className="font-semibold text-muted">{area.title}</span>
      {/* Khoảng trắng không ngắt giữ tên chủ đề liền nhau */}
      <span className="mt-0.5 block text-sm text-muted">{area.topics.map((topic) => topic.title.replaceAll(' ', '\u00a0')).join(', ')}</span>
    </li>
  ));

  return (
    <>
      <ul className={GRID[layout]}>
        {OPEN.map((topic) => (
          <li key={topic.title}>
            <Link
              href={topic.href!}
              onClick={onNavigate}
              aria-current={topic === current ? 'true' : undefined}
              className={`group block h-full rounded-xl border p-2 leading-snug transition-colors ${
                topic === current ? 'border-brand' : 'border-line hover:border-muted'
              }`}
            >
              <TopicArt topic={topic} />
              <span className="block px-2 pb-1.5 pt-3">
                <span className={`font-display text-lg font-bold ${topic === current ? 'text-accent' : 'group-hover:text-accent'}`}>{topic.title}</span>
                <span className="mt-0.5 block text-sm text-muted">{topic.summary}</span>
              </span>
            </Link>
          </li>
        ))}
        {layout === 'wide' && upcoming}
      </ul>
      {layout !== 'wide' && upcoming.length > 0 && (
        <div className="mt-4 border-t border-line pt-3.5">
          <p className="mb-2 px-2 text-sm font-semibold">Sắp mở</p>
          <ul className={GRID[layout]}>{upcoming}</ul>
        </div>
      )}
    </>
  );
}
