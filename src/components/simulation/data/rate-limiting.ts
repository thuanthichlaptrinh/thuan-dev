import type { Leg, Simulation } from '../types.ts';

type App = 'app1' | 'app2';
const person = (app: App): Leg[] => [['users', 'nginx', 'request'], ['nginx', app, 'request'], [app, 'nginx', 'response'], ['nginx', 'users', 'response']];
const lost: Leg[] = [['users', 'nginx', 'request'], ['nginx', 'app1', 'request'], ['app1', 'nginx', 'error'], ['nginx', 'users', 'error']];
const bot = (app: App, passed: boolean): Leg[] => {
  const answer = passed ? 'response' : 'error';
  return [['bot', 'nginx', 'other'], ['nginx', app, 'other'], [app, 'nginx', answer], ['nginx', 'bot', answer]];
};
const personCounted = (app: App): Leg[] => [
  ['users', 'nginx', 'request'],
  ['nginx', app, 'request'],
  [app, 'redis', 'write'],
  ['redis', app, 'write'],
  [app, 'nginx', 'response'],
  ['nginx', 'users', 'response'],
];
const botCounted = (app: App, passed: boolean): Leg[] => {
  const answer = passed ? 'response' : 'error';
  return [['bot', 'nginx', 'other'], ['nginx', app, 'other'], [app, 'redis', 'write'], ['redis', app, 'write'], [app, 'nginx', answer], ['nginx', 'bot', answer]];
};
const botStopped: Leg[] = [['bot', 'nginx', 'other'], ['nginx', 'bot', 'error']];

/*
 * Người thật gửi 100 × 1 = 100 request/giây, bot gửi 500, tổng 600.
 * Một instance xử lý 400/giây: phần được phục vụ khi quá tải = 400 / 600 ≈ 67%, bot lọt 500 × 67% ≈ 333.
 * CPU mỗi instance = request được xử lý / số instance / 400, coi việc từ chối là không đáng kể.
 * Đếm riêng ở 2 instance thì bot được 2 × 5 = 10. Đếm chung thì mỗi request tới ứng dụng tốn một lần gọi Redis.
 */
