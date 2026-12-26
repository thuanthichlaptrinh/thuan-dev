import { groupColor, OG_SIZE, ogCard, OgCollage } from '@/lib/og';

export const alt = '23 design pattern bằng tiếng Việt, ví dụ Java, TypeScript, Python, PHP';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({
    label: 'Khởi tạo, cấu trúc và hành vi',
    labelColor: groupColor('guide'),
    title: '23 design pattern',
    description: 'Giải thích bằng tiếng Việt, có ví dụ Java, TypeScript, Python, PHP và sơ đồ class.',
    art: OgCollage(),
  });
}
