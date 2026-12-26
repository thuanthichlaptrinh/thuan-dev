import { notFound } from 'next/navigation';
import { groupColor, OG_SIZE, ogCard, OgCollage } from '@/lib/og';
import { isTopicId, TOPIC_CONFIGS, TOPIC_IDS } from '@/lib/topic-config';

export const alt = 'Tên chủ đề và mô hình khối của vài bài';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return TOPIC_IDS.map((topic) => ({ topic }));
}

export default async function Image({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  if (!isTopicId(topic)) notFound();
  const { title, catalog } = TOPIC_CONFIGS[topic];
  return ogCard({
    label: 'Tài liệu tiếng Việt cho dev',
    labelColor: groupColor('guide'),
    title,
    description: catalog.intro,
    art: OgCollage({ topic }),
  });
}
