import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { DEFAULT_LANGUAGE, languagesIn, toLanguage } from './languages';
import { lessonHref } from './site';
import { TOPIC_CONFIGS, TOPIC_IDS } from './topic-config';
import type { Lesson, LessonMeta, NavLesson, Problem, TopicId } from './types';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const WORDS_PER_MINUTE = 220;

const cache = new Map<TopicId, Lesson[]>();

/** Nội dung mà một người đọc nhìn thấy: bỏ sơ đồ, code và phần viết riêng của các ngôn ngữ khác. */
export function inOneLanguage(markdown: string): string {
  return markdown
    .replace(/^```(?:flow|sequence|simulation)\n[\s\S]*?^```$/gm, '')
    .replace(/^```(\w+)\n[\s\S]*?^```$(?:\n+```text\n[\s\S]*?^```$)?/gm, (block: string, fence: string) => {
      const language = toLanguage(fence);
      return language && language !== DEFAULT_LANGUAGE ? '' : block;
    })
    .replace(/^:::([a-z ]+)\n([\s\S]*?)^:::$/gm, (_, names: string, inner: string) =>
      names.split(' ').includes(DEFAULT_LANGUAGE) ? inner : '',
    );
}

function loadLessons(topic: TopicId): Lesson[] {
  // Khi dev thì đọc lại mỗi lần để thấy ngay nội dung vừa sửa
  const cached = cache.get(topic);
  if (cached && process.env.NODE_ENV === 'production') return cached;

  const dir = path.join(CONTENT_DIR, topic);
  const lessons = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'));
      const slug = path.basename(file, '.md');
      return {
        ...(data as Omit<LessonMeta, 'topic' | 'slug' | 'href' | 'readingMinutes' | 'languages'>),
        topic,
        slug,
        href: lessonHref(topic, slug),
        readingMinutes: Math.max(1, Math.ceil(inOneLanguage(content).split(/\s+/).length / WORDS_PER_MINUTE)),
        languages: languagesIn(content),
        body: content.trim(),
      };
    })
    .sort((a, b) => a.order - b.order);
  cache.set(topic, lessons);
  return lessons;
}

export function getLessons(topic: TopicId): LessonMeta[] {
  return loadLessons(topic).map(({ body: _body, ...meta }) => meta);
}

export function getAllLessons(): LessonMeta[] {
  return TOPIC_IDS.flatMap(getLessons);
}

/** Phần thông tin vừa đủ cho danh sách bài, để không gửi thừa xuống trình duyệt. */
export function getNavLessons(topic: TopicId): NavLesson[] {
  return loadLessons(topic).map(({ slug, title, group, stage, href }) => ({ slug, title, group, stage, href }));
}

export function getLesson(topic: TopicId, slug: string): Lesson | undefined {
  return loadLessons(topic).find((lesson) => lesson.slug === slug);
}

export function getAdjacent({ topic, slug }: LessonMeta): { prev?: LessonMeta; next?: LessonMeta } {
  const sequence = getLessons(topic).filter((lesson) => lesson.order <= TOPIC_CONFIGS[topic].lastInSequence);
  const index = sequence.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return {};
  return { prev: sequence[index - 1], next: sequence[index + 1] };
}

/** Đọc bảng "vấn đề → bài" của một chủ đề. */
export function getProblems(topic: TopicId): Problem[] {
  const { slug, heading } = TOPIC_CONFIGS[topic].problems;
  const body = getLesson(topic, slug)?.body ?? '';
  const section = body.split(/^## /m).find((part) => part.split('\n')[0]?.includes(heading)) ?? '';
  return [...section.matchAll(/^\| (.+?) \| \[[^\]]+\]\((\/[\w-]+\/[\w-]+)\)/gm)].map(([, text = '', href = '']) => ({ text, href }));
}
