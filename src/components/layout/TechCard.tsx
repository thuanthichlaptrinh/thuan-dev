import Link from 'next/link';
import type { Tech } from '@/lib/topics';

interface Props {
  tech: Tech;
  onNavigate?: () => void;
}

/** Thẻ nhỏ của một công nghệ ở menu, nhỏ hơn thẻ lộ trình để hai loại không lẫn vào nhau. */
export function TechCard({ tech: { title, icon, href }, onNavigate }: Props) {
  const logo = <img src={`/tech/${icon}.svg`} alt="" width={26} height={26} className={`size-6.5 shrink-0 ${href ? '' : 'opacity-60'}`} />;
  const box = 'flex h-full min-h-13 items-center gap-2 rounded-lg border px-2 py-1.5 text-sm leading-tight whitespace-nowrap';

  if (!href) {
    return (
      <li className={`${box} border-dashed border-line text-muted`}>
        {logo}
        <span>
          <span className="block font-medium">{title}</span>
          <span className="block text-xs">Sắp mở</span>
        </span>
      </li>
    );
  }
  return (
    <li>
      <Link href={href} onClick={onNavigate} className={`${box} border-line font-medium transition-colors hover:border-muted hover:bg-sunken`}>
        {logo}
        {title}
      </Link>
    </li>
  );
}

/** Tên của một phần, có đường kẻ kéo hết chiều ngang để tách với phần trên. */
export function MenuHeading({ children }: { children: string }) {
  return (
    <h3 className="mb-3 flex items-center gap-3 text-sm font-semibold text-muted after:h-px after:flex-1 after:bg-line">{children}</h3>
  );
}
