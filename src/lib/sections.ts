export interface Section {
  title: string;
  /** Có `href` nghĩa là đã mở. Chưa có thì header ghi "Sắp mở" và không bấm được. */
  href?: string;
}

/** Các phần khác của web, đứng cạnh nút Chủ đề ở header và nằm cuối menu điện thoại. */
export const SECTIONS: Section[] = [{ title: 'Khóa học' }, { title: 'Blog' }, { title: 'Dự án' }];
