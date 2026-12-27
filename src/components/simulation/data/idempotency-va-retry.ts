import type { Leg, Simulation } from '../types.ts';

type Api = 'api1' | 'api2';
const create = (api: Api, last: 'response' | 'error'): Leg[] => [['client', api, 'request'], [api, 'db', 'write'], ['db', api, 'response'], [api, 'client', last]];
const lookUp = (api: Api): Leg[] => [['client', api, 'request'], [api, 'db', 'other'], ['db', api, 'response'], [api, 'client', 'response']];
const checkThenCreate = (api: Api): Leg[] => [
  ['client', api, 'request'],
  [api, 'db', 'other'],
  ['db', api, 'response'],
  [api, 'db', 'write'],
  ['db', api, 'response'],
  [api, 'client', 'response'],
];
const resend = (last: 'response' | 'error'): Leg[] => [['crowd', 'api1', 'request'], ['api1', 'crowd', last]];

/*
 * Tiền khách trả = số đơn × 500.000 đồng.
 * Jitter với mức chờ 1.600 ms: 1.000 lượt gửi lại dàn đều trong 1,6 giây = 625 lượt/giây, tức 625 / 800 ≈ 78% sức của API.
 */
const simulation: Simulation = {
  title: 'Gửi lại một đơn đặt vé khi mất mạng',
  assumption: 'Số liệu giả định: đơn 55 giá 500.000 đồng, khách chỉ muốn đặt một lần. Hai bước cuối có 1.000 khách cùng gặp lỗi, API chịu được 800 request mỗi giây.',
  nodes: [
    { id: 'api1', label: 'API', shape: 'server', at: [0, 0], small: true },
    { id: 'client', label: 'Khách', shape: 'client', at: [0, 3.6], small: true },
    { id: 'crowd', label: '1.000 khách', shape: 'users', at: [0, 3.6], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0], small: true },
    { id: 'api2', label: 'API, máy 2', shape: 'server', at: [3.6, 3.6], small: true },
  ],
  metricLabels: ['Đơn mỗi khách', 'Mỗi khách trả', 'Lượt gửi lại'],
  legend: { request: 'đặt vé', response: 'trả lời', error: 'không tới nơi', write: 'tạo đơn', other: 'tra mã' },
  steps: [
    {
      name: 'Mất trả lời',
      title: 'Đơn đã tạo, nhưng câu trả lời bị rơi',
      text: [
        'Database đã có đơn 55. Trên đường về thì mất mạng (chấm đỏ), khách không thấy gì.',
        'Nhìn từ phía khách, chuyện này giống hệt như request chưa từng tới nơi. Họ không có cách nào phân biệt.',
      ],
      nodes: { client: { note: 'không biết gì', bad: true }, api1: {}, db: { note: 'đơn 55' } },
      journeys: [create('api1', 'error')],
      gap: 0,
      metrics: [{ value: '1' }, { value: '500.000 đ' }, { value: '0' }],
    },
    {
      name: 'Gửi lại',
      title: 'Bấm lần nữa thì có hai đơn',
      text: ['API không biết đây là lần gửi lại. Nó thấy một request hợp lệ và tạo thêm đơn 56.', 'Không gửi lại thì khách mất vé, gửi lại thì trả tiền hai lần.'],
      nodes: { client: {}, api1: {}, db: { note: 'đơn 55 và 56', bad: true } },
      journeys: [create('api1', 'error'), create('api1', 'response')],
      gap: 3400,
      metrics: [{ value: '2', tone: 'bad' }, { value: '1.000.000 đ', tone: 'bad' }, { value: '1' }],
    },
    {
      name: 'Kèm mã',
      title: 'Mỗi lần bấm nút có một mã, gửi lại dùng đúng mã đó',
      text: [
        'Khách gửi kèm `Idempotency-Key`. Lần đầu, API tạo đơn và lưu câu trả lời theo mã.',
        'Lần gửi lại chỉ tra mã (chấm tím), thấy đã có và trả lại câu trả lời cũ. Không đơn nào được tạo thêm.',
      ],
      nodes: { client: {}, api1: {}, db: { note: 'mã → đơn 55' } },
      journeys: [create('api1', 'error'), lookUp('api1')],
      gap: 3400,
      metrics: [{ value: '1', tone: 'good' }, { value: '500.000 đ', tone: 'good' }, { value: '1' }],
    },
    {
      name: 'Tới cùng lúc',
      title: 'Hai lần gửi tới sát nhau, mã vẫn không cứu được',
      text: [
        'Hai request cùng mã vào hai máy. Cả hai tra mã, cả hai không thấy, rồi cả hai tạo đơn.',
        'Lỗi này giống hệt lỗi bán trùng ghế: kiểm tra trước, ghi sau, và có người chen vào giữa.',
      ],
      nodes: { client: {}, api1: { note: 'chưa thấy mã' }, api2: { note: 'chưa thấy mã' }, db: { note: 'đơn 55 và 56', bad: true } },
      journeys: [checkThenCreate('api1'), checkThenCreate('api2')],
      gap: 150,
      metrics: [{ value: '2', tone: 'bad' }, { value: '1.000.000 đ', tone: 'bad' }, { value: '1' }],
    },
    {
      name: 'Ghi mã trước',
      title: 'Để ràng buộc duy nhất quyết định ai được làm',
      text: [
        'Cả hai máy ghi mã trước khi làm bất cứ việc gì. Mã là khóa chính nên chỉ một bên ghi được và tạo đơn.',
        'Bên còn lại phải chờ, rồi đọc câu trả lời đã lưu. Khách nhận hai câu trả lời giống nhau cho một đơn.',
      ],
      nodes: { client: {}, api1: { note: 'ghi được mã' }, api2: { note: 'phải chờ' }, db: { note: 'đơn 55' } },
      journeys: [
        create('api1', 'response'),
        [['client', 'api2', 'request'], ['api2', 'db', 'other']],
        [['db', 'api2', 'response'], ['api2', 'client', 'response']],
      ],
      gap: 0,
      starts: [0, 150, 2500],
      metrics: [{ value: '1', tone: 'good' }, { value: '500.000 đ', tone: 'good' }, { value: '1' }],
    },
    {
      name: 'Dồn một lúc',
      title: 'Nghìn khách cùng lỗi thì cùng gửi lại',
      text: [
        'Gửi lại đã an toàn, nhưng API đang quá tải. Nếu ai cũng thử lại ngay, tất cả ập tới cùng một lúc và lại cùng lỗi.',
        'API không có lúc nào để hồi phục.',
      ],
      nodes: { crowd: {}, api1: { load: 100, bad: true }, db: {} },
      journeys: [...Array.from({ length: 6 }, () => resend('error')), ...Array.from({ length: 6 }, () => resend('error'))],
      gap: 0,
      starts: [0, 90, 180, 270, 360, 450, 2300, 2390, 2480, 2570, 2660, 2750],
      metrics: [{ value: '1', tone: 'good' }, { value: '500.000 đ', tone: 'good' }, { value: '1.000 cùng lúc', tone: 'bad' }],
    },
    {
      name: 'Chờ rồi thử',
      title: 'Chờ lâu dần, mỗi người một khoảng ngẫu nhiên',
      text: [
        'Backoff tăng khoảng chờ sau mỗi lần lỗi. Jitter chọn ngẫu nhiên trong khoảng đó, nên các lượt gửi lại dàn đều ra.',
        'API nhận 625 lượt mỗi giây, trong sức chịu, và trả lời được hết. Mã chống trùng và chờ ngẫu nhiên luôn đi cùng nhau.',
      ],
      nodes: { crowd: {}, api1: { load: 78 }, db: {} },
      journeys: [
        ...Array.from({ length: 7 }, (): Leg[] => [['crowd', 'api1', 'request'], ['api1', 'db', 'other'], ['db', 'api1', 'response'], ['api1', 'crowd', 'response']]),
      ],
      gap: 0,
      starts: [0, 520, 1350, 1900, 2850, 3300, 4200],
      metrics: [{ value: '1', tone: 'good' }, { value: '500.000 đ', tone: 'good' }, { value: '625/giây', tone: 'good' }],
    },
  ],
};

export default simulation;
