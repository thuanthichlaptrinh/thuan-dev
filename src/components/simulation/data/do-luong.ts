import type { Leg, Simulation } from '../types.ts';

type Source = 'users' | 'k6';
type App = 'app1' | 'app2';
const visit = (from: Source, app: App): Leg[] => [[from, app, 'request'], [app, 'db', 'request'], ['db', app, 'response'], [app, from, 'response']];
const measure: Leg[][] = [[['app1', 'prom', 'write']], [['db', 'prom', 'write']]];

/*
 * CPU ứng dụng = tải / số instance / 1.330. CPU database = tải / 410, có index thì tải / 2.050.
 * Chậm gấp = 1 / (1 − mức sử dụng) của thành phần bận nhất, đúng công thức trong bài.
 * 400/410 ≈ 98% → 41 lần; 400/1.330 ≈ 30% → 1,4 lần; 1.200/1.330 ≈ 90% → 10 lần; 1.200/2.050 ≈ 59% → 2,4 lần.
 */
const simulation: Simulation = {
  title: 'Đi tìm chỗ làm hệ thống chậm',
  assumption: 'Số liệu giả định: một instance chịu được 1.330 request mỗi giây; database chịu 410 truy vấn mỗi giây, có index thì 2.050; mỗi request một truy vấn.',
  nodes: [
    { id: 'prom', label: 'Prometheus', shape: 'storage', at: [0, -3.6], small: true },
    { id: 'app1', label: 'Instance 1', shape: 'server', at: [0, 0], small: true },
    { id: 'users', label: 'Người dùng', shape: 'users', at: [0, 3.6], small: true },
    { id: 'k6', label: 'k6 tạo tải', shape: 'client', at: [0, 3.6], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0], small: true },
    { id: 'app2', label: 'Instance 2', shape: 'server', at: [3.6, 3.6], small: true },
  ],
  metricLabels: ['Tải vào', 'CPU ứng dụng', 'CPU database', 'Chậm gấp'],
  legend: { request: 'request, truy vấn', response: 'trả lời', write: 'số liệu đo' },
  steps: [
    {
      name: 'Chỉ biết chậm',
      title: 'Người dùng kêu chậm, không ai biết chậm ở đâu',
      text: ['Request đi qua ứng dụng rồi tới database. Chỗ nào cũng có thể là thủ phạm.', 'Chưa có số đo nào thì mọi cách sửa đều là đoán.'],
      nodes: { users: {}, app1: { note: '?' }, db: { note: '?' } },
      journeys: Array.from({ length: 4 }, () => visit('users', 'app1')),
      gap: 700,
      metrics: [{ value: '400/giây' }, { value: 'chưa biết' }, { value: 'chưa biết' }, { value: 'rất chậm', tone: 'bad' }],
    },
    {
      name: 'Đoán mò',
      title: 'Thêm một instance, vẫn chậm y như cũ',
      text: [
        'Cả nhóm đoán là ứng dụng thiếu sức nên chạy thêm một instance. Tải được chia đôi, nhưng người dùng không thấy khác gì.',
        'Mất tiền thuê máy, thêm một thứ phải vận hành, và vấn đề còn nguyên.',
      ],
      nodes: { users: {}, app1: { note: '?' }, app2: { note: '?' }, db: { note: '?' } },
      journeys: [visit('users', 'app1'), visit('users', 'app2'), visit('users', 'app1'), visit('users', 'app2')],
      gap: 700,
      metrics: [{ value: '400/giây' }, { value: 'chưa biết' }, { value: 'chưa biết' }, { value: 'rất chậm', tone: 'bad' }],
    },
    {
      name: 'Bắt đầu đo',
      title: 'Số đo chỉ thẳng vào database',
      text: [
        'Ứng dụng và database gửi số liệu về Prometheus (chấm xanh dương). Hai instance gần như ngồi không, còn database đã kín.',
        'Đó là nút thắt. Gần kín thì mỗi truy vấn phải xếp hàng rất lâu, nên thêm instance không giúp được.',
      ],
      nodes: { users: {}, app1: { load: 15 }, app2: { load: 15 }, db: { load: 98, bad: true }, prom: {} },
      journeys: [visit('users', 'app1'), ...measure, visit('users', 'app2'), visit('users', 'app1'), visit('users', 'app2'), ...measure],
      gap: 560,
      metrics: [{ value: '400/giây' }, { value: '15%', tone: 'good' }, { value: '98%', tone: 'bad' }, { value: '41 lần', tone: 'bad' }],
    },
    {
      name: 'Sửa đúng chỗ',
      title: 'Thêm một index, bỏ luôn instance thừa',
      text: [
        'Truy vấn tốn nhất thiếu index. Có index, nó nhẹ đi 5 lần và database rảnh hẳn.',
        'Một instance phục vụ 400 request mỗi giây vẫn thoải mái, nên trả lại máy đã thuê thêm.',
      ],
      nodes: { users: {}, app1: { load: 30 }, db: { load: 20 }, prom: {} },
      journeys: [visit('users', 'app1'), ...measure, visit('users', 'app1'), visit('users', 'app1'), ...measure, visit('users', 'app1')],
      gap: 480,
      metrics: [{ value: '400/giây' }, { value: '30%', tone: 'good' }, { value: '20%', tone: 'good' }, { value: '1,4 lần', tone: 'good' }],
    },
    {
      name: 'Load test',
      title: 'Tăng tải gấp ba, nút thắt chuyển sang ứng dụng',
      text: [
        'Trước giờ mở bán, k6 giả lập 1.200 request mỗi giây. Database còn dư sức, lần này ứng dụng chạm giới hạn trước.',
        'Sửa xong một nút thắt thì nút khác lộ ra. Biết điều đó trước ngày mở bán tốt hơn nhiều so với biết đúng hôm đó.',
      ],
      nodes: { k6: { note: '1.200/giây' }, app1: { load: 90, bad: true }, db: { load: 59 }, prom: {} },
      journeys: [...Array.from({ length: 3 }, () => visit('k6', 'app1')), ...measure, ...Array.from({ length: 4 }, () => visit('k6', 'app1'))],
      gap: 260,
      metrics: [{ value: '1.200/giây' }, { value: '90%', tone: 'bad' }, { value: '59%' }, { value: '10 lần', tone: 'bad' }],
    },
    {
      name: 'Giờ mới thêm',
      title: 'Cùng một cách sửa, lần này thì đúng',
      text: [
        'Vẫn là thêm instance như ở bước 2, nhưng bây giờ nút thắt nằm ở ứng dụng nên có tác dụng ngay.',
        'Chạy lại bài đo, đạt mục tiêu thì dừng. Không cần tối ưu tới khi hết thứ để sửa.',
      ],
      nodes: { k6: { note: '1.200/giây' }, app1: { load: 45 }, app2: { load: 45 }, db: { load: 59 }, prom: {} },
      journeys: [visit('k6', 'app1'), visit('k6', 'app2'), ...measure, visit('k6', 'app1'), visit('k6', 'app2'), visit('k6', 'app1'), visit('k6', 'app2')],
      gap: 300,
      metrics: [{ value: '1.200/giây' }, { value: '45%', tone: 'good' }, { value: '59%' }, { value: '2,4 lần', tone: 'good' }],
    },
  ],
};

export default simulation;
