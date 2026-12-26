export interface Topic {
  title: string;
  /** Đường dẫn trang chính. Có `href` nghĩa là chủ đề đã mở, chưa có thì nằm ở phần "Sắp mở". */
  href?: string;
  /** Một dòng mô tả, chỉ hiện khi chủ đề đã mở. */
  summary?: string;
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
      { title: 'Design Pattern', summary: '23 pattern, ví dụ Java, TypeScript, Python, PHP', href: '/design-pattern' },
      { title: 'System Design', summary: 'Cache, queue, sharding và bài thiết kế thực tế', href: '/system-design' },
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
