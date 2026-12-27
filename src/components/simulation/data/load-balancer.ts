import type { Leg, PacketKind, Simulation } from '../types.ts';

const direct: Leg[] = [['users', 'app2', 'request'], ['app2', 'users', 'response']];
const via = (app: string, kind: PacketKind = 'request'): Leg[] => [['users', 'lb', kind], ['lb', app, kind], [app, 'lb', 'response'], ['lb', 'users', 'response']];
const fail: Leg[] = [['users', 'lb', 'request'], ['lb', 'app2', 'request'], ['app2', 'lb', 'error'], ['lb', 'users', 'error']];
const probe = (app: string, ok = true): Leg[] => [['lb', app, 'write'], [app, 'lb', ok ? 'write' : 'error']];

/*
 * Mọi con số tính từ giả định ghi ở `assumption`. Một instance có 300 phần công mỗi giây, request nhẹ tốn 1 phần, nặng tốn 4 phần.
 * Chỉ có request nhẹ: 300 phần. Dồn vào một máy: 100%. Chia ba: 100/300 = 33%.
 * Cứ ba request có một request nặng: 200 × 1 + 100 × 4 = 600 phần. Nặng dồn một máy: 400/300 = 133%. Chia đều: 200/300 = 67%. Còn hai máy: 300/300 = 100%.
 * Một máy chết mà chưa ai biết: một phần ba của 300 request bị lỗi.
 */
