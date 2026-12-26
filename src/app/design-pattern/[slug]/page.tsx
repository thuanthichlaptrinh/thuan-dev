import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PatternDiagram } from '@/components/diagram/PatternDiagram';
import { JsonLd } from '@/components/JsonLd';
import { LanguagePicker } from '@/components/lesson/LanguagePicker';
import { TableOfContents } from '@/components/lesson/TableOfContents';
import { Tile } from '@/components/tiles/Tile';
import { getAdjacent, getLesson, getLessons } from '@/lib/content';
import { GROUPS } from '@/lib/groups';
import { renderMarkdown } from '@/lib/markdown';
import { lessonDescription, lessonJsonLd, lessonTitle, pageMetadata } from '@/lib/seo';
import { lessonHref } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getLessons().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  if (!lesson) return {};
  return pageMetadata({
    title: lessonTitle(lesson),
    description: lessonDescription(lesson),
    path: lessonHref(lesson.slug),
    type: 'article',
  });
}

export default async function LessonPage({ params }: Props) {
  const lesson = getLesson((await params).slug);
  if (!lesson) notFound();

  // Sơ đồ đặt ngay sau phần "Các vai", trước khi đọc code
  const split = lesson.group === 'guide' ? -1 : lesson.body.indexOf('\n## Ví dụ');
  const [intro, rest] = await Promise.all([
    renderMarkdown(split < 0 ? lesson.body : lesson.body.slice(0, split), lesson.body),
    split < 0 ? null : renderMarkdown(lesson.body.slice(split), lesson.body),
  ]);
  const headings = [...intro.headings, ...(rest?.headings ?? [])];
  const { prev, next } = getAdjacent(lesson.slug);
  const hasCode = lesson.languages.some((id) => lesson.body.includes(`\n\`\`\`${id}\n`));

  return (
    <div
      data-group={lesson.group}
      className="min-w-0 xl:grid xl:grid-cols-[minmax(0,46rem)_minmax(0,1fr)] xl:gap-12"
    >
      <JsonLd data={lessonJsonLd(lesson)} />
      <article className="min-w-0 max-w-[46rem] pb-20 pt-8 lg:pt-12">
        <header className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-7">
          <Tile slug={lesson.slug} group={lesson.group} size={128} className="size-24 shrink-0 rounded-md sm:size-32" />
          <div className="min-w-0">
            <p className="text-sm text-muted">
              <Link href="/design-pattern" className="underline-offset-4 hover:text-ink hover:underline">
                Design Pattern
              </Link>
              <span aria-hidden> / </span>
              <span className="font-semibold text-g-deep">{GROUPS[lesson.group].label}</span>
              <span> · đọc {lesson.readingMinutes} phút</span>
            </p>
            <h1 className="mt-1.5 text-4xl font-bold tracking-[-0.02em] sm:text-5xl">{lesson.title}</h1>
            <p className="mt-3 text-lg leading-relaxed">{lesson.description}</p>
            {/* Trang không có khối code nào thì đặt ô chọn ngôn ngữ ở đây */}
            {lesson.languages.length > 1 && !hasCode && (
              <div className="mt-4">
                <LanguagePicker languages={lesson.languages} />
              </div>
            )}
          </div>
        </header>

        <TableOfContents headings={headings} variant="inline" />

        <div className="prose">{intro.content}</div>
        {rest && (
          <>
            <div className="mb-14 mt-8">
              <PatternDiagram slug={lesson.slug} title={lesson.title} languages={lesson.languages} />
            </div>
            <div className="prose">{rest.content}</div>
          </>
        )}

        {(prev || next) && (
          <nav aria-label="Bài trước và bài sau" className="mt-16 grid gap-4 border-t border-line pt-8 sm:grid-cols-2">
            {prev && (
              <Link
                href={lessonHref(prev.slug)}
                data-group={prev.group}
                className="group flex items-center gap-4 rounded-lg border border-line bg-surface p-3 hover:border-g"
              >
                <Tile slug={prev.slug} group={prev.group} size={56} className="shrink-0 rounded" />
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-sm text-muted">
                    <ArrowLeft aria-hidden className="size-4" /> Bài trước
                  </span>
                  <span className="block font-semibold leading-snug">{prev.title}</span>
                </span>
              </Link>
            )}
            {next && (
              <Link
                href={lessonHref(next.slug)}
                data-group={next.group}
                className="group flex flex-row-reverse items-center gap-4 rounded-lg border border-line bg-surface p-3 text-right hover:border-g sm:col-start-2"
              >
                <Tile slug={next.slug} group={next.group} size={56} className="shrink-0 rounded" />
                <span className="min-w-0">
                  <span className="flex items-center justify-end gap-1 text-sm text-muted">
                    Bài tiếp theo <ArrowRight aria-hidden className="size-4" />
                  </span>
                  <span className="block font-semibold leading-snug">{next.title}</span>
                </span>
              </Link>
            )}
          </nav>
        )}
      </article>

      <aside className="hidden xl:block">
        <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto py-14 pl-4">
          <TableOfContents headings={headings} variant="rail" />
        </div>
      </aside>
    </div>
  );
}
