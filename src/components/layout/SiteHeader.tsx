import { SearchDialog } from '@/components/search/SearchDialog';
import { getNavLessons } from '@/lib/content';
import { TOPIC_CONFIGS, topicOf } from '@/lib/topic-config';
import { AREAS } from '@/lib/topics';
import { MobileNav } from './MobileNav';
import { SectionNav } from './SectionNav';
import { ThemeToggle } from './ThemeToggle';
import { TopicMenu } from './TopicMenu';
import type { StageLink } from './TopicPanel';
import { Wordmark } from './Wordmark';

/** Nhóm chỉ có một chủ đề thì menu hiện thêm các giai đoạn của chủ đề đó, mỗi giai đoạn mở bài đầu tiên. */
function stagesByArea(): Record<string, StageLink[]> {
  return Object.fromEntries(
    AREAS.flatMap(({ title, topics }) => {
      const topic = topics.length === 1 ? topicOf(topics[0]?.href ?? '') : undefined;
      if (!topic) return [];
      const lessons = getNavLessons(topic).filter(({ group }) => group !== 'guide');
      const links = TOPIC_CONFIGS[topic].stages.flatMap((stage, index) => {
        const first = lessons.find((lesson) => lesson.stage === index);
        return first ? [{ title: stage.title, href: first.href }] : [];
      });
      return [[title, links]];
    }),
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-header">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-2 px-4 sm:px-6">
        <MobileNav lessons={{ 'design-pattern': getNavLessons('design-pattern'), 'system-design': getNavLessons('system-design'), backend: getNavLessons('backend'), 'co-so-du-lieu': getNavLessons('co-so-du-lieu') }} />
        <Wordmark />
        <span aria-hidden className="ml-3 hidden h-5 w-px bg-line lg:block" />
        <TopicMenu stages={stagesByArea()} />
        <SectionNav layout="header" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <SearchDialog />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
