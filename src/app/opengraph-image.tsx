import { groupColor, OG_SIZE, ogCard, OgCollage } from '@/lib/og';

export const alt = 'Thuan Dev: tài liệu tiếng Việt cho dev';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({
    label: 'Design pattern, system design',
    labelColor: groupColor('guide'),
    title: 'Tài liệu tiếng Việt cho dev',
    description: 'Giải thích ngắn gọn, có ví dụ code, sơ đồ và tra cứu theo vấn đề đang gặp.',
    art: OgCollage({ topic: 'design-pattern' }),
  });
}
