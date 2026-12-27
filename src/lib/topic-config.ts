import type { Group, TopicId } from './types';

interface Stage {
  title: string;
  note: string;
}

export interface TopicConfig {
  id: TopicId;
  title: string;
  /** Trang danh mục. `heading` và `description` dùng cho Google. */
  catalog: { heading: string; description: string; intro: string; guides: { slug: string; label: string }[] };
  /** Phần giới thiệu lộ trình ở trang chủ. */
  outline: { heading: string; text: string; start: { slug: string; label: string } };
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
    outline: {
      heading: 'Học design pattern theo thứ tự',
      text: 'Các bài đi từ pattern hay dùng tới ít gặp. Bắt đầu với phần nền tảng nếu bạn chưa quen SOLID.',
      start: { slug: 'nen-tang', label: 'Bắt đầu với Nền tảng' },
    },
    allLabel: 'Tất cả pattern',
    stages: [
      { title: 'Nền tảng', note: 'OOP, SOLID và cách đọc sơ đồ.' },
      { title: 'Pattern dùng hằng ngày', note: 'Quan trọng nhất, đừng học vội.' },
      { title: 'Pattern thường gặp', note: 'Phân biệt được các cặp trông giống nhau.' },
      { title: 'Pattern ít gặp hơn', note: 'Hiểu ý tưởng, không cần thuộc lòng.' },
      { title: 'Tổng hợp', note: 'Chọn pattern, làm bài cuối khóa và ôn tập.' },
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
    outline: {
      heading: 'Học system design từ nền tảng',
      text: 'Một hệ thống đặt vé làm ví dụ xuyên suốt, thêm từng thành phần khi có vấn đề cần tới nó.',
      start: { slug: 'system-design-la-gi', label: 'Bắt đầu với System design là gì' },
    },
    allLabel: 'Tất cả bài',
    stages: [
      { title: 'Nền tảng', note: 'Mạng, API, bảo mật và cách ước lượng tải.' },
      { title: 'Dữ liệu', note: 'Từ index tới replication và sharding.' },
      { title: 'Mở rộng', note: 'Chịu được nhiều người dùng hơn.' },
      { title: 'Phân tán và tin cậy', note: 'Vẫn đúng khi mạng chậm và máy hỏng.' },
      { title: 'Bài thiết kế', note: 'Ghép mọi thứ lại thành hệ thống thật.' },
      { title: 'Tổng hợp', note: 'Chọn giải pháp và ôn tập.' },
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
    outline: {
      heading: 'Học backend từ nền tảng',
      text: 'Bắt đầu từ backend là gì, không cần biết lập trình. Rồi tới database, API, bảo mật và đưa lên máy chủ.',
      start: { slug: 'backend-lam-gi', label: 'Bắt đầu với Backend là gì' },
    },
    allLabel: 'Tất cả bài',
    stages: [
      { title: 'Nền tảng lập trình', note: 'Khái niệm cho người mới, chưa có code.' },
      { title: 'Database', note: 'Lưu không sai, tìm lại nhanh.' },
      { title: 'Xây dựng API', note: 'Nhận dữ liệu, đăng nhập, phân quyền, test.' },
      { title: 'Cache và queue', note: 'Giảm tải database, chạy việc chậm ở nền.' },
      { title: 'Bảo mật', note: 'Chặn những cách tấn công hay gặp.' },
      { title: 'Kiến trúc và clean code', note: 'Sửa một chỗ không làm hỏng chỗ khác.' },
      { title: 'DevOps cơ bản', note: 'Đưa lên máy chủ và biết nó còn sống.' },
      { title: 'Tối ưu hiệu năng', note: 'Đo trước, sửa sau.' },
      { title: 'System design nâng cao', note: 'Thiết kế cả hệ thống.' },
      { title: 'Tổng hợp', note: 'Tra lỗi và ôn tập.' },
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
    outline: {
      heading: 'Học cơ sở dữ liệu từ số 0',
      text: 'Bảy giai đoạn với PostgreSQL. Mỗi giai đoạn có một mốc để biết mình đã đạt chưa.',
      start: { slug: 'co-so-du-lieu-la-gi', label: 'Bắt đầu với Cơ sở dữ liệu là gì' },
    },
    allLabel: 'Tất cả bài',
    stages: [
      { title: 'Nền tảng và SQL cơ bản', note: 'Truy vấn được dữ liệu.' },
      { title: 'Thiết kế CSDL', note: 'Biến nghiệp vụ thành bảng.' },
      { title: 'SQL nâng cao', note: 'Phân tích, báo cáo.' },
      { title: 'Index và tối ưu', note: 'Hiểu vì sao truy vấn chậm.' },
      { title: 'Transaction và đồng thời', note: 'Dữ liệu đúng khi nhiều người dùng.' },
      { title: 'Vận hành và bảo mật', note: 'Chạy được trong thực tế.' },
      { title: 'NoSQL và phân tán', note: 'Mở rộng, chọn đúng công cụ.' },
      { title: 'Tổng hợp', note: 'Tra lỗi và ôn tập.' },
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