const simulation: Simulation = {
  title: 'Một con bot và 100 người thật',
  assumption: 'Số liệu giả định: 100 người thật, mỗi người 1 request mỗi giây; bot gửi 500 request mỗi giây; một instance xử lý được 400; mỗi người được phép 5.',
  nodes: [
    { id: 'bot', label: 'Bot', shape: 'client', at: [-3.5, 0], small: true },
    { id: 'nginx', label: 'Nginx', shape: 'balancer', at: [0, 0], small: true },
    { id: 'app1', label: 'Instance 1', shape: 'server', at: [0, -3.5], small: true },
    { id: 'redis', label: 'Redis', shape: 'cache', at: [3.5, -3.5], small: true },
    { id: 'users', label: 'Người thật', shape: 'users', at: [0, 3.5], small: true },
    { id: 'app2', label: 'Instance 2', shape: 'server', at: [3.5, 0], small: true },
  ],
  metricLabels: ['Người thật được vào', 'Bot lọt qua', 'Gọi Redis'],
  legend: { request: 'người thật', other: 'bot', response: 'được phục vụ', error: 'bị từ chối', write: 'đếm' },
  steps: [
    {
      name: 'Bot tràn vào',
      title: 'Một con bot chiếm gần hết sức của hệ thống',
      text: [
        'Bot (chấm tím) gửi nhiều gấp 5 lần tất cả người thật cộng lại. Ứng dụng nhận 600 request mỗi giây nhưng chỉ xử lý được 400.',
        'Cứ 3 người thật thì 1 người bị từ chối, dù họ không làm gì sai.',
      ],
      nodes: { users: {}, bot: { note: '500/giây' }, nginx: {}, app1: { load: 100, bad: true } },
      journeys: [bot('app1', true), person('app1'), bot('app1', true), bot('app1', false), lost, bot('app1', true), bot('app1', true)],
      gap: 330,
      metrics: [{ value: '67%', tone: 'bad' }, { value: '333/giây', tone: 'bad' }, { value: 'chưa dùng' }],
    },
    {
      name: 'Đếm từng người',
      title: 'Quá 5 request mỗi giây thì trả 429',
      text: [
        'Ứng dụng đếm riêng cho từng người. Bot dùng hết 5 lượt rồi bị từ chối ngay (chấm đỏ), chưa kịp tốn công xử lý.',
        'Người thật gửi vừa phải nên không ai bị ảnh hưởng.',
      ],
      nodes: { users: {}, bot: { note: 'nhận 429' }, nginx: {}, app1: { load: 26 } },
      journeys: [bot('app1', true), person('app1'), bot('app1', false), bot('app1', false), person('app1'), bot('app1', false), bot('app1', false)],
      gap: 400,
      metrics: [{ value: '100%', tone: 'good' }, { value: '5/giây', tone: 'good' }, { value: 'chưa dùng' }],
    },
    {
      name: 'Hai instance',
      title: 'Thêm máy, giới hạn tự nhân đôi',
      text: [
        'Mỗi instance giữ bộ đếm trong RAM của mình và chỉ thấy phần request rơi vào nó. Bot được 5 lượt ở mỗi máy, tổng cộng 10.',
        'Chạy 5 máy thì thành 25. Con số bạn đặt ra không còn đúng nữa.',
      ],
      nodes: { users: {}, bot: {}, nginx: {}, app1: { note: 'đếm riêng', bad: true }, app2: { note: 'đếm riêng', bad: true } },
      journeys: [bot('app1', true), bot('app2', true), person('app1'), bot('app1', false), bot('app2', false), person('app2')],
      gap: 460,
      metrics: [{ value: '100%', tone: 'good' }, { value: '10/giây', tone: 'bad' }, { value: 'chưa dùng' }],
    },
    {
      name: 'Đếm chung',
      title: 'Bộ đếm nằm ở Redis, máy nào cũng cộng vào đó',
      text: [
        'Request vào instance nào cũng được đếm ở cùng một chỗ (chấm xanh dương). Bot lại chỉ còn 5 lượt.',
        'Cái giá là mỗi request thêm một lần gọi Redis, kể cả request sắp bị từ chối.',
      ],
      nodes: { users: {}, bot: {}, nginx: {}, app1: {}, app2: {}, redis: { note: 'đếm chung' } },
      journeys: [botCounted('app1', true), personCounted('app2'), botCounted('app2', false), personCounted('app1'), botCounted('app1', false)],
      gap: 800,
      metrics: [{ value: '100%', tone: 'good' }, { value: '5/giây', tone: 'good' }, { value: '600/giây' }],
    },
    {
      name: 'Redis chết',
      title: 'Phải chọn trước: cho qua hay đếm tạm',
      text: [
        'Ở đây mỗi máy quay về đếm tạm trong RAM. Giới hạn lỏng ra gấp đôi, nhưng người thật vẫn vào được và bot vẫn bị chặn phần lớn.',
        'Tệ nhất là không chọn gì, để lỗi Redis làm mọi request cùng hỏng.',
      ],
      nodes: { users: {}, bot: {}, nginx: {}, app1: { note: 'đếm tạm' }, app2: { note: 'đếm tạm' }, redis: { off: true } },
      journeys: [bot('app1', true), bot('app2', true), person('app2'), bot('app1', false), bot('app2', false), person('app1')],
      gap: 460,
      metrics: [{ value: '100%', tone: 'good' }, { value: '10/giây' }, { value: 'không được', tone: 'bad' }],
    },
    {
      name: 'Chặn từ ngoài',
      title: 'Chặn càng sớm càng rẻ',
      text: [
        'Nginx đếm theo IP và trả 429 ngay ở cửa. Phần lớn request của bot quay đầu tại đây, ứng dụng và Redis không hề thấy.',
        'Bên trong vẫn đếm theo tài khoản, vì kẻ tấn công có thể có nhiều IP.',
      ],
      nodes: { users: {}, bot: { note: 'nhận 429' }, nginx: { note: 'đếm theo IP' }, app1: {}, app2: {}, redis: {} },
      journeys: [botCounted('app1', true), botStopped, personCounted('app2'), botStopped, botStopped, personCounted('app1'), botStopped, botStopped],
      gap: 520,
      metrics: [{ value: '100%', tone: 'good' }, { value: '5/giây', tone: 'good' }, { value: '105/giây', tone: 'good' }],
    },
  ],
};

export default simulation;
