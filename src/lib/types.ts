import type { Language } from './languages';

/** Nhóm pattern theo GoF. `guide` là các trang nền tảng, tổng hợp, ôn tập, lộ trình. */
export type Group = 'creational' | 'structural' | 'behavioral' | 'guide';

export interface LessonMeta {
  /** Phần cuối của URL, ví dụ `factory-method`. */
  slug: string;
  title: string;
  /** Tiêu đề trên Google. Bỏ trống thì tự tạo từ `title`. */
  seoTitle?: string;
  /** Một câu mô tả, lấy từ dòng in đậm đầu bài. */
  description: string;
  /** Cụm ngắn trong lộ trình, ví dụ "thay đổi thuật toán". */
  hint: string;
  group: Group;
  /** Thứ tự học: 0 là nền tảng, 1–23 là pattern, 24 trở đi là tổng hợp và ôn tập. */
  order: number;
  /** Giai đoạn trong lộ trình, 0–4. */
  stage: number;
  readingMinutes: number;
  /** Các ngôn ngữ có ví dụ trong bài. */
  languages: Language[];
}

export interface Lesson extends LessonMeta {
  /** Markdown, không gồm frontmatter và tiêu đề h1. */
  body: string;
}

export interface Heading {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** Một dòng trong bảng "Chọn pattern theo vấn đề". */
export interface Problem {
  /** Chữ thuần, giữ nguyên dấu backtick để giao diện hiển thị thành code. */
  text: string;
  slug: string;
}
