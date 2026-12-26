// Chuyển tài liệu từ repo design-pattern sang content/design-pattern. Chỉ cần chạy một lần:
//   node scripts/import-design-pattern.ts ../design-pattern
// Chạy lại sẽ ghi đè các file đã có trong content/design-pattern.
import fs from 'node:fs';
import path from 'node:path';
import type { Group, LessonMeta } from '../src/lib/types';

type Frontmatter = Omit<LessonMeta, 'slug' | 'readingMinutes'>;
type PatternGroup = Exclude<Group, 'guide'>;

const source = process.argv[2] ?? '';
if (!source || !fs.existsSync(path.join(source, 'docs'))) {
  console.error('Cách dùng: node scripts/import-design-pattern.ts <thư mục repo design-pattern>');
  process.exit(1);
}
const target = path.join(import.meta.dirname, '../content/design-pattern');
const BASE = '/design-pattern';

const GROUPS: Record<PatternGroup, string[]> = {
  creational: ['factory-method', 'abstract-factory', 'builder', 'prototype', 'singleton'],
  structural: ['adapter', 'bridge', 'composite', 'decorator', 'facade', 'flyweight', 'proxy'],
  behavioral: [
    'chain-of-responsibility', 'command', 'interpreter', 'iterator', 'mediator', 'memento',
    'observer', 'state', 'strategy', 'template-method', 'visitor',
  ],
};

const GUIDES: Record<string, Omit<Frontmatter, 'group'>> = {
  'nen-tang': {
    title: 'Nền tảng',
    description: 'OOP, composition, SOLID và cách đọc sơ đồ UML: những thứ cần nắm trước khi học pattern đầu tiên.',
    hint: 'OOP, SOLID và cách đọc sơ đồ',
    order: 0,
    stage: 0,
  },
  'tong-hop': {
    title: 'Tổng hợp',
    description: 'Chọn pattern theo vấn đề, phân biệt các cặp dễ nhầm, bài tập cuối khóa và câu hỏi phỏng vấn.',
    hint: 'chọn pattern và phân biệt các cặp dễ nhầm',
    order: 24,
    stage: 4,
  },
  'on-tap': {
    title: 'Câu hỏi ôn tập',
    description: 'Câu hỏi tự kiểm tra cho ba giai đoạn học pattern.',
    hint: 'tự kiểm tra sau mỗi giai đoạn',
    order: 25,
    stage: 4,
  },
  'lo-trinh': {
    title: 'Lộ trình',
    description: 'Thứ tự nên học 23 pattern, chia theo giai đoạn, kèm mốc để biết khi nào nên đi tiếp.',
    hint: 'thứ tự học và mốc từng giai đoạn',
    order: 26,
    stage: 4,
  },
};

const slugOf = (file: string) => path.basename(file, '.md').replace(/^\d+-/, '');
const groupOf = (slug: string): Group =>
  (Object.keys(GROUPS) as PatternGroup[]).find((group) => GROUPS[group].includes(slug)) ?? 'guide';
const stageOf = (order: number) => (order <= 7 ? 1 : order <= 16 ? 2 : 3);

const rewriteLinks = (text: string) =>
  text
    .replace(/\]\((?:\.\.\/)?README\.md(#[^)]*)?\)/g, `](${BASE}/lo-trinh$1)`)
    .replace(/\]\((?:docs\/)?([\w-]+)\.md(#[^)]*)?\)/g, (_, name: string, hash = '') => `](${BASE}/${slugOf(name)}${hash})`);

function write(slug: string, meta: Frontmatter, body: string) {
  const frontmatter = Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  const text = `---\n${frontmatter.join('\n')}\n---\n\n${rewriteLinks(body).trim()}\n`;
  fs.writeFileSync(path.join(target, `${slug}.md`), text);
}

fs.mkdirSync(target, { recursive: true });
const readme = fs.readFileSync(path.join(source, 'README.md'), 'utf8').normalize('NFC');

// "- [ ] [1. Strategy](docs/01-strategy.md): thay đổi thuật toán (...)"
const hints: Record<string, string | undefined> = Object.fromEntries(
  [...readme.matchAll(/^- \[ \] \[\d+\. [^\]]+\]\(docs\/([\w-]+)\.md\): ([^(\n]+)/gm)].map(([, file = '', hint = '']) => [
    slugOf(file),
    hint.trim(),
  ]),
);

for (const file of fs.readdirSync(path.join(source, 'docs')).filter((name) => name.endsWith('.md'))) {
  const slug = slugOf(file);
  let body = fs.readFileSync(path.join(source, 'docs', file), 'utf8').normalize('NFC');
  const h1 = body.match(/^# (?:\d+\. )?(.+)$/m)?.[1]?.trim();

  body = body
    .replace(/^# .+\n/, '')
    .replace(/^\[Lộ trình\]\(\.\.\/README\.md\).*$/gm, '')
    .replace(/^\*\*(Có bài thực hành|Trong bài):\*\*.*$/gm, '')
    .trim()
    .replace(/\n---\s*$/, '');

  const guide = GUIDES[slug];
  if (guide) {
    const { title, description, hint, order, stage } = guide;
    write(slug, { title, description, hint, group: 'guide', order, stage }, body);
    continue;
  }

  const [line = '', description] = body.match(/^\*\*(.+)\*\*\n/) ?? [];
  const order = Number.parseInt(file, 10);
  const group = groupOf(slug);
  const hint = hints[slug];
  if (!h1 || !description || !hint || group === 'guide') throw new Error(`Thiếu thông tin cho ${slug}`);
  write(
    slug,
    { title: h1, description, hint, group, order, stage: stageOf(order) },
    body.slice(line.length),
  );
}

const section = (title: string) => {
  const start = readme.indexOf(`\n## ${title}\n`);
  if (start < 0) throw new Error(`README không có mục "${title}"`);
  const end = readme.indexOf('\n## ', start + 1);
  return readme.slice(start, end < 0 ? undefined : end).trim();
};

const roadmap = ['Cần biết trước', 'Lộ trình', 'Cách học một pattern', 'Chạy ví dụ', 'Đọc thêm']
  .map(section)
  .join('\n\n')
  .replace('## Lộ trình\n', '## Các giai đoạn\n')
  .replace(/ \(\[thực hành\]\([^)]*\)\)/g, '')
  // Trên web, tên file nằm ở thanh tiêu đề của khối code
  .replace('tên file ghi ở dòng đầu.', 'tên file ghi ở đầu khối code.')
  // Đưa link ra khỏi tiêu đề để mục lục và anchor gọn
  .replace(/^(### .+?) \(\[([^\]]+)\]\(([^)]+)\)\)$/gm, '$1\n\nXem [$2]($3).');

const roadmapMeta = GUIDES['lo-trinh'];
if (!roadmapMeta) throw new Error('Thiếu thông tin cho lo-trinh');
write('lo-trinh', { ...roadmapMeta, group: 'guide' }, roadmap);
console.log(`Đã ghi ${fs.readdirSync(target).length} file vào ${path.relative(process.cwd(), target)}`);
