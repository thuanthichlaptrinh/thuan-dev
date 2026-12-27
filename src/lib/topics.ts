import type { Group, TopicId } from './types';

export interface Topic {
  title: string;
  /** Đường dẫn trang chính. Có `href` nghĩa là chủ đề đã mở, chưa có thì nằm ở phần "Sắp mở". */
  href?: string;
  /** Một dòng mô tả, chỉ hiện khi chủ đề đã mở. */
  summary?: string;
  /** Ba mô hình khối làm hình của chủ đề. Nền lấy màu nhạt của nhóm đầu tiên. */
  art?: { topic: TopicId; slug: string; group: Group }[];
}

export interface Area {
  title: string;
  topics: Topic[];
}

/** Header, menu điện thoại và trang chủ đều đọc danh sách này. */
export const AREAS: Area[] = [
  {
    title: 'Thiết kế phần mềm',
    topics: [
      {
        title: 'Design Pattern',
        summary: '23 pattern, bốn ngôn ngữ code',
        href: '/design-pattern',
        art: [
          { topic: 'design-pattern', slug: 'decorator', group: 'structural' },
          { topic: 'design-pattern', slug: 'strategy', group: 'behavioral' },
          { topic: 'design-pattern', slug: 'builder', group: 'creational' },
        ],
      },
      {
        title: 'System Design',
        summary: 'Mô phỏng và bài thiết kế thật',
        href: '/system-design',
        art: [
          { topic: 'system-design', slug: 'load-balancer', group: 'scaling' },
          { topic: 'system-design', slug: 'database-va-index', group: 'data' },
          { topic: 'system-design', slug: 'dat-ve', group: 'case' },
        ],
      },
    ],
  },
  {
    title: 'AI Engineer',
    topics: [
      { title: 'Machine Learning' },
      { title: 'Deep Learning' },
      { title: 'RAG' },
    ],
  },
  {
    title: 'Web và App',
    topics: [
      {
        title: 'Backend',
        summary: 'HTTP, SQL, API và vận hành',
        href: '/backend',
        art: [
          { topic: 'backend', slug: 'server-khong-framework', group: 'foundation' },
          { topic: 'backend', slug: 'migration', group: 'data' },
          { topic: 'backend', slug: 'to-chuc-code', group: 'application' },
        ],
      },
      {
        title: 'Cơ sở dữ liệu',
        summary: 'SQL, index, transaction, NoSQL',
        href: '/co-so-du-lieu',
        art: [
          { topic: 'co-so-du-lieu', slug: 'co-so-du-lieu-la-gi', group: 'query' },
          { topic: 'co-so-du-lieu', slug: 'mo-hinh-quan-he', group: 'modeling' },
          { topic: 'co-so-du-lieu', slug: 'index-b-tree', group: 'performance' },
        ],
      },
      { title: 'Web' },
      { title: 'App' },
      { title: 'Framework' },
    ],
  },
];

export function findTopic(pathname: string): Topic | undefined {
  return AREAS.flatMap((area) => area.topics).find(
    ({ href }) => href && (pathname === href || pathname.startsWith(`${href}/`)),
  );
}
