import { getAllLessons, getProblems } from '@/lib/content';
import { toKeywords } from '@/lib/find';
import { TOPIC_IDS } from '@/lib/topic-config';
import { findTopic } from '@/lib/topics';
import type { SearchEntry } from './HomeSearch';

const iconOf = (href: string) => findTopic(href)?.icon ?? '';

/** Dữ liệu cho ô tìm: bảng "vấn đề → bài" của mọi chủ đề, rồi tới các bài chưa có trong bảng. */
export function searchEntries(): SearchEntry[] {
  const lessons = new Map(getAllLessons().map((lesson) => [lesson.href, lesson]));
  const lessonAt = (href: string) => {
    const lesson = lessons.get(href);
    if (!lesson) throw new Error(`Trang chủ trỏ tới bài không có: ${href}`);
    return lesson;
  };

  const problems = TOPIC_IDS.flatMap(getProblems).map(({ text, href }) => {
    const { title, hint } = lessonAt(href);
    return { text, href, title, icon: iconOf(href), keywords: toKeywords(text, title, hint) };
  });
  const known = new Set(problems.map(({ href }) => href));
  const others = [...lessons.values()]
    .filter(({ href, group }) => group !== 'guide' && !known.has(href))
    .map(({ description, href, title, hint }) => ({ text: description, href, title, icon: iconOf(href), keywords: toKeywords(title, hint, description) }));

  return [...problems, ...others];
}
