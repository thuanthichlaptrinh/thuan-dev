import Link from 'next/link';
import { AREAS, type Topic } from '@/lib/topics';

interface Props {
  current?: Topic;
  onNavigate?: () => void;
  /** Đặt hai phần cạnh nhau, dùng khi có đủ chỗ như trên trang chủ. */
  wide?: boolean;
}

const OPEN = AREAS.flatMap((area) => area.topics).filter((topic) => topic.href);
const UPCOMING = AREAS.map((area) => ({ ...area, topics: area.topics.filter((topic) => !topic.href) })).filter(
  (area) => area.topics.length > 0,
);

export function TopicList({ current, onNavigate, wide = false }: Props) {
  return (
    <div className={wide ? '-mx-3 grid gap-x-12 gap-y-8 md:grid-cols-2' : ''}>
      <ul>
        {OPEN.map((topic) => (
          <li key={topic.title}>
            <Link
              href={topic.href!}
              onClick={onNavigate}
              aria-current={topic === current ? 'true' : undefined}
              className={`block rounded-md px-3 py-2.5 leading-snug hover:bg-sunken ${topic === current ? 'bg-sunken' : ''}`}
            >
              <span className="font-semibold">{topic.title}</span>
              <span className="mt-0.5 block text-sm text-muted">{topic.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
      {UPCOMING.length > 0 && (
        <div className={`px-3 text-sm ${wide ? 'pt-2.5' : 'mt-3 border-t border-line pb-2 pt-4'}`}>
          <p className="font-semibold">Sắp mở</p>
          <dl className="mt-2.5 space-y-2 text-muted">
            {UPCOMING.map((area) => (
              <div key={area.title} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3">
                <dt>{area.title}</dt>
                <dd className="text-ink">{area.topics.map((topic) => topic.title.replaceAll(' ', '\u00a0')).join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
