import { groupColor, OG_SIZE, ogCard, OgCollage } from '@/lib/og';

export const alt = '23 design pattern bằng tiếng Việt, ví dụ Java';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return ogCard({
    label: 'Khởi tạo, cấu trúc và hành vi',
    labelColor: groupColor('guide'),
    title: '23 design pattern',
    description: 'Giải thích bằng tiếng Việt, có ví dụ Java chạy được, sơ đồ class và bài tập.',
    art: OgCollage(),
  });
}
