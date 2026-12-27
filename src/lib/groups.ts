import type { Group } from './types';

/** Màu của mỗi nhóm khai báo trong globals.css theo `data-group`. */
export const GROUPS: Record<Group, { label: string; summary: string }> = {
  creational: { label: 'Khởi tạo', summary: 'Tạo object' },
  structural: { label: 'Cấu trúc', summary: 'Ghép object và class' },
  behavioral: { label: 'Hành vi', summary: 'Phân chia trách nhiệm, giao tiếp' },
  foundation: { label: 'Nền tảng', summary: 'Những thứ mọi hệ thống web đều dựa vào' },
  data: { label: 'Dữ liệu', summary: 'Lưu đúng, đọc nhanh, chia nhỏ khi quá lớn' },
  scaling: { label: 'Mở rộng', summary: 'Phục vụ nhiều người hơn với chi phí hợp lý' },
  reliability: { label: 'Phân tán và tin cậy', summary: 'Vẫn đúng khi một phần hệ thống hỏng' },
  case: { label: 'Bài thiết kế', summary: 'Áp dụng vào hệ thống cụ thể' },
  application: { label: 'Xây ứng dụng', summary: 'Ghép thành một ứng dụng có tổ chức, có test' },
  operations: { label: 'Vận hành', summary: 'Đưa lên máy chủ và biết nó còn sống' },
  query: { label: 'Nền tảng và SQL', summary: 'Đặt câu hỏi và nhận về đúng dữ liệu' },
  modeling: { label: 'Thiết kế', summary: 'Biến nghiệp vụ thành bảng, mỗi thông tin lưu một chỗ' },
  performance: { label: 'Index và tối ưu', summary: 'Hiểu vì sao truy vấn chậm rồi làm nó nhanh lên' },
  concurrency: { label: 'Transaction', summary: 'Dữ liệu vẫn đúng khi nhiều người cùng dùng' },
  administration: { label: 'Vận hành và bảo mật', summary: 'Chạy được trong thực tế, hỏng thì khôi phục được' },
  nosql: { label: 'NoSQL và phân tán', summary: 'Mở rộng và chọn đúng công cụ' },
  guide: { label: 'Hướng dẫn', summary: 'Tổng hợp và ôn tập' },
};
