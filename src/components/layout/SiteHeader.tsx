import { SearchDialog } from '@/components/search/SearchDialog';
import { getNavLessons } from '@/lib/content';
import { MobileNav } from './MobileNav';
import { SectionNav } from './SectionNav';
import { ThemeToggle } from './ThemeToggle';
import { TopicMenu } from './TopicMenu';
import { Wordmark } from './Wordmark';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-header">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-2 px-4 sm:px-6">
        <MobileNav lessons={{ 'design-pattern': getNavLessons('design-pattern'), 'system-design': getNavLessons('system-design'), backend: getNavLessons('backend'), 'co-so-du-lieu': getNavLessons('co-so-du-lieu') }} />
        <Wordmark />
        <span aria-hidden className="ml-3 hidden h-5 w-px bg-line lg:block" />
        <TopicMenu />
        <SectionNav layout="header" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <SearchDialog />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
