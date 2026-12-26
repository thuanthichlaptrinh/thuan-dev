import type { Metadata } from 'next';
import { GROUPS } from './groups';
import { LANGUAGES } from './languages';
import { AUTHOR, lessonHref, SITE } from './site';
import type { LessonMeta } from './types';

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

/** Tiêu đề trên Google, viết theo cách người ta thường tìm. */
export function lessonTitle(lesson: LessonMeta): string {
  if (lesson.seoTitle) return lesson.seoTitle;
  return lesson.group === 'guide' ? lesson.title : `${lesson.title} pattern là gì? Ví dụ ${languageNames(lesson)}`;
}

export function lessonDescription(lesson: LessonMeta): string {
  return lesson.group === 'guide' ? lesson.description : `${lesson.description} Có ví dụ ${languageNames(lesson)} chạy được, sơ đồ class và bài tập.`;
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

export function catalogJsonLd() {
  return breadcrumb([{ name: 'Trang chủ', path: '/' }, { name: 'Design Pattern', path: '/design-pattern' }]);
}

export function lessonJsonLd(lesson: LessonMeta) {
  const path = lessonHref(lesson.slug);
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
        { name: 'Design Pattern', path: '/design-pattern' },
        { name: lesson.title, path },
      ]),
    ],
  };
}
