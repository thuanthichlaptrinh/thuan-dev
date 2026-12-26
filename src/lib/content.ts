import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { Lesson, LessonMeta, Problem } from './types';

const CONTENT_DIR = path.join(process.cwd(), 'content/design-pattern');
const WORDS_PER_MINUTE = 220;
/** Bài cuối trong chuỗi bài trước/bài sau; ôn tập và lộ trình nằm ngoài chuỗi. */
const LAST_IN_SEQUENCE = 24;

let cache: Lesson[] | undefined;

function loadLessons(): Lesson[] {
  // Khi dev thì đọc lại mỗi lần để thấy ngay nội dung vừa sửa
  if (cache && process.env.NODE_ENV === 'production') return cache;

  cache = fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
      return {
        ...(data as Omit<LessonMeta, 'slug' | 'readingMinutes'>),
        slug: path.basename(file, '.md'),
        readingMinutes: Math.max(1, Math.ceil(content.split(/\s+/).length / WORDS_PER_MINUTE)),
        body: content.trim(),
      };
    })
    .sort((a, b) => a.order - b.order);
  return cache;
}

export function getLessons(): LessonMeta[] {
  return loadLessons().map(({ body: _body, ...meta }) => meta);
}

export function getPatterns(): LessonMeta[] {
  return getLessons().filter((lesson) => lesson.group !== 'guide');
}

export function getLesson(slug: string): Lesson | undefined {
  return loadLessons().find((lesson) => lesson.slug === slug);
}

export function getAdjacent(slug: string): { prev?: LessonMeta; next?: LessonMeta } {
  const sequence = getLessons().filter((lesson) => lesson.order <= LAST_IN_SEQUENCE);
  const index = sequence.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return {};
  return { prev: sequence[index - 1], next: sequence[index + 1] };
}

/** Đọc bảng "Chọn pattern theo vấn đề" trong bài Tổng hợp. */
export function getProblems(): Problem[] {
  const body = getLesson('tong-hop')?.body ?? '';
  const section = body.split(/^## /m).find((part) => /^[^\n]*Chọn pattern theo vấn đề/.test(part)) ?? '';
  return [...section.matchAll(/^\| (.+?) \| \[[^\]]+\]\(\/design-pattern\/([\w-]+)\)/gm)].map(([, text = '', slug = '']) => ({
    text,
    slug,
  }));
}
