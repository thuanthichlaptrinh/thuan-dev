import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { AuthorSection } from '@/components/home/Author';
import { HomeSearch } from '@/components/home/HomeSearch';
import { LogoBelt } from '@/components/home/LogoBelt';
import { MotionToggle, MotionZone } from '@/components/home/MotionZone';
import { searchEntries } from '@/components/home/search-entries';
import { JsonLd } from '@/components/JsonLd';
import { getLessons } from '@/lib/content';
import { pageMetadata, websiteJsonLd } from '@/lib/seo';
import { lessonHref, SITE } from '@/lib/site';
import { TOPIC_CONFIGS, TOPIC_IDS } from '@/lib/topic-config';
import { findTopic, TECHS, UPCOMING_AREAS } from '@/lib/topics';
import type { TopicId } from '@/lib/types';

export const metadata = pageMetadata({ description: SITE.description, path: '/' });

const ORDERED = [...TOPIC_IDS].sort((a, b) => TOPIC_CONFIGS[a].home.order - TOPIC_CONFIGS[b].home.order);
const TABLES = TOPIC_IDS.map((topic) => ({ title: TOPIC_CONFIGS[topic].title, href: lessonHref(topic, TOPIC_CONFIGS[topic].problems.slug) }));
const SOON = [
  ...UPCOMING_AREAS.flatMap(({ topics }) => topics).map(({ title, icon }) => ({ title, src: `/topics/${icon}.svg` })),
  ...TECHS.filter(({ href }) => !href).map(({ title, icon }) => ({ title, src: `/tech/${icon}.svg` })),
];

function TopicTile({ topic }: { topic: TopicId }) {
  const { title, home, groups } = TOPIC_CONFIGS[topic];
  const count = getLessons(topic).filter(({ group }) => groups.includes(group)).length;
  return (
    <li className="group relative flex flex-col rounded-xl border border-line bg-bg p-5 transition-colors hover:border-brand">
      <img src={`/topics/${findTopic(`/${topic}`)?.icon}.svg`} alt="" width={56} height={56} className="size-14" />
      <h3 className="mt-4 text-xl font-bold">
        <Link href={`/${topic}`} className="after:absolute after:inset-0 after:rounded-xl group-hover:text-accent">
          {title}
        </Link>
      </h3>
      <p className="mt-1.5 flex-1 text-[15px] leading-relaxed text-muted">{home.text}</p>
      <p className="mt-4 flex items-center justify-between text-[15px] font-semibold">
        {count} bài
        <ArrowRight aria-hidden className="size-4.5 text-accent" />
      </p>
    </li>
  );
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <section className="mx-auto max-w-[1360px] px-4 pb-16 pt-12 text-center sm:px-6 lg:pt-20">
        <h1 className="text-[clamp(2.4rem,5.4vw,4.25rem)] font-bold leading-[1.15] tracking-[-0.025em]">Tài liệu tiếng&nbsp;Việt cho&nbsp;dev</h1>
        <p className="mx-auto mt-4 max-w-[52ch] text-balance text-lg text-muted">Giải thích bằng lời dễ hiểu, kèm sơ đồ và ví dụ.</p>
        <HomeSearch entries={searchEntries()} tables={TABLES} />
      </section>

      <section id="chu-de" className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 lg:py-16">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="text-2xl font-bold">Lộ trình học</h2>
            <p className="text-[15px] text-muted">Mới học thì chọn Backend.</p>
          </div>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {ORDERED.map((topic) => (
              <TopicTile key={topic} topic={topic} />
            ))}
          </ul>

          <MotionZone className="mt-14">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold">Công nghệ</h2>
              <MotionToggle className="-mr-2.5" />
            </div>
            <div className="mt-5">
              <LogoBelt techs={TECHS.filter(({ href }) => href)} />
            </div>
          </MotionZone>

          <div className="mt-12 border-t border-line pt-6">
            <h2 className="text-lg font-bold">Sắp mở</h2>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-[15px] text-muted">
              {SOON.map(({ title, src }) => (
                <li key={title} className="flex items-center gap-2">
                  <img src={src} alt="" width={20} height={20} className="size-5 opacity-75" />
                  {title}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <AuthorSection />
    </>
  );
}
