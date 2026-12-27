import Link from 'next/link';
import { SECTIONS } from '@/lib/sections';

const LAYOUT = {
  // Màn hình 1024px chỉ đủ chỗ cho hai mục đầu
  header: { list: 'hidden items-center lg:flex', item: 'h-10 px-2.5 text-[15px] lg:nth-[n+3]:hidden xl:nth-[n+3]:flex' },
  stack: { list: 'grid', item: 'min-h-11 justify-between px-3' },
};

interface Props {
  layout: keyof typeof LAYOUT;
  onNavigate?: () => void;
}

/** Khóa học, Blog... Phần chưa mở chỉ là chữ mờ kèm nhãn, không phải link, để không ai bấm vào rồi gặp trang trống. */
export function SectionNav({ layout, onNavigate }: Props) {
  const { list, item } = LAYOUT[layout];
  return (
    <ul className={list}>
      {SECTIONS.map(({ title, href }) => (
        <li key={title} className={`flex items-center gap-2 whitespace-nowrap font-medium ${item}`}>
          {href ? (
            <Link href={href} onClick={onNavigate} className="hover:text-accent">
              {title}
            </Link>
          ) : (
            <>
              <span className="text-muted">{title}</span>
              <span className="rounded-full bg-accent-soft/70 px-2 py-0.5 text-xs font-semibold text-accent">Sắp mở</span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
