import type { Group, TopicId } from './types';

interface Stage {
  title: string;
}

export interface TopicConfig {
  id: TopicId;
  title: string;
  /** Trang danh mục. `heading` và `description` dùng cho Google. */
  catalog: { heading: string; description: string; intro: string; guides: { slug: string; label: string }[] };
  /** Thẻ của chủ đề ở trang chủ: thứ tự, dành cho ai, học được gì, và bài đầu tiên nên đọc. */
  home: { order: number; audience: string; text: string; start: string };
  /** Chữ của link về trang danh mục trong sidebar. */
  allLabel: string;
  /** Các giai đoạn, theo đúng số `stage` ghi trong bài. */
  stages: Stage[];
  /** Các nhóm hiện ở trang danh mục, theo thứ tự. */
  groups: Group[];
  /** `order` của bài cuối trong chuỗi bài trước, bài sau. */
  lastInSequence: number;
  /** Bảng "vấn đề → bài" làm dữ liệu cho ô tìm ở trang chủ. */
  problems: { slug: string; heading: string };
}

export const TOPIC_CONFIGS: Record<TopicId, TopicConfig> = {
  'design-pattern': {
    id: 'design-pattern',
    title: 'Design Pattern',
    catalog: {
      heading: '23 design pattern, ví dụ Java, TypeScript, Python, PHP',
      description: 'Danh mục 23 design pattern của GoF bằng tiếng Việt, chia theo nhóm khởi tạo, cấu trúc và hành vi. Ví dụ bằng Java, TypeScript, Python, PHP.',
      intro: '23 pattern của GoF, chia theo việc chúng giải quyết.',
      guides: [
        { slug: 'nen-tang', label: 'Ôn OOP, SOLID và UML' },
        { slug: 'tong-hop', label: 'Phân biệt các cặp dễ nhầm' },
        { slug: 'on-tap', label: 'Tự kiểm tra kiến thức' },
      ],
    },
    home: {
      order: 3,
      audience: 'Dành cho người đã biết lập trình hướng đối tượng',
      text: '23 cách tổ chức code hay dùng để sửa một chỗ không làm hỏng chỗ khác. Ví dụ bằng Java, TypeScript, Python và PHP.',
      start: 'nen-tang',
    },
    allLabel: 'Tất cả pattern',
    stages: [
      { title: 'Nền tảng' },
      { title: 'Pattern dùng hằng ngày' },
      { title: 'Pattern thường gặp' },
      { title: 'Pattern ít gặp hơn' },
      { title: 'Tổng hợp' },
    ],
    groups: ['creational', 'structural', 'behavioral'],
    lastInSequence: 24,
    problems: { slug: 'tong-hop', heading: 'Chọn pattern theo vấn đề' },
  },
  'system-design': {
    id: 'system-design',
    title: 'System Design',
    catalog: {
      heading: 'System design tiếng Việt: từ nền tảng tới bài thiết kế',
      description: 'Tài liệu system design bằng tiếng Việt: cache, load balancer, replication, sharding, message queue và các bài thiết kế thực tế, có sơ đồ.',
      intro: 'Cách làm cho hệ thống vẫn đúng và đủ nhanh khi có nhiều người dùng, nhiều dữ liệu và có thứ bị hỏng.',
      guides: [
        { slug: 'chon-giai-phap', label: 'Chọn giải pháp theo vấn đề' },
        { slug: 'on-tap', label: 'Tự kiểm tra kiến thức' },
      ],
    },
    home: {
      order: 4,
      audience: 'Dành cho người đã làm vài dự án',
      text: 'Giữ cho hệ thống nhanh và đúng khi có nhiều người dùng. Có mô phỏng chạy từng bước và các bài thiết kế như chat, đặt vé.',
      start: 'system-design-la-gi',
    },
    allLabel: 'Tất cả bài',
    stages: [
      { title: 'Nền tảng' },
      { title: 'Dữ liệu' },
      { title: 'Mở rộng' },
      { title: 'Phân tán và tin cậy' },
      { title: 'Bài thiết kế' },
      { title: 'Tổng hợp' },
    ],
    groups: ['foundation', 'data', 'scaling', 'reliability', 'case'],
    lastInSequence: 32,
    problems: { slug: 'chon-giai-phap', heading: 'Chọn giải pháp theo vấn đề' },
  },
  backend: {
    id: 'backend',
    title: 'Backend',
    catalog: {
      heading: 'Học backend từ nền tảng: HTTP, SQL, API',
      description: 'Lộ trình backend bằng tiếng Việt, không phụ thuộc framework: HTTP, SQL, migration, ORM, tổ chức code và test. Ví dụ Java, TypeScript, Python, PHP.',
      intro: 'Những thứ dùng được với mọi framework: HTTP, dữ liệu, tổ chức code và test.',
      guides: [
        { slug: 'lo-trinh-php', label: 'Lộ trình PHP và Laravel' },
        { slug: 'loi-hay-gap', label: 'Tra lỗi hay gặp' },
        { slug: 'on-tap', label: 'Tự kiểm tra kiến thức' },
      ],
    },
    home: {
      order: 1,
      audience: 'Dành cho người mới, chưa cần biết lập trình',
      text: 'Phần chạy trên máy chủ của một trang web. Đi từ HTTP và API tới đăng nhập, bảo mật, rồi đưa ứng dụng lên mạng.',
      start: 'backend-lam-gi',
    },
    allLabel: 'Tất cả bài',
    stages: [
      { title: 'Nền tảng lập trình' },
      { title: 'Database' },
      { title: 'Xây dựng API' },
      { title: 'Cache và queue' },
      { title: 'Bảo mật' },
      { title: 'Kiến trúc và clean code' },
      { title: 'DevOps cơ bản' },
      { title: 'Tối ưu hiệu năng' },
      { title: 'System design nâng cao' },
      { title: 'Tổng hợp' },
    ],
    groups: ['foundation', 'data', 'application', 'operations'],
    lastInSequence: 90,
    problems: { slug: 'loi-hay-gap', heading: 'Tìm bài theo lỗi' },
  },
  'co-so-du-lieu': {
    id: 'co-so-du-lieu',
    title: 'Cơ sở dữ liệu',
    catalog: {
      heading: 'Học cơ sở dữ liệu từ số 0: SQL, thiết kế, tối ưu',
      description: 'Lộ trình cơ sở dữ liệu bằng tiếng Việt với PostgreSQL: SQL, chuẩn hóa, index, transaction, sao lưu và NoSQL. Mọi câu SQL đều có kết quả chạy thật.',
      intro: 'Từ câu SELECT đầu tiên tới index, transaction và NoSQL. Ví dụ dùng PostgreSQL và một cửa hàng mẫu.',
      guides: [
        { slug: 'loi-hay-gap', label: 'Tra lỗi hay gặp' },
        { slug: 'on-tap', label: 'Tự kiểm tra kiến thức' },
      ],
    },
    home: {
      order: 2,
      audience: 'Dành cho người mới, và người viết SQL chưa vững',
      text: 'Lưu dữ liệu không sai và tìm lại nhanh. Đi từ câu SELECT đầu tiên tới index, transaction và NoSQL.',
      start: 'co-so-du-lieu-la-gi',
    },
    allLabel: 'Tất cả bài',
    stages: [
      { title: 'Nền tảng và SQL cơ bản' },
      { title: 'Thiết kế CSDL' },
      { title: 'SQL nâng cao' },
      { title: 'Index và tối ưu' },
      { title: 'Transaction và đồng thời' },
      { title: 'Vận hành và bảo mật' },
      { title: 'NoSQL và phân tán' },
      { title: 'Tổng hợp' },
    ],
    groups: ['query', 'modeling', 'performance', 'concurrency', 'administration', 'nosql'],
    lastInSequence: 43,
    problems: { slug: 'loi-hay-gap', heading: 'Tìm bài theo lỗi' },
  },
};

export const TOPIC_IDS = Object.keys(TOPIC_CONFIGS) as TopicId[];

export const isTopicId = (value: string): value is TopicId => value in TOPIC_CONFIGS;

/** Chủ đề của một đường dẫn, ví dụ `/system-design/cache`. */
export function topicOf(pathname: string): TopicId | undefined {
  const [, first = ''] = pathname.split('/');
  return isTopicId(first) ? first : undefined;
}
