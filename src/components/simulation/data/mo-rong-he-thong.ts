import type { Leg, Simulation } from '../types.ts';

const solo = (ok: boolean): Leg[] => [['users', 'solo', 'request'], ['solo', 'users', ok ? 'response' : 'error']];
const through = (app: string): Leg[] => [['users', 'lb', 'request'], ['lb', app, 'request'], [app, 'lb', 'response'], ['lb', 'users', 'response']];
const withRedis = (app: string): Leg[] => [['users', 'lb', 'request'], ['lb', app, 'request'], [app, 'redis', 'other'], ['redis', app, 'other'], [app, 'lb', 'response'], ['lb', 'users', 'response']];
const toDb = (app: string, ok = true): Leg[] => [[app, 'db', 'write'], ['db', app, ok ? 'response' : 'error']];

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * sức chứa = số instance × 300; bị từ chối = 1.000 − sức chứa (không âm); hỏng một máy thì còn (số instance − 1) × 300;
 * kết nối database = số instance × cỡ pool. Máy mạnh gấp đôi tính là 600 request/giây.
 */
const simulation: Simulation = {
  title: 'Từ một máy tới năm instance',
  assumption: 'Số liệu giả định: cao điểm 1.000 request mỗi giây, một instance chịu 300, mỗi instance giữ pool 20 kết nối, PostgreSQL nhận tối đa 100.',
  nodes: [
    { id: 'users', label: 'Người mua', shape: 'users', at: [-3.8, 0], small: true },
    { id: 'solo', label: 'Một máy', shape: 'server', at: [0, 0] },
    { id: 'lb', label: 'Load balancer', shape: 'balancer', at: [0, 0], small: true },
    { id: 'app1', label: 'Instance 1', shape: 'server', at: [3.4, -2.9], small: true },
    { id: 'redis', label: 'Redis', shape: 'cache', at: [3.4, 0], small: true },
    { id: 'app2', label: 'Instance 2', shape: 'server', at: [3.4, 4], small: true },
    { id: 'more', label: 'Instance 3, 4, 5', shape: 'server', at: [3.4, 6.8], small: true },
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [7.6, 0], small: true },
  ],
  metricLabels: ['Sức chứa', 'Bị từ chối', 'Khi hỏng một máy', 'Kết nối database'],
  legend: { request: 'request', response: 'trả lời', error: 'lỗi', other: 'đọc phiên', write: 'mở kết nối' },
  steps: [
    {
      name: 'Một máy',
      title: 'Giờ mở bán, một máy không kham nổi',
      text: [
        'Máy chịu được 300 request mỗi giây nhưng có tới 1.000 ập vào. Phần lớn người mua nhận lỗi (chấm đỏ) hoặc trang quay mãi.',
        'Máy này mà hỏng thì cả trang ngừng bán.',
      ],
      nodes: { users: {}, solo: { load: 100, bad: true } },
      journeys: [solo(true), solo(false), solo(false), solo(true), solo(false), solo(false), solo(false)],
      gap: 260,
      metrics: [{ value: '300/giây', tone: 'bad' }, { value: '700/giây', tone: 'bad' }, { value: 'ngừng hẳn', tone: 'bad' }, { value: '20' }],
    },
    {
      name: 'Scale dọc',
      title: 'Đổi sang máy mạnh gấp đôi',
      text: [
        'Không phải sửa dòng code nào, và chịu được gấp đôi. Đây thường là bước đúng đầu tiên.',
        'Nhưng 600 vẫn chưa đủ 1.000, máy to nữa thì càng đắt và có giới hạn. Vẫn chỉ có một máy để hỏng.',
      ],
      nodes: { users: {}, solo: { load: 100, bad: true } },
      journeys: [solo(true), solo(false), solo(true), solo(true), solo(false), solo(true), solo(false)],
      gap: 260,
      metrics: [{ value: '600/giây' }, { value: '400/giây', tone: 'bad' }, { value: 'ngừng hẳn', tone: 'bad' }, { value: '20' }],
    },
    {
      name: 'Hai instance',
      title: 'Hai máy, nhưng phiên đăng nhập nằm ở một máy',
      text: [
        'Người mua đăng nhập ở instance 1, phiên nằm trong RAM của nó. Request kế tiếp rơi vào instance 2 và bị bắt đăng nhập lại (chấm đỏ).',
        'Hỏng một máy thì vẫn bán tiếp được, nhưng ứng dụng chạy lúc được lúc không.',
      ],
      nodes: { users: {}, lb: {}, app1: { note: 'giữ phiên' }, app2: { note: 'không có phiên', bad: true } },
      journeys: [through('app1'), [['users', 'lb', 'request'], ['lb', 'app2', 'request'], ['app2', 'lb', 'error'], ['lb', 'users', 'error']]],
      gap: 3000,
      metrics: [{ value: '600/giây' }, { value: '400/giây', tone: 'bad' }, { value: 'còn 300/giây' }, { value: '40' }],
    },
    {
      name: 'Stateless',
      title: 'Dời phiên ra Redis, máy nào cũng phục vụ được',
      text: [
        'Instance không giữ gì riêng nữa. Cả hai đọc phiên từ cùng một chỗ (chấm tím), nên request rơi vào đâu cũng như nhau.',
        'Đây là điều kiện để thêm máy. Tắt một instance cũng không ai bị đăng xuất.',
      ],
      nodes: { users: {}, lb: {}, app1: {}, redis: { note: 'giữ phiên' }, app2: {} },
      journeys: [withRedis('app1'), withRedis('app2'), withRedis('app1'), withRedis('app2')],
      gap: 1300,
      metrics: [{ value: '600/giây' }, { value: '400/giây', tone: 'bad' }, { value: 'còn 300/giây' }, { value: '40' }],
    },
    {
      name: 'Năm instance',
      title: 'Đủ tải, và hỏng một máy vẫn đủ',
      text: [
        'Bốn instance là vừa đủ 1.000, nhưng hỏng một máy thì còn 900. Vì vậy chạy năm.',
        'Tải giờ tăng thì chỉ cần thêm máy. Mở bán vé tải tăng trong vài giây, nên phải bật sẵn trước giờ.',
      ],
      nodes: { users: {}, lb: {}, app1: {}, redis: {}, app2: {}, more: { note: 'thêm ba máy' } },
      journeys: [through('app1'), through('more'), through('app2'), through('more'), through('more')],
      gap: 520,
      metrics: [{ value: '1.500/giây', tone: 'good' }, { value: '0', tone: 'good' }, { value: 'còn 1.200/giây', tone: 'good' }, { value: '100' }],
    },
    {
      name: 'Nghẽn chỗ khác',
      title: 'Nút thắt chuyển sang database',
      text: [
        'Năm instance, mỗi máy giữ 20 kết nối, vừa chạm trần 100 của PostgreSQL. Vài kết nối còn dành riêng cho quản trị, nên có instance không vào được (chấm đỏ).',
        'Thêm instance lúc này chỉ làm tệ hơn.',
      ],
      nodes: { app1: {}, redis: {}, app2: {}, more: {}, db: { note: 'hết kết nối', bad: true } },
      journeys: [toDb('app1'), toDb('app2'), toDb('more'), toDb('more'), toDb('more', false)],
      gap: 480,
      metrics: [{ value: '1.500/giây', tone: 'good' }, { value: '0', tone: 'good' }, { value: 'còn 1.200/giây', tone: 'good' }, { value: '100/100', tone: 'bad' }],
    },
    {
      name: 'Giảm pool',
      title: 'Chỉnh chỗ dùng chung trước khi thêm máy',
      text: [
        'Giảm pool mỗi instance còn 10 thì năm máy chỉ mở 50 kết nối. Vẫn thiếu thì đặt connection pooler ở giữa và giảm số truy vấn bằng cache.',
        'Tăng instance mà không nhanh hơn thì hãy nhìn vào thứ mọi instance cùng dùng.',
      ],
      nodes: { app1: {}, redis: {}, app2: {}, more: {}, db: { note: 'còn chỗ trống' } },
      journeys: [toDb('app1'), toDb('app2'), toDb('more'), toDb('more'), toDb('more')],
      gap: 480,
      metrics: [{ value: '1.500/giây', tone: 'good' }, { value: '0', tone: 'good' }, { value: 'còn 1.200/giây', tone: 'good' }, { value: '50/100', tone: 'good' }],
    },
  ],
};

export default simulation;
