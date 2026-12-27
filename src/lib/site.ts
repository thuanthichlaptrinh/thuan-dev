import type { TopicId } from './types';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = {
  name: '<Thuan/Dev>',
  description: 'Tài liệu tiếng Việt cho dev. Design pattern, system design, backend và cơ sở dữ liệu, có ví dụ code, sơ đồ, bài tập và tra cứu theo vấn đề bạn đang gặp.',
  url: host ? `https://${host}` : 'http://localhost:3000',
};

export const AUTHOR = {
  name: 'Ngô Minh Thuận',
  github: 'https://github.com/thuanthichlaptrinh',
  repo: 'https://github.com/thuanthichlaptrinh/thuan-dev',
};

export const lessonHref = (topic: TopicId, slug: string) => `/${topic}/${slug}`;
