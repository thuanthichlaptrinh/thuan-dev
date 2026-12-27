import type { Leg, Simulation } from '../types.ts';

const question: Leg = ['app', 'pg', 'request'];
const answer: Leg = ['pg', 'app', 'response'];
/** Một lượt đọc trang dữ liệu ở bảng. */
const page: Leg[] = [['pg', 'table', 'request'], ['table', 'pg', 'response']];
const wasted: Leg[] = [['pg', 'table', 'request'], ['table', 'pg', 'error']];
const lookup: Leg[] = [question, ['pg', 'index', 'request'], ['index', 'pg', 'response']];
/** Đọc cả bảng: nhiều trang, chỉ một trang có thứ cần tìm. */
const scan = (pages: number) => ({
  journeys: [[question], ...Array.from({ length: pages }, (_, i) => (i === 3 ? page : wasted)), [answer]],
  gap: 0,
  starts: [0, ...Array.from({ length: pages }, (_, i) => 760 + i * 240), 760 + pages * 240 + 1300],
});
const viaIndex = (pages: number) => ({
  journeys: [lookup, ...Array.from({ length: pages }, () => page), [answer]],
  gap: 0,
  starts: [0, ...Array.from({ length: pages }, (_, i) => 2200 + i * 260), 2200 + pages * 260 + 1300],
});

/*
 * Mỗi trang chứa 100 dòng, đọc một trang mất 0,1 ms. Khách này có 40 đơn, mỗi đơn nằm ở một trang khác nhau, cần 20 đơn mới nhất.
 * Đọc cả bảng: số đơn / 100 trang. 20.000 đơn = 200 trang = 20 ms; 2.000.000 đơn = 20.000 trang = 2 giây.
 * Index (user_id): 3 trang index + 40 trang bảng = 43 trang = 4,3 ms. Index (user_id, created_at): 3 + 20 = 23 trang = 2,3 ms.
 * Chỗ phải ghi khi thêm một đơn = 1 bảng + số index, không tính index của khóa chính.
 */
