import type { Leg, Simulation } from '../types.ts';

const direct: Leg[] = [['users', 'app1', 'request'], ['app1', 'db', 'request'], ['db', 'app1', 'response'], ['app1', 'users', 'response']];
const refused: Leg[] = [['users', 'app1', 'request'], ['app1', 'users', 'error']];
const through = (app: string, store: string): Leg[] => [
  ['users', 'lb', 'request'],
  ['lb', app, 'request'],
  [app, store, 'request'],
  [store, app, 'response'],
  [app, 'lb', 'response'],
  ['lb', 'users', 'response'],
];
const refusedByDb = (app: string): Leg[] => [
  ['users', 'lb', 'request'],
  ['lb', app, 'request'],
  [app, 'db', 'request'],
  ['db', app, 'error'],
  [app, 'lb', 'error'],
  ['lb', 'users', 'error'],
];

/*
 * Tính từ `assumption`:
 * - Tải ứng dụng = request mỗi bản / 500. Tải database = truy vấn / 800.
 * - Bước 2: 900 - 500 = 400 lượt bị từ chối. Bước 3: 900 - 800 = 100 lượt bị từ chối.
 * - Bước 4: xuống database = 900 × (10% ghi + 90% đọc × 20% trượt) = 252, tức 32%.
 * - Bước 6: 300 / 500 = 60%; database 300 × 0,28 = 84, tức 11%.
 * - "Phải trông coi" đếm các khối trong hình, trừ người dùng.
 */
