import type { MetadataRoute } from 'next';
import { getLessons } from '@/lib/content';
import { lessonHref, SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/design-pattern', ...getLessons().map(({ slug }) => lessonHref(slug))].map((path) => ({
    url: new URL(path, SITE.url).href,
  }));
}
