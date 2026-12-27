import type { Language } from './languages';

/** Tên thư mục trong `content/`, cũng là phần đầu của đường dẫn. */
export type TopicId = 'design-pattern' | 'system-design' | 'backend' | 'co-so-du-lieu';

/** Nhóm bài, quyết định màu. `guide` là các trang hướng dẫn, tổng hợp, ôn tập, lộ trình. */
export type Group =
  | 'creational'
  | 'structural'
  | 'behavioral'
  | 'foundation'
  | 'data'
  | 'scaling'
  | 'reliability'
  | 'case'
  | 'application'
  | 'operations'
  | 'query'
  | 'modeling'
  | 'performance'
  | 'concurrency'
  | 'administration'
  | 'nosql'
  | 'guide';

export interface LessonMeta {
  topic: TopicId;
  /** Phần cuối của URL, ví dụ `factory-method`. */
  slug: string;
  /** Đường dẫn đầy đủ, ví dụ `/design-pattern/factory-method`. */
  href: string;
  title: string;
  /** Tiêu đề trên Google. Bỏ trống thì tự tạo từ `title`. */
  seoTitle?: string;
  /** Một câu mô tả, lấy từ dòng in đậm đầu bài. */
  description: string;
  /** Cụm ngắn trong lộ trình, ví dụ "thay đổi thuật toán". */
  hint: string;
  group: Group;
  /** Thứ tự học trong chủ đề. */
  order: number;
  /** Giai đoạn trong lộ trình, theo `stages` của chủ đề. */
  stage: number;
  readingMinutes: number;
  /** Các ngôn ngữ có ví dụ trong bài. */
  languages: Language[];
}

export type NavLesson = Pick<LessonMeta, 'slug' | 'title' | 'group' | 'stage' | 'href'>;

/** Thông tin bài mà trang chủ cần. */
export type LessonCard = Pick<LessonMeta, 'topic' | 'slug' | 'href' | 'title' | 'description' | 'hint' | 'group' | 'order'>;

export interface Lesson extends LessonMeta {
  /** Markdown, không gồm frontmatter và tiêu đề h1. */
  body: string;
}

export interface Heading {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** Một dòng trong bảng "vấn đề → bài" của một chủ đề. */
export interface Problem {
  /** Chữ thuần, giữ nguyên dấu backtick để giao diện hiển thị thành code. */
  text: string;
  href: string;
}
