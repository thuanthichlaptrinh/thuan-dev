import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { LessonArt } from '@/components/lesson/LessonArt';
import { getLessons } from '@/lib/content';
import { GROUPS } from '@/lib/groups';
import { catalogJsonLd, pageMetadata } from '@/lib/seo';
import { lessonHref } from '@/lib/site';
import { isTopicId, TOPIC_CONFIGS, TOPIC_IDS } from '@/lib/topic-config';

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TOPIC_IDS.map((topic) => ({ topic }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  if (!isTopicId(topic)) return {};
  const { heading, description } = TOPIC_CONFIGS[topic].catalog;
  return pageMetadata({ title: heading, description, path: `/${topic}` });
}

export default async function CatalogPage({ params }: Props) {
  const { topic } = await params;
  if (!isTopicId(topic)) notFound();
  const { title, catalog, groups } = TOPIC_CONFIGS[topic];
  const lessons = getLessons(topic);

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
      <JsonLd data={catalogJsonLd(topic)} />
      <h1 className="text-4xl font-bold tracking-[-0.02em] sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted">
        {catalog.intro} Chưa biết nên học gì trước thì xem{' '}
        <Link href={lessonHref(topic, 'lo-trinh')} className="font-medium text-accent underline underline-offset-4">
          lộ trình
        </Link>
        .
      </p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {catalog.guides.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={lessonHref(topic, guide.slug)}
              className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-4 text-[15px] font-medium hover:border-ink"
            >
              {guide.label}
            </Link>
          </li>
        ))}
      </ul>

      {groups.map((group) => {
        const items = lessons.filter((lesson) => lesson.group === group);
        return (
          <section key={group} data-group={group} className="mt-14 border-t border-line pt-8 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="text-2xl font-bold text-g-deep">{GROUPS[group].label}</h2>
              <p className="mt-1 text-[15px] text-muted">
                {GROUPS[group].summary}
                <span className="block">
                  {items.length} {topic === 'design-pattern' ? 'pattern' : 'bài'}
                </span>
              </p>
            </div>
            <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:mt-0 xl:grid-cols-3">
              {items.map((lesson) => (
                <li key={lesson.slug}>
                  <Link href={lesson.href} className="group flex gap-4 sm:block">
                    <LessonArt lesson={lesson} size={104} className="size-20 sm:size-26" />
                    <span className="block">
                      <span className="block font-display text-xl font-bold leading-tight group-hover:underline sm:mt-3.5">
                        {lesson.title}
                      </span>
                      <span className="mt-1.5 block text-[15px] leading-relaxed text-muted">{lesson.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
