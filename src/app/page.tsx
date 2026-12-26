import Link from 'next/link';
import { AuthorSection, Byline } from '@/components/home/Author';
import { PatternFinder } from '@/components/home/PatternFinder';
import { JsonLd } from '@/components/JsonLd';
import { TopicList } from '@/components/layout/TopicList';
import { getLessons, getProblems } from '@/lib/content';
import { pageMetadata, websiteJsonLd } from '@/lib/seo';
import { lessonHref, SITE, STAGES } from '@/lib/site';

export const metadata = pageMetadata({ description: SITE.description, path: '/' });

export default function HomePage() {
  const lessons = getLessons();

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <PatternFinder lessons={lessons.filter((lesson) => lesson.order <= 24)} problems={getProblems()} byline={<Byline />} />

      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-[-0.01em]">Học design pattern theo thứ tự</h2>
              <p className="mt-2 max-w-[60ch] text-muted">
                Các bài đi từ pattern hay dùng tới ít gặp. Bắt đầu với phần nền tảng nếu bạn chưa quen SOLID.
              </p>
            </div>
            <Link
              href={lessonHref('nen-tang')}
              className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 font-semibold text-bg hover:opacity-85"
            >
              Bắt đầu với Nền tảng
            </Link>
          </div>

          <ol className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {STAGES.slice(1, 4).map((stage, index) => (
              <li key={stage.title}>
                <h3 className="text-xl font-bold">
                  {index + 1}. {stage.title}
                </h3>
                <p className="mt-1 text-[15px] text-muted">{stage.note}</p>
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {lessons
                    .filter((lesson) => lesson.stage === index + 1)
                    .map((lesson) => (
                      <li key={lesson.slug} data-group={lesson.group}>
                        <Link href={lessonHref(lesson.slug)} className="group flex min-h-11 items-baseline gap-3 py-2.5 leading-snug">
                          <span aria-hidden className="size-2 shrink-0 -translate-y-0.5 rotate-45 bg-g" />
                          <span>
                            <span className="font-semibold group-hover:underline">{lesson.title}</span>
                            <span className="block text-[15px] text-muted">{lesson.hint}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="chu-de" className="border-t border-line">
        <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="mb-6 text-3xl font-bold tracking-[-0.01em]">Các chủ đề</h2>
          <TopicList wide />
        </div>
      </section>

      <AuthorSection />
    </>
  );
}
