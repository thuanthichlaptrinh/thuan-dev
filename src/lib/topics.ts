import type { Group, TopicId } from './types';

export interface Topic {
  title: string;
  /** Tên file trong `public/topics/`, không gồm đuôi `.svg`. */
  icon: string;
  /** Đường dẫn trang chính. Có `href` nghĩa là chủ đề đã mở, chưa có thì nằm ở phần "Sắp mở". */
  href?: string;
  /** Một dòng mô tả, chỉ hiện khi chủ đề đã mở. */
  summary?: string;
  /** Ba mô hình khối làm hình của chủ đề ở trang chủ. Nền lấy màu nhạt của nhóm đầu tiên. */
  art?: { topic: TopicId; slug: string; group: Group }[];
}

export interface Area {
  title: string;
  /** Một câu dưới tên nhóm ở menu. */
  summary: string;
  topics: Topic[];
}

/** Header, menu điện thoại và trang chủ đều đọc danh sách này. */
export const AREAS: Area[] = [
  {
    title: 'Thiết kế phần mềm',
    summary: 'Viết code dễ sửa, và ghép thành hệ thống chịu được tải.',
    topics: [
      {
        title: 'Design Pattern',
        icon: 'design-pattern',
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
        icon: 'system-design',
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
    title: 'Lập trình web',
    summary: 'Từ giao diện trên trình duyệt tới máy chủ phía sau.',
    topics: [
      {
        title: 'Backend',
        icon: 'backend',
        summary: 'HTTP, SQL, API và vận hành',
        href: '/backend',
        art: [
          { topic: 'backend', slug: 'server-khong-framework', group: 'foundation' },
          { topic: 'backend', slug: 'migration', group: 'data' },
          { topic: 'backend', slug: 'to-chuc-code', group: 'application' },
        ],
      },
      { title: 'Frontend', icon: 'frontend' },
      { title: 'Framework', icon: 'framework' },
    ],
  },
  {
    title: 'Ứng dụng di động',
    summary: 'Ứng dụng chạy trên điện thoại.',
    topics: [{ title: 'Mobile App', icon: 'mobile-app' }],
  },
  {
    title: 'Cơ sở dữ liệu',
    summary: 'Lưu dữ liệu không sai, tìm lại nhanh.',
    topics: [
      {
        title: 'Cơ sở dữ liệu',
        icon: 'co-so-du-lieu',
        summary: 'SQL, index, transaction, NoSQL',
        href: '/co-so-du-lieu',
        art: [
          { topic: 'co-so-du-lieu', slug: 'co-so-du-lieu-la-gi', group: 'query' },
          { topic: 'co-so-du-lieu', slug: 'mo-hinh-quan-he', group: 'modeling' },
          { topic: 'co-so-du-lieu', slug: 'index-b-tree', group: 'performance' },
        ],
      },
    ],
  },
  {
    title: 'Trí tuệ nhân tạo',
    summary: 'Từ mô hình học máy tới ứng dụng dùng LLM.',
    topics: [
      { title: 'Machine Learning', icon: 'machine-learning' },
      { title: 'Deep Learning', icon: 'deep-learning' },
      { title: 'RAG', icon: 'rag' },
    ],
  },
];

/** Các chủ đề đã có bài. */
export const OPEN_TOPICS = AREAS.flatMap((area) => area.topics).filter((topic) => topic.href);

/** Các chủ đề chưa có bài, theo nhóm. */
export const UPCOMING_AREAS = AREAS.map((area) => ({ ...area, topics: area.topics.filter((topic) => !topic.href) })).filter(({ topics }) => topics.length > 0);

export function findTopic(pathname: string): Topic | undefined {
  return OPEN_TOPICS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
}
