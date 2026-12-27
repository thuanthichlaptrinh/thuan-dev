import type { Leg, Simulation } from '../types.ts';

const countInPlace: Leg[] = [
  ['users', 'app', 'request'],
  ['app', 'db', 'request'],
  ['db', 'app', 'response'],
  ['app', 'db', 'write'],
  ['app', 'users', 'response'],
];
const miss: Leg[] = [
  ['users', 'app', 'request'],
  ['app', 'cache', 'request'],
  ['cache', 'app', 'error'],
  ['app', 'db', 'request'],
  ['db', 'app', 'response'],
  ['app', 'cache', 'write'],
];
const hit: Leg[] = [['users', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'response'], ['app', 'users', 'response']];
const click: Leg[] = [['app', 'queue', 'other']];
const flush: Leg[] = [['queue', 'worker', 'other'], ['worker', 'db', 'write']];

/*
 * Cao điểm 2.000 lượt chuyển hướng mỗi giây (theo phần ước lượng tải của bài).
 * Đọc database = 2.000 × phần trượt cache (5%) = 100/giây.
 * Ghi khi gộp: 10 giây có 20.000 lượt bấm, dồn vào 500 link, tức 500 lần ghi / 10 giây = 50/giây.
 * Database chết: chỉ còn 95% lượt bấm nằm sẵn trong cache là chạy được.
 */