const simulation: Simulation = {
  title: 'Trang "Đơn của tôi" chậm dần theo thời gian',
  assumption:
    'Giả định: mỗi trang chứa 100 đơn và đọc mất 0,1 ms. Khách này có 40 đơn nằm rải ở 40 trang, cần hiện 20 đơn mới nhất. Tra index tốn 3 trang.',
  nodes: [
    { id: 'index', label: 'Index', shape: 'cache', at: [0, -3.7] },
    { id: 'index2', label: 'Index thứ hai', shape: 'cache', at: [-3.7, 0] },
    { id: 'pg', label: 'PostgreSQL', shape: 'server', at: [0, 0] },
    { id: 'app', label: 'Ứng dụng', shape: 'client', at: [0, 3.6] },
    { id: 'table', label: 'Bảng bookings', shape: 'database', at: [3.7, 0] },
  ],
  metricLabels: ['Số đơn trong bảng', 'Trang phải đọc', 'Thời gian đọc', 'Ghi một đơn mới'],
  legend: { request: 'hỏi', response: 'đúng thứ cần', error: 'đọc rồi bỏ', write: 'ghi' },
  steps: [
    {
      name: 'Bảng nhỏ',
      title: 'Đọc cả bảng, nhưng không ai thấy chậm',
      text: [
        'Không có gì chỉ cho database biết đơn của khách này nằm đâu. Nó đọc hết mọi trang rồi bỏ đi gần hết (chấm đỏ).',
        'Bảng mới có 20.000 đơn nên việc này chỉ mất 20 ms. Lỗi đã có sẵn, chỉ là chưa lộ ra.',
      ],
      nodes: { app: {}, pg: { note: 'Seq Scan' }, table: { note: '200 trang' } },
      ...scan(5),
      metrics: [{ value: '20.000' }, { value: '200' }, { value: '20 ms' }, { value: '1 chỗ' }],
    },
    {
      name: 'Bảng lớn',
      title: 'Một năm sau, vẫn câu truy vấn đó mất 2 giây',
      text: [
        'Bảng lớn gấp 100 lần thì số trang phải đọc cũng gấp 100 lần. Code không đổi dòng nào.',
        'Hầu hết các chấm quay về màu đỏ: database làm rất nhiều việc chỉ để tìm ra 20 dòng.',
      ],
      nodes: { app: {}, pg: { note: 'Seq Scan' }, table: { note: '20.000 trang', bad: true } },
      ...scan(16),
      metrics: [{ value: '2.000.000' }, { value: '20.000', tone: 'bad' }, { value: '2 giây', tone: 'bad' }, { value: '1 chỗ' }],
    },
    {
      name: 'Thêm index',
      title: 'Tra mục lục trước, rồi nhảy thẳng tới đúng dòng',
      text: [
        'Index `(user_id)` cho biết 40 đơn của khách nằm ở trang nào. Database không còn đọc trang thừa, hết chấm đỏ.',
        'Nhưng index này chưa biết đơn nào mới hơn. Vẫn phải lấy đủ 40 đơn về, sắp xếp, rồi bỏ đi 20.',
      ],
      nodes: { app: {}, pg: { note: 'Index Scan' }, index: { note: 'user_id' }, table: { note: '40 trang' } },
      ...viaIndex(8),
      metrics: [{ value: '2.000.000' }, { value: '43', tone: 'good' }, { value: '4,3 ms', tone: 'good' }, { value: '2 chỗ' }],
    },
    {
      name: 'Đúng thứ tự',
      title: 'Thêm created_at vào index, khỏi phải sắp xếp',
      text: [
        'Với `(user_id, created_at DESC)`, đơn của khách nằm liền nhau trong index và đã xếp theo thời gian.',
        'Database lấy 20 dòng đầu rồi dừng. Cột so sánh bằng đứng trước, cột để sắp xếp đứng sau.',
      ],
      nodes: { app: {}, pg: { note: 'Index Scan' }, index: { note: 'thêm created_at' }, table: { note: '20 trang' } },
      ...viaIndex(4),
      metrics: [{ value: '2.000.000' }, { value: '23', tone: 'good' }, { value: '2,3 ms', tone: 'good' }, { value: '2 chỗ' }],
    },
    {
      name: 'Hỏi câu khác',
      title: 'Lọc theo mỗi created_at thì index đứng ngoài',
      text: [
        'Câu hỏi mới: mọi đơn từ đầu năm tới nay, của tất cả khách. Index xếp theo khách trước nên không giúp được, giống tra danh bạ khi chỉ biết tên.',
        'Database quay lại đọc cả bảng. Index chỉ có ích với đúng câu hỏi nó được tạo ra để trả lời.',
      ],
      nodes: { app: {}, pg: { note: 'Seq Scan' }, index: { note: 'không dùng được', off: true }, table: { note: '20.000 trang', bad: true } },
      ...scan(16),
      metrics: [{ value: '2.000.000' }, { value: '20.000', tone: 'bad' }, { value: '2 giây', tone: 'bad' }, { value: '2 chỗ' }],
    },
    {
      name: 'Cái giá',
      title: 'Mỗi index thêm vào là thêm một chỗ phải ghi',
      text: [
        'Tạo thêm index thứ hai cho câu hỏi kia. Giờ mỗi đơn mới phải ghi vào bảng và cả hai index (chấm xanh dương).',
        'Đọc nhanh hơn, ghi nặng hơn. Vì vậy chỉ đánh index cho truy vấn thật sự chạy nhiều, và đo bằng `EXPLAIN` trước khi thêm.',
      ],
      nodes: { app: { note: 'đặt vé mới' }, pg: {}, index: { note: 'cập nhật' }, index2: { note: 'cập nhật' }, table: { note: 'thêm 1 dòng' } },
      journeys: [[['app', 'pg', 'write']], [['pg', 'table', 'write']], [['pg', 'index', 'write']], [['pg', 'index2', 'write']], [answer]],
      gap: 0,
      starts: [0, 760, 1500, 2240, 3100],
      metrics: [{ value: '2.000.000' }, { value: '23', tone: 'good' }, { value: '2,3 ms', tone: 'good' }, { value: '3 chỗ', tone: 'bad' }],
    },
  ],
};

export default simulation;
