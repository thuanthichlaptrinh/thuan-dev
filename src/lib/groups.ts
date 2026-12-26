import type { Group } from './types';

export const GROUPS: Record<Group, { label: string; summary: string }> = {
  creational: { label: 'Khởi tạo', summary: 'Tạo object' },
  structural: { label: 'Cấu trúc', summary: 'Ghép object và class' },
  behavioral: { label: 'Hành vi', summary: 'Phân chia trách nhiệm, giao tiếp' },
  guide: { label: 'Hướng dẫn', summary: 'Nền tảng, tổng hợp và ôn tập' },
};

export const PATTERN_GROUPS = ['creational', 'structural', 'behavioral'] as const;
