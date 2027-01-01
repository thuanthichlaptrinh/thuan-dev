import { AuthorSection } from '@/components/home/Author';
import { Hero } from '@/components/home/Hero';
import { type FinderEntry, ProblemFinder } from '@/components/home/ProblemFinder';
import { TopicOverview } from '@/components/home/TopicOverview';
import { JsonLd } from '@/components/JsonLd';
import { getAllLessons, getProblems } from '@/lib/content';
import { fold } from '@/lib/fold';
import { pageMetadata, websiteJsonLd } from '@/lib/seo';
import { lessonHref, SITE } from '@/lib/site';
import { TOPIC_CONFIGS, TOPIC_IDS } from '@/lib/topic-config';
import { findTopic } from '@/lib/topics';

export const metadata = pageMetadata({ description: SITE.description, path: '/' });

/** Bảng vấn đề của mọi chủ đề, xếp xen kẽ để danh sách chưa tìm gì vẫn có đủ mỗi chủ đề. */
function finderEntries(): FinderEntry[] {
  const lessons = new Map(getAllLessons().map((lesson) => [lesson.href, lesson]));
  return TOPIC_IDS.flatMap((topic) => getProblems(topic).map((problem, index) => ({ ...problem, index })))
    .sort((a, b) => a.index - b.index)
    .flatMap(({ text, href }) => {
      const lesson = lessons.get(href);
      const icon = findTopic(href)?.icon;
      return lesson && icon ? [{ text, href, icon, title: lesson.title, keywords: fold(`${text} ${lesson.title} ${lesson.hint} ${lesson.description}`) }] : [];
    });
}

const tables = TOPIC_IDS.map((topic) => ({ title: TOPIC_CONFIGS[topic].title, href: lessonHref(topic, TOPIC_CONFIGS[topic].problems.slug) }));

export default function HomePage() {
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <Hero />
      <TopicOverview />
      <ProblemFinder entries={finderEntries()} tables={tables} />
      <AuthorSection />
    </>
  );
}
