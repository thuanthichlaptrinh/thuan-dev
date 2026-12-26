import type { Metadata } from 'next';
import { GROUPS } from './groups';
import { LANGUAGES } from './languages';
import { AUTHOR, SITE } from './site';
import { TOPIC_CONFIGS } from './topic-config';
import type { LessonMeta, TopicId } from './types';

const absolute = (path: string) => new URL(path, SITE.url).href;

const PERSON = { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.github };

/** Metadata chung cho một trang. Ảnh chia sẻ lấy từ file opengraph-image gần nhất. */
export function pageMetadata({ title, description, path, type = 'website' }: {
  title?: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
}): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type, url: path, siteName: SITE.name, locale: 'vi_VN' },
    twitter: { card: 'summary_large_image' },
  };
}

/** Ví dụ "Java, TypeScript, Python, PHP". */
function languageNames({ languages }: LessonMeta): string {
  return languages.map((id) => LANGUAGES[id].label).join(', ');
}

const isPattern = ({ topic, group }: LessonMeta) => topic === 'design-pattern' && group !== 'guide';

/** Tiêu đề trên Google, viết theo cách người ta thường tìm. */
export function lessonTitle(lesson: LessonMeta): string {
  if (lesson.seoTitle) return lesson.seoTitle;
  return !isPattern(lesson) ? lesson.title : `${lesson.title} pattern là gì? Ví dụ ${languageNames(lesson)}`;
}

export function lessonDescription(lesson: LessonMeta): string {
  return !isPattern(lesson) ? lesson.description : `${lesson.description} Có ví dụ ${languageNames(lesson)} chạy được, sơ đồ class và bài tập.`;
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    name: SITE.name,
    alternateName: 'Thuan Dev',
    url: absolute('/'),
    description: SITE.description,
    inLanguage: 'vi',
    author: PERSON,
  };
}

function breadcrumb(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: absolute(path) })),
  };
}

export function catalogJsonLd(topic: TopicId) {
  return breadcrumb([{ name: 'Trang chủ', path: '/' }, { name: TOPIC_CONFIGS[topic].title, path: `/${topic}` }]);
}

export function lessonJsonLd(lesson: LessonMeta) {
  const path = lesson.href;
  return {
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: lessonTitle(lesson),
        description: lessonDescription(lesson),
        url: absolute(path),
        mainEntityOfPage: absolute(path),
        image: absolute(`${path}/opengraph-image`),
        inLanguage: 'vi',
        articleSection: GROUPS[lesson.group].label,
        author: PERSON,
      },
      breadcrumb([
        { name: 'Trang chủ', path: '/' },
        { name: TOPIC_CONFIGS[lesson.topic].title, path: `/${lesson.topic}` },
        { name: lesson.title, path },
      ]),
    ],
  };
}
