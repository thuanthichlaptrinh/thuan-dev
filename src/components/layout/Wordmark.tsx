import Link from 'next/link';
import { SITE } from '@/lib/site';

const GLYPH = 'h-[0.92em] w-auto shrink-0 fill-none [stroke-width:3]';

/** Tên trang viết như một thẻ JSX. Ba dấu dùng ba màu của các nhóm pattern. */
export function Wordmark() {
  return (
    <Link
      href="/"
      aria-label={`${SITE.name}, về trang chủ`}
      className="group flex items-center whitespace-nowrap rounded font-display text-[1.375rem] font-extrabold leading-none tracking-[-0.03em]"
    >
      <svg
        viewBox="0 0 11 18"
        aria-hidden
        className={`${GLYPH} mr-[0.16em] stroke-(--structural) transition-transform duration-200 group-hover:-translate-x-0.5`}
      >
        <path d="M9.5 2.5 3 9l6.5 6.5" />
      </svg>
      <span aria-hidden>Thuan</span>
      <svg viewBox="0 0 11 18" aria-hidden className={`${GLYPH} mx-[0.1em] stroke-(--creational)`}>
        <path d="M8.75 0.5 2.25 17.5" />
      </svg>
      <span aria-hidden>Dev</span>
      <svg
        viewBox="0 0 11 18"
        aria-hidden
        className={`${GLYPH} ml-[0.16em] stroke-(--behavioral) transition-transform duration-200 group-hover:translate-x-0.5`}
      >
        <path d="M1.5 2.5 8 9l-6.5 6.5" />
      </svg>
    </Link>
  );
}
