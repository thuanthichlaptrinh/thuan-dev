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

/** Một công nghệ cụ thể. Có `href` nghĩa là đã có bài riêng. */
export interface Tech {
  title: string;
  /** Tên file trong `public/tech/`, không gồm đuôi `.svg`. */
  icon: string;
  href?: string;
}

export interface Area {
  title: string;
  /** Một câu dưới tên nhóm ở menu. */
  summary: string;
  /** Phần trên của nhóm ở menu. Nhóm không gắn với công nghệ nào thì bỏ trống. */
  techs?: Tech[];
  /** Phần dưới của nhóm: các lộ trình học. */
  topics: Topic[];
}

/** Header, menu điện thoại và trang chủ đều đọc danh sách này. */
export const AREAS: Area[] = [
  {
    title: 'Ngôn ngữ lập trình',
    summary: 'Chọn một ngôn ngữ và học tới cùng, rồi mới sang ngôn ngữ khác.',
    techs: [
      { title: 'Java', icon: 'java' },
      { title: 'JavaScript', icon: 'javascript' },
      { title: 'TypeScript', icon: 'typescript' },
      { title: 'Python', icon: 'python' },
      { title: 'PHP', icon: 'php', href: '/backend/lo-trinh-php' },
      { title: 'C#', icon: 'csharp' },
      { title: 'C++', icon: 'cplusplus' },
      { title: 'Go', icon: 'go' },
      { title: 'Rust', icon: 'rust' },
    ],
    topics: [{ title: 'Nhập môn lập trình', icon: 'lap-trinh' }],
  },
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
    techs: [
      { title: 'HTML', icon: 'html' },
      { title: 'CSS', icon: 'css' },
      { title: 'Tailwind CSS', icon: 'tailwind-css' },
      { title: 'React', icon: 'react' },
      { title: 'Next.js', icon: 'nextjs' },
      { title: 'Node.js', icon: 'nodejs' },
      { title: 'Spring Boot', icon: 'spring-boot' },
      { title: 'Laravel', icon: 'laravel', href: '/backend/lo-trinh-php' },
    ],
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
    ],
  },
  {
    title: 'Lập trình mobile',
    summary: 'Ứng dụng chạy trên điện thoại.',
    techs: [
      { title: 'Flutter', icon: 'flutter' },
      { title: 'Kotlin', icon: 'kotlin' },
      { title: 'Swift', icon: 'swift' },
    ],
    topics: [{ title: 'Mobile App', icon: 'mobile-app' }],
  },
  {
    title: 'Cơ sở dữ liệu',
    summary: 'Lưu dữ liệu không sai, tìm lại nhanh.',
    techs: [
      { title: 'PostgreSQL', icon: 'postgresql', href: '/co-so-du-lieu/cai-dat-postgresql' },
      { title: 'Redis', icon: 'redis', href: '/co-so-du-lieu/redis' },
      { title: 'MongoDB', icon: 'mongodb', href: '/co-so-du-lieu/mongodb' },
      { title: 'Cassandra', icon: 'cassandra', href: '/co-so-du-lieu/cassandra' },
      { title: 'Neo4j', icon: 'neo4j', href: '/co-so-du-lieu/neo4j' },
    ],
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
    title: 'Công cụ và DevOps',
    summary: 'Công cụ dùng hằng ngày, đóng gói và deploy tự động.',
    techs: [
      { title: 'Linux', icon: 'linux', href: '/backend/linux-can-biet' },
      { title: 'Git', icon: 'git' },
      { title: 'VS Code', icon: 'vscode' },
      { title: 'Postman', icon: 'postman' },
      { title: 'Docker', icon: 'docker' },
      { title: 'Nginx', icon: 'nginx' },
      { title: 'GitHub Actions', icon: 'github-actions' },
      { title: 'Kubernetes', icon: 'kubernetes' },
    ],
    topics: [{ title: 'DevOps', icon: 'devops' }],
  },
  {
    title: 'Trí tuệ nhân tạo',
    summary: 'Từ mô hình học máy tới ứng dụng dùng LLM.',
    techs: [
      { title: 'Python', icon: 'python' },
      { title: 'PyTorch', icon: 'pytorch' },
      { title: 'Hugging Face', icon: 'hugging-face' },
    ],
    topics: [
      { title: 'Machine Learning', icon: 'machine-learning' },
      { title: 'Deep Learning', icon: 'deep-learning' },
      { title: 'RAG', icon: 'rag' },
    ],
  },
];

/** Các chủ đề đã có bài. */
export const OPEN_TOPICS = AREAS.flatMap((area) => area.topics).filter((topic) => topic.href);

/** Các công nghệ đã có bài. Hai công nghệ cùng mở một bài thì chỉ lấy cái đầu, ví dụ PHP và Laravel. */
export const OPEN_TECHS = AREAS.flatMap((area) => area.techs ?? []).filter(({ href }, index, all) => href && all.findIndex((other) => other.href === href) === index);

/** Các chủ đề chưa có bài, theo nhóm. */
export const UPCOMING_AREAS = AREAS.map((area) => ({ ...area, topics: area.topics.filter((topic) => !topic.href) })).filter(({ topics }) => topics.length > 0);

export function findTopic(pathname: string): Topic | undefined {
  return OPEN_TOPICS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
}