const simulation: Simulation = {
  title: 'Một địa chỉ đứng trước ba instance',
  assumption: 'Số liệu giả định: 300 request mỗi giây, một instance xử lý được 300 request nhẹ mỗi giây, một request nặng tốn công bằng 4 request nhẹ.',
  nodes: [
    { id: 'users', label: 'Người mua', shape: 'users', at: [-3.6, 0], small: true },
    { id: 'lb', label: 'Load balancer', shape: 'balancer', at: [0, 0], small: true },
    { id: 'app1', label: 'Instance 1', shape: 'server', at: [3.4, -2.8], small: true },
    { id: 'app2', label: 'Instance 2', shape: 'server', at: [3.4, 0], small: true },
    { id: 'app3', label: 'Instance 3', shape: 'server', at: [3.4, 2.8], small: true },
  ],
  metricLabels: ['Máy bận nhất', 'Request bị lỗi', 'Máy đang phục vụ'],
  legend: { request: 'request nhẹ', other: 'request nặng', response: 'trả lời', error: 'lỗi', write: 'health check' },
  steps: [
    {
      name: 'Một địa chỉ',
      title: 'Có ba máy nhưng người mua chỉ biết một',
      text: [
        'Trình duyệt chỉ có địa chỉ của instance 2, nên mọi request vào đó. Hai máy kia bật mà không ai dùng.',
        'Máy 2 chạy hết sức. Nó chết thì trang ngừng bán, dù còn hai máy khỏe.',
      ],
      nodes: { users: {}, app1: { load: 0 }, app2: { load: 100, bad: true }, app3: { load: 0 } },
      journeys: Array.from({ length: 8 }, () => direct),
      gap: 280,
      metrics: [{ value: '100%', tone: 'bad' }, { value: '0' }, { value: '1/3', tone: 'bad' }],
    },
    {
      name: 'Round robin',
      title: 'Load balancer nhận hết rồi chia lần lượt',
      text: [
        'Người mua chỉ biết một địa chỉ là load balancer. Nó gửi request vào máy 1, 2, 3 rồi quay lại 1.',
        'Mỗi máy nhận một phần ba. Thêm hay bớt máy phía sau, địa chỉ bên ngoài không đổi.',
      ],
      nodes: { users: {}, lb: { note: 'lần lượt 1, 2, 3' }, app1: { load: 33 }, app2: { load: 33 }, app3: { load: 33 } },
      journeys: [via('app1'), via('app2'), via('app3'), via('app1'), via('app2'), via('app3')],
      gap: 520,
      metrics: [{ value: '33%', tone: 'good' }, { value: '0', tone: 'good' }, { value: '3/3', tone: 'good' }],
    },
    {
      name: 'Request nặng',
      title: 'Chia đều số lượng không phải chia đều công việc',
      text: [
        'Giờ cứ ba request lại có một lượt tìm kiếm nặng (chấm tím). Chia lần lượt thì máy 3 xui, nhận hết phần nặng và vượt quá sức.',
        'Hai máy kia vẫn rảnh, vì round robin chỉ đếm số request.',
      ],
      nodes: { users: {}, lb: { note: 'lần lượt 1, 2, 3' }, app1: { load: 33 }, app2: { load: 33 }, app3: { load: 100, bad: true } },
      journeys: [via('app1'), via('app2'), via('app3', 'other'), via('app1'), via('app2'), via('app3', 'other')],
      gap: 520,
      metrics: [{ value: '133%', tone: 'bad' }, { value: '0' }, { value: '3/3', tone: 'good' }],
    },
    {
      name: 'Least conn',
      title: 'Gửi cho máy đang xử lý ít request nhất',
      text: [
        'Máy đang bận với request nặng còn nhiều việc dở, nên load balancer tránh nó ra. Phần nặng tự trải đều cho cả ba.',
        'Với Nginx, chỉ cần thêm `least_conn` vào khối `upstream`.',
      ],
      nodes: { users: {}, lb: { note: 'máy ít việc nhất' }, app1: { load: 67 }, app2: { load: 67 }, app3: { load: 67 } },
      journeys: [via('app1', 'other'), via('app2'), via('app3', 'other'), via('app2'), via('app2', 'other'), via('app3'), via('app1')],
      gap: 520,
      metrics: [{ value: '67%', tone: 'good' }, { value: '0', tone: 'good' }, { value: '3/3', tone: 'good' }],
    },
    {
      name: 'Máy 2 chết',
      title: 'Chưa ai biết máy 2 đã chết',
      text: [
        'Load balancer vẫn chia cho nó như cũ. Một phần ba số request đi vào chỗ chết và quay về thành lỗi (chấm đỏ).',
        'Vấn đề không phải là máy hỏng, mà là không ai phát hiện ra.',
      ],
      nodes: { users: {}, lb: { note: 'chưa biết gì', bad: true }, app1: { load: 67 }, app2: { off: true }, app3: { load: 67 } },
      journeys: [via('app1'), fail, via('app3'), via('app1'), fail, via('app3')],
      gap: 560,
      metrics: [{ value: '67%' }, { value: '100/giây', tone: 'bad' }, { value: '2/3', tone: 'bad' }],
    },
    {
      name: 'Health check',
      title: 'Hỏi thăm định kỳ, máy nào im thì bỏ qua',
      text: [
        'Cứ vài giây, load balancer gọi `/health` của từng máy (chấm xanh dương). Máy 2 không trả lời nên không nhận request nữa. Hết lỗi.',
        'Nhưng hai máy còn lại giờ chạy hết sức. Muốn hỏng một máy vẫn ổn thì phải chạy dư.',
      ],
      nodes: { users: {}, lb: { note: 'bỏ qua máy 2' }, app1: { load: 100, bad: true }, app2: { off: true }, app3: { load: 100, bad: true } },
      journeys: [probe('app1'), probe('app2', false), probe('app3'), via('app1'), via('app3'), via('app1'), via('app3')],
      gap: 0,
      starts: [0, 0, 0, 900, 1400, 1900, 2400],
      metrics: [{ value: '100%', tone: 'bad' }, { value: '0', tone: 'good' }, { value: '2/3' }],
    },
    {
      name: 'Máy 2 về',
      title: 'Máy khỏe lại thì tự được đưa vào',
      text: [
        'Máy 2 trả lời `/health` đúng trở lại và nhận phần của mình. Nhờ vậy bạn cập nhật được từng máy một: ngừng nhận, làm nốt việc dở, thay bản mới, vào lại.',
        'Người mua không nhận ra gì. Chỉ còn load balancer là phải có máy dự phòng.',
      ],
      nodes: { users: {}, lb: {}, app1: { load: 67 }, app2: { note: 'vừa vào lại' }, app3: { load: 67 } },
      journeys: [probe('app2'), via('app2'), via('app1'), via('app3'), via('app2'), via('app1'), via('app3')],
      gap: 0,
      starts: [0, 1100, 1600, 2100, 2600, 3100, 3600],
      metrics: [{ value: '67%', tone: 'good' }, { value: '0', tone: 'good' }, { value: '3/3', tone: 'good' }],
    },
  ],
};

export default simulation;