const simulation: Simulation = {
  title: 'Hệ thống đặt vé lớn dần',
  assumption:
    'Số liệu giả định: mỗi bản ứng dụng chịu 500 request/giây, database chịu 800 truy vấn/giây. Cứ 10 lượt thì 9 lượt là đọc, và cache trả lời được 80% lượt đọc.',
  nodes: [
    { id: 'users', label: 'Người dùng', shape: 'users', at: [-2.4, 8.9], small: true },
    { id: 'lb', label: 'Load balancer', shape: 'balancer', at: [-2.4, 5.7], small: true },
    { id: 'app1', label: 'Ứng dụng 1', shape: 'server', at: [0, 0], small: true },
    { id: 'app2', label: 'Ứng dụng 2', shape: 'server', at: [3.6, 3.6], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0], small: true },
    { id: 'cache', label: 'Cache', shape: 'cache', at: [0, 3.6], small: true },
    { id: 'queue', label: 'Hàng đợi', shape: 'queue', at: [6.7, 3.6], small: true },
    { id: 'worker', label: 'Gửi email', shape: 'worker', at: [6.7, 0.4], small: true },
  ],
  metricLabels: ['Truy cập', 'Bị từ chối', 'Nghẽn ở đâu', 'Phải trông coi'],
  legend: { request: 'hỏi', response: 'trả lời', error: 'bị từ chối', write: 'ghi đơn', other: 'việc làm sau' },
  steps: [
    {
      name: 'Nhỏ nhất',
      title: 'Một ứng dụng và một database',
      text: [
        'Ngày thường có 50 request mỗi giây. Hai khối này dư sức phục vụ.',
        'Hệ thống dễ hiểu, dễ sửa lỗi, và dữ liệu nằm một chỗ. Chưa có lý do gì để thêm thứ khác.',
      ],
      nodes: { users: {}, app1: { load: 10 }, db: { load: 6 } },
      journeys: [direct, direct],
      gap: 1500,
      metrics: [{ value: '50/giây' }, { value: '0', tone: 'good' }, { value: 'không có', tone: 'good' }, { value: '2 khối', tone: 'good' }],
    },
    {
      name: 'Mở bán',
      title: 'Người dùng tới cùng lúc, ứng dụng không kịp',
      text: [
        'Giờ mở bán có 900 request mỗi giây, còn ứng dụng chỉ chịu được 500. Phần dư bị từ chối (chấm đỏ).',
        'Database vẫn còn sức. Chỗ nghẽn lúc này là ứng dụng, nên phải gỡ ở đó.',
      ],
      nodes: { users: {}, app1: { load: 100, bad: true }, db: { load: 63 } },
      journeys: [direct, refused, direct, refused, direct],
      gap: 420,
      metrics: [{ value: '900/giây' }, { value: '400/giây', tone: 'bad' }, { value: 'ứng dụng', tone: 'bad' }, { value: '2 khối', tone: 'good' }],
    },
    {
      name: 'Thêm bản sao',
      title: 'Hai bản ứng dụng, và chỗ nghẽn dời sang database',
      text: [
        'Load balancer chia request cho hai bản, mỗi bản nhận 450. Ứng dụng hết nghẽn.',
        'Giờ cả 900 lượt đều tới được database, mà nó chỉ chịu 800. Gỡ xong một chỗ thì chỗ yếu kế tiếp lộ ra.',
      ],
      nodes: { users: {}, lb: {}, app1: { load: 90 }, app2: { load: 90 }, db: { load: 100, bad: true } },
      journeys: [through('app1', 'db'), through('app2', 'db'), refusedByDb('app1'), through('app2', 'db')],
      gap: 620,
      metrics: [{ value: '900/giây' }, { value: '100/giây', tone: 'bad' }, { value: 'database', tone: 'bad' }, { value: '4 khối' }],
    },
    {
      name: 'Thêm cache',
      title: 'Phần lớn lượt đọc không cần tới database',
      text: [
        'Cache giữ bản sao của trang sự kiện và trả lời phần lớn lượt đọc. Database còn 252 truy vấn mỗi giây.',
        'Không ai bị từ chối nữa. Nhưng người đặt vé vẫn phải ngồi chờ ứng dụng gửi xong email xác nhận.',
      ],
      nodes: { users: {}, lb: {}, app1: { load: 90 }, app2: { load: 90 }, db: { load: 32 }, cache: {} },
      journeys: [through('app1', 'cache'), through('app2', 'cache'), through('app1', 'db'), through('app2', 'cache')],
      gap: 620,
      metrics: [{ value: '900/giây' }, { value: '0', tone: 'good' }, { value: 'gửi email', tone: 'bad' }, { value: '5 khối' }],
    },
    {
      name: 'Hàng đợi',
      title: 'Việc không cần ngay thì để làm sau',
      text: [
        'Đơn ghi xong là trả lời người mua. Việc gửi email (chấm tím) nằm chờ trong hàng đợi, worker lấy ra làm sau.',
        'Hệ thống đã có 7 khối phải theo dõi và sửa khi hỏng. Đó là cái giá của việc chịu được nhiều người.',
      ],
      nodes: { users: {}, lb: {}, app1: { load: 90 }, app2: { load: 90 }, db: { load: 32 }, cache: {}, queue: {}, worker: {} },
      journeys: [
        [
          ['users', 'lb', 'request'],
          ['lb', 'app2', 'request'],
          ['app2', 'db', 'write'],
          ['db', 'app2', 'response'],
          ['app2', 'lb', 'response'],
          ['lb', 'users', 'response'],
        ],
        [
          ['app2', 'queue', 'other'],
          ['queue', 'worker', 'other'],
        ],
        through('app1', 'cache'),
      ],
      gap: 0,
      starts: [0, 2880, 700],
      metrics: [{ value: '900/giây' }, { value: '0', tone: 'good' }, { value: 'không có', tone: 'good' }, { value: '7 khối', tone: 'bad' }],
    },
    {
      name: 'Một bản chết',
      title: 'Có thứ hỏng mà người dùng không hay biết',
      text: [
        'Một bản ứng dụng chết lúc vãn khách. Load balancer dồn request sang bản còn lại, mọi thứ vẫn chạy.',
        'Ở bước 1, chuyện này làm sập cả trang. Mỗi khối thêm vào đều để gỡ một vấn đề cụ thể, và đều có giá.',
      ],
      nodes: { users: {}, lb: {}, app1: { load: 60 }, app2: { note: 'đã chết', off: true }, db: { load: 11 }, cache: {}, queue: {}, worker: {} },
      journeys: [through('app1', 'cache'), through('app1', 'cache'), through('app1', 'db')],
      gap: 900,
      metrics: [{ value: '300/giây' }, { value: '0', tone: 'good' }, { value: 'không có', tone: 'good' }, { value: '7 khối', tone: 'bad' }],
    },
  ],
};

export default simulation;
