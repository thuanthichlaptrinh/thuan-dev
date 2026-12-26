import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { LessonShell } from '@/components/layout/LessonShell';
import { getNavLessons } from '@/lib/content';
import { isTopicId } from '@/lib/topic-config';

export default async function TopicLayout({ children, params }: { children: ReactNode; params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  if (!isTopicId(topic)) notFound();
  return (
    <LessonShell topic={topic} lessons={getNavLessons(topic)}>
      {children}
    </LessonShell>
  );
}
