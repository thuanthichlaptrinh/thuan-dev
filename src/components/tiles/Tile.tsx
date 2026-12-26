import type { Group } from '@/lib/types';
import { FALLBACK, MOTIFS } from './motifs';

interface TileProps {
  slug: string;
  group: Group;
  /** Cạnh tính bằng px. Bỏ trống thì viên gạch rộng bằng khung chứa. */
  size?: number;
  className?: string;
  /** Tên đọc cho trình đọc màn hình. Bỏ trống khi bên cạnh đã có chữ. */
  title?: string;
}

export const hasTile = (slug: string) => slug in MOTIFS;

/** Viên gạch bông của một bài học. Hình trên gạch mô phỏng cấu trúc của pattern. */
export function Tile({ slug, group, size, className, title }: TileProps) {
  const { ground, art } = MOTIFS[slug] ?? FALLBACK;
  return (
    <svg
      viewBox="0 0 96 96"
      width={size ?? '100%'}
      height={size}
      data-group={group}
      className={className}
      style={{ display: 'block', flexShrink: 0 }}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      <rect width="96" height="96" fill={ground} />
      {art}
    </svg>
  );
}
