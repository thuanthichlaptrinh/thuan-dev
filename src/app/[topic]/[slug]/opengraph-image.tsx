import { notFound } from 'next/navigation';
import { modelOf } from '@/components/home/city/models';
import { getAllLessons, getLesson } from '@/lib/content';
import { GROUPS } from '@/lib/groups';
import { groupColor, OG_SIZE, ogCard, OgModel } from '@/lib/og';
import { isTopicId, TOPIC_CONFIGS } from '@/lib/topic-config';

export const alt = 'Tên bài, mô tả ngắn và mô hình khối của bài';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return getAllLessons().map(({ topic, slug }) => ({ topic, slug }));
}

export default async function Image({ params }: { params: Promise<{ topic: string; slug: string }> }) {
  const { topic, slug } = await params;
  const lesson = isTopicId(topic) ? getLesson(topic, slug) : undefined;
  if (!lesson) notFound();
  const color = groupColor(lesson.group);
  return ogCard({
    label: `${TOPIC_CONFIGS[lesson.topic].title} / ${GROUPS[lesson.group].label}`,
    labelColor: color,
    title: lesson.title,
    description: lesson.description,
    art: <OgModel boxes={modelOf(lesson)} color={color} size={430} />,
  });
}
