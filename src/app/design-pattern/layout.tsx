import type { ReactNode } from 'react';
import { LessonShell } from '@/components/layout/LessonShell';
import { getLessons } from '@/lib/content';

export default function DesignPatternLayout({ children }: { children: ReactNode }) {
  return <LessonShell lessons={getLessons()}>{children}</LessonShell>;
}
