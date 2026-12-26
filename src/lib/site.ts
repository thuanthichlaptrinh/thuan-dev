const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = {
  name: '<Thuan/Dev>',
  description: 'Tài liệu tiếng Việt cho dev. Đang có 23 design pattern với ví dụ Java, TypeScript, Python, PHP, sơ đồ class và tra cứu theo vấn đề bạn đang gặp.',
  url: host ? `https://${host}` : 'http://localhost:3000',
};

export const AUTHOR = {
  name: 'Ngô Minh Thuận',
  github: 'https://github.com/thuanthichlaptrinh',
  repo: 'https://github.com/thuanthichlaptrinh/thuan-dev',
};

export const STAGES = [
  { title: 'Nền tảng', note: 'OOP, SOLID và cách đọc sơ đồ.' },
  { title: 'Pattern dùng hằng ngày', note: 'Quan trọng nhất, đừng học vội.' },
  { title: 'Pattern thường gặp', note: 'Phân biệt được các cặp trông giống nhau.' },
  { title: 'Pattern ít gặp hơn', note: 'Hiểu ý tưởng, không cần thuộc lòng.' },
  { title: 'Tổng hợp', note: 'Chọn pattern, làm bài cuối khóa và ôn tập.' },
];

export const lessonHref = (slug: string) => `/design-pattern/${slug}`;
