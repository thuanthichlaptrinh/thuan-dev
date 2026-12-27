import { AuthorSection, Byline } from '@/components/home/Author';
import { PatternFinder } from '@/components/home/PatternFinder';
import { TopicOutline } from '@/components/home/TopicOutline';
import { JsonLd } from '@/components/JsonLd';
import { TopicList } from '@/components/layout/TopicList';
import { getAllLessons, getProblems } from '@/lib/content';
import { pageMetadata, websiteJsonLd } from '@/lib/seo';
import { SITE } from '@/lib/site';
import { TOPIC_IDS } from '@/lib/topic-config';
import type { LessonCard } from '@/lib/types';

export const metadata = pageMetadata({ description: SITE.description, path: '/' });

const toCard = ({ topic, slug, href, title, description, hint, group, order }: LessonCard): LessonCard => ({ topic, slug, href, title, description, hint, group, order });

export default function HomePage() {
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <PatternFinder
        lessons={getAllLessons().map(toCard)}
        problems={TOPIC_IDS.map(getProblems)}
        byline={<Byline />}
      />
      {TOPIC_IDS.map((topic, index) => (
        <TopicOutline key={topic} topic={topic} className={index % 2 === 0 ? 'bg-surface' : ''} />
      ))}

      <section id="chu-de" className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="mb-6 text-3xl font-bold tracking-[-0.01em]">Các chủ đề</h2>
          <TopicList layout="wide" />
        </div>
      </section>

      <AuthorSection />
    </>
  );
}
