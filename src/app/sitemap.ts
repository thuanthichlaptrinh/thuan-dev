import type { MetadataRoute } from 'next';
import { getAllLessons } from '@/lib/content';
import { SITE } from '@/lib/site';
import { TOPIC_IDS } from '@/lib/topic-config';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', ...TOPIC_IDS.map((topic) => `/${topic}`), ...getAllLessons().map(({ href }) => href)].map((path) => ({
    url: new URL(path, SITE.url).href,
  }));
}
