import { CircleCheck, Route } from 'lucide-react';
import Link from 'next/link';
import type { Topic } from '@/lib/topics';

interface Props {
  topic: Topic;
  current?: boolean;
  onNavigate?: () => void;
  /** Dòng dưới tên: link nhanh, hoặc câu mô tả ở menu điện thoại vì link nhỏ khó bấm bằng ngón tay. */
  detail?: 'links' | 'summary';
}

/** Trang nào của chủ đề cũng có hai bài này. */
const QUICK_LINKS = [
  { slug: 'lo-trinh', label: 'Lộ trình', icon: Route },
  { slug: 'on-tap', label: 'Ôn tập', icon: CircleCheck },
];

function TopicIcon({ name, className = '' }: { name: string; className?: string }) {
  return <img src={`/topics/${name}.svg`} alt="" width={40} height={40} className={`size-10 shrink-0 ${className}`} />;
}

/** Thẻ gọn của một chủ đề ở menu. Bấm chỗ nào trên thẻ cũng mở chủ đề, trừ hai link nhanh. */
export function TopicCard({ topic, current = false, onNavigate, detail = 'links' }: Props) {
  const { title, icon, href, summary } = topic;

  if (!href) {
    return (
      <li className="flex items-center gap-3.5 rounded-lg border border-dashed border-line p-3 text-muted">
        <TopicIcon name={icon} className="opacity-60" />
        <span className="leading-snug">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm">Sắp mở</span>
        </span>
      </li>
    );
  }

  return (
    <li
      className={`group relative flex items-center gap-3.5 rounded-lg border p-3 transition-colors ${
        current ? 'border-brand' : 'border-line hover:border-muted hover:bg-sunken'
      }`}
    >
      <TopicIcon name={icon} />
      <div className="min-w-0 leading-snug">
        <Link
          href={href}
          onClick={onNavigate}
          aria-current={current ? 'true' : undefined}
          className={`font-semibold after:absolute after:inset-0 after:rounded-lg ${current ? 'text-accent' : ''}`}
        >
          {title}
        </Link>
        {detail === 'summary' ? (
          <span className="block text-sm text-muted">{summary}</span>
        ) : (
          <div className="mt-0.5 flex gap-4 text-sm text-muted">
            {QUICK_LINKS.map(({ slug, label, icon: LinkIcon }) => (
              <Link
                key={slug}
                href={`${href}/${slug}`}
                onClick={onNavigate}
                aria-label={`${label} ${title}`}
                className="relative z-10 inline-flex items-center gap-1.5 hover:text-accent"
              >
                <LinkIcon aria-hidden className="size-3.5" />
                {label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}
