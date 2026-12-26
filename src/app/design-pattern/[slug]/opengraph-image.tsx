import { notFound } from 'next/navigation';
import { MODELS } from '@/components/home/city/models';
import { getLesson, getLessons } from '@/lib/content';
import { GROUPS } from '@/lib/groups';
import { groupColor, OG_SIZE, ogCard, OgModel } from '@/lib/og';

export const alt = 'Tên bài, mô tả ngắn và mô hình khối của bài';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return getLessons().map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();
  const color = groupColor(lesson.group);
  return ogCard({
    label: `Design Pattern / ${GROUPS[lesson.group].label}`,
    labelColor: color,
    title: lesson.title,
    description: lesson.description,
    art: <OgModel boxes={MODELS[lesson.slug] ?? MODELS['tong-hop'] ?? []} color={color} size={430} />,
  });
}