const simulation: Simulation = {
  title: 'Một cú bấm vào link ngắn',
  assumption: 'Giả định: cao điểm 2.000 lượt bấm mỗi giây, cache trả lời được 95%, và 10 giây bấm rơi vào khoảng 500 link khác nhau.',
  nodes: [
    { id: 'queue', label: 'Hàng đợi', shape: 'queue', at: [0, -3.4], small: true },
    { id: 'worker', label: 'Gộp số liệu', shape: 'worker', at: [3.5, -3.4], small: true },
    { id: 'cache', label: 'Redis', shape: 'cache', at: [-3.4, 0], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0] },
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [3.5, 0] },
    { id: 'users', label: 'Người bấm link', shape: 'users', at: [0, 3.5], small: true },
  ],
  metricLabels: ['Đọc database', 'Ghi database', 'Số lượt bấm', 'Chuyển hướng'],
  legend: { request: 'tìm link', response: 'trả về link gốc', error: 'không có', write: 'ghi', other: 'lượt bấm' },
  steps: [
    {
      name: 'Đếm tại chỗ',
      title: 'Mỗi cú bấm là một lần đọc và một lần ghi',
      text: [
        'Ứng dụng tìm link gốc trong database, rồi cộng 1 vào cột đếm (chấm xanh dương), xong mới chuyển hướng.',
        'Một lượt đọc biến thành thêm một lượt ghi. Link nổi tiếng thì mọi request còn tranh nhau đúng một dòng.',
      ],
      nodes: { users: {}, app: {}, db: { note: 'tranh nhau 1 dòng', bad: true } },
      journeys: [countInPlace, countInPlace, countInPlace, countInPlace, countInPlace],
      gap: 420,
      metrics: [{ value: '2.000/giây', tone: 'bad' }, { value: '2.000/giây', tone: 'bad' }, { value: 'tức thì', tone: 'good' }, { value: 'phải chờ ghi', tone: 'bad' }],
    },
    {
      name: 'Lượt đầu',
      title: 'Thêm cache: lượt bấm đầu tiên vẫn xuống database',
      text: [
        'Redis chưa có link này (chấm đỏ), nên ứng dụng đọc database rồi cất lại một bản.',
        'Link hầu như không đổi sau khi tạo, nên bản sao giữ được lâu mà ít lo bị cũ.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'chưa có link' }, db: {} },
      journeys: [[...miss, ['app', 'db', 'write'], ['app', 'users', 'response']]],
      gap: 0,
      metrics: [{ value: '1 lần', tone: 'good' }, { value: '1 lần' }, { value: 'tức thì', tone: 'good' }, { value: 'phải chờ ghi', tone: 'bad' }],
    },
    {
      name: 'Cache 95%',
      title: 'Hết đọc, nhưng việc đếm vẫn kéo database xuống',
      text: [
        'Gần như mọi lượt tìm link dừng ở Redis. Lượt đọc xuống database giảm 20 lần.',
        'Lượt ghi thì không giảm chút nào: cú bấm nào cũng vẫn phải cộng 1. Cache không giúp gì cho phần ghi.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'link đang nóng' }, db: { note: 'vẫn đầy lượt ghi', bad: true } },
      journeys: Array.from({ length: 6 }, (): Leg[] => [...hit.slice(0, 3), ['app', 'db', 'write'], ['app', 'users', 'response']]),
      gap: 480,
      metrics: [{ value: '100/giây', tone: 'good' }, { value: '2.000/giây', tone: 'bad' }, { value: 'tức thì', tone: 'good' }, { value: 'phải chờ ghi', tone: 'bad' }],
    },
    {
      name: 'Hàng đợi',
      title: 'Trả lời trước, đếm sau',
      text: [
        'Ứng dụng thả lượt bấm vào hàng đợi (chấm tím) rồi chuyển hướng ngay. Worker gom 10 giây một lần và ghi mỗi link đúng một lần.',
        '20.000 lượt bấm còn 500 lần ghi. Đổi lại, số liệu trễ khoảng 10 giây, và đề bài cho phép điều đó.',
      ],
      nodes: { users: {}, app: {}, cache: {}, queue: {}, worker: { note: 'gom 10 giây' }, db: {} },
      journeys: [hit, hit, hit, hit, click, click, click, click, flush],
      gap: 0,
      starts: [0, 700, 1400, 2100, 2200, 2900, 3600, 4300, 5400],
      metrics: [{ value: '100/giây', tone: 'good' }, { value: '50/giây', tone: 'good' }, { value: 'trễ 10 giây' }, { value: 'trả lời ngay', tone: 'good' }],
    },
    {
      name: 'Worker chết',
      title: 'Phần đếm hỏng, người bấm link không hề biết',
      text: [
        'Lượt bấm dồn lại trong hàng đợi, số liệu đứng yên. Đường chuyển hướng không đi qua worker nên vẫn chạy như cũ.',
        'Worker sống lại thì đếm nốt phần còn tồn.',
      ],
      nodes: { users: {}, app: {}, cache: {}, queue: { note: 'đang dồn lại', bad: true }, worker: { off: true }, db: {} },
      journeys: [hit, hit, hit, hit, click, click, click, click],
      gap: 0,
      starts: [0, 700, 1400, 2100, 2200, 2900, 3600, 4300],
      metrics: [{ value: '100/giây', tone: 'good' }, { value: '0/giây' }, { value: 'đứng yên', tone: 'bad' }, { value: 'trả lời ngay', tone: 'good' }],
    },
    {
      name: 'Database chết',
      title: 'Link nóng vẫn chạy, link ít người bấm thì lỗi',
      text: [
        '95% lượt bấm đã có sẵn trong Redis. Phần còn lại phải hỏi database và thất bại (chấm đỏ).',
        'Cache mua thêm thời gian, không thay được database. Muốn link nào cũng sống thì cần bản sao để chuyển sang.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'còn link nóng' }, queue: { note: 'giữ lượt bấm' }, worker: { note: 'chờ database' }, db: { off: true } },
      journeys: [hit, hit, hit, [['users', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'error'], ['app', 'users', 'error']], click, click, click],
      gap: 0,
      starts: [0, 700, 1400, 2100, 2200, 2900, 3600],
      metrics: [{ value: '0/giây' }, { value: '0/giây' }, { value: 'đứng yên', tone: 'bad' }, { value: '95% lượt', tone: 'bad' }],
    },
  ],
};

export default simulation;
