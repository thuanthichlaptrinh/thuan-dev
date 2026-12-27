import Link from 'next/link';
import { modelOf } from '@/components/home/city/models';
import { Solid } from '@/components/home/city/Scenery';
import { OPEN_TOPICS, type Topic, UPCOMING_AREAS } from '@/lib/topics';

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

/** Các chủ đề ở trang chủ, có hình. Menu dùng thẻ gọn hơn, xem TopicCard. */
export function TopicList() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {OPEN_TOPICS.map((topic) => (
        <li key={topic.title}>
          <Link href={topic.href!} className="group block h-full rounded-xl border border-line p-2 leading-snug transition-colors hover:border-muted">
            <TopicArt topic={topic} />
            <span className="block px-2 pb-1.5 pt-3">
              <span className="font-display text-lg font-bold group-hover:text-accent">{topic.title}</span>
              <span className="mt-0.5 block text-sm text-muted">{topic.summary}</span>
            </span>
          </Link>
        </li>
      ))}
      {UPCOMING_AREAS.map((area) => (
        <li key={area.title} className="flex flex-col rounded-xl border border-dashed border-line p-4">
          <span className="mb-1 text-sm text-muted">Sắp mở</span>
          <span className="font-semibold text-muted">{area.title}</span>
          {/* Khoảng trắng không ngắt giữ tên chủ đề liền nhau */}
          <span className="mt-0.5 block text-sm text-muted">{area.topics.map((topic) => topic.title.replaceAll(' ', '\u00a0')).join(', ')}</span>
        </li>
      ))}
    </ul>
  );
}
