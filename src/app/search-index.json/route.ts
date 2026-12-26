import GithubSlugger from 'github-slugger';
import type { Nodes, Root } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { getAllLessons, getLesson, inOneLanguage } from '@/lib/content';
import type { SearchEntry } from '@/lib/search';
import { TOPIC_CONFIGS } from '@/lib/topic-config';
import type { LessonMeta } from '@/lib/types';

export const dynamic = 'force-static';

const parser = unified().use(remarkParse).use(remarkGfm);

/** Chữ thuần của một node; các khối cách nhau bằng dấu cách. */
function plainText(node: Nodes): string {
  if (node.type === 'html') return node.value.replace(/<[^>]+>/g, ' ');
  if ('value' in node) return node.value;
  if (!('children' in node)) return node.type === 'break' ? ' ' : '';
  const inline = node.type === 'paragraph' || node.type === 'heading' || node.type === 'link' || node.type === 'strong' || node.type === 'emphasis';
  return node.children.map(plainText).join(inline ? '' : ' ');
}

function lessonEntries({ topic, slug }: LessonMeta): SearchEntry[] {
  const lesson = getLesson(topic, slug);
  if (!lesson) return [];
  const base = { href: lesson.href, topic: TOPIC_CONFIGS[topic].title, title: lesson.title, group: lesson.group };
  const entries: SearchEntry[] = [{ ...base, heading: '', anchor: '', text: lesson.description }];
  const slugger = new GithubSlugger();

  for (const node of (parser.parse(inOneLanguage(lesson.body)) as Root).children) {
    if (node.type === 'heading') {
      const heading = plainText(node);
      // Gọi slug() cho mọi tiêu đề để số đếm khi trùng tên giống hệt rehype-slug
      entries.push({ ...base, heading, anchor: slugger.slug(heading), text: '' });
    } else {
      const current = entries[entries.length - 1];
      if (current) current.text += ` ${plainText(node)}`;
    }
  }
  return entries.map((entry) => ({ ...entry, text: entry.text.replace(/\s+/g, ' ').trim().normalize('NFC') }));
}

export function GET() {
  return Response.json(getAllLessons().flatMap(lessonEntries));
}
