import type { Leg, Simulation } from '../types.ts';

/** Một lượt mua kiểu đọc rồi ghi: hai truy vấn. */
const readThenWrite = (who: string, app: string, end: Leg[2] = 'response'): Leg[] => [
  [who, app, 'request'],
  [app, 'db', 'request'],
  ['db', app, 'response'],
  [app, 'db', 'write'],
  ['db', app, 'response'],
  [app, who, end],
];
/** Một lượt mua gộp trong một câu UPDATE. */
const oneQuery = (who: string, app: string, end: Leg[2]): Leg[] => [[who, app, 'request'], [app, 'db', 'write'], ['db', app, end], [app, who, end]];
const arrive: Leg[] = [['crowd', 'app1', 'request']];
const served: Leg[] = [['app1', 'db', 'write'], ['db', 'app1', 'response'], ['app1', 'crowd', 'response']];

/*
 * Database chạy tối đa 10 truy vấn cùng lúc, mỗi truy vấn 0,1 giây: 10 / 0,1 = 100 truy vấn mỗi giây.
 * Lượt mua tối đa = 100 / số truy vấn mỗi lượt. Khi khóa trong code, mỗi bản chỉ chạy một lượt một lúc:
 * 1 / (2 × 0,1) = 5 lượt mỗi giây cho mỗi bản.
 * Bước cuối: 200 truy vấn cùng chạy mà vẫn chỉ xong 100 mỗi giây, nên mỗi truy vấn kéo dài 200 / 100 = 2 giây.
 */
const simulation: Simulation = {
  title: 'Hai người mua chiếc vé cuối cùng',
  assumption:
    'Giả định: mỗi truy vấn mất 100 ms, database chỉ chạy tốt 10 truy vấn cùng lúc. Lượt mua tối đa tính khi mọi người mua các sự kiện khác nhau.',
  nodes: [
    { id: 'a', label: 'Khách A', shape: 'client', at: [-3.3, 0], small: true },
    { id: 'b', label: 'Khách B', shape: 'client', at: [-3.3, 3.4], small: true },
    { id: 'crowd', label: '200 request', shape: 'users', at: [-3.4, 0], small: true },
    { id: 'app1', label: 'Ứng dụng 1', shape: 'server', at: [0, 0], small: true },
    { id: 'app2', label: 'Ứng dụng 2', shape: 'server', at: [0, 3.4], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [3.5, 0], small: true },
  ],
  metricLabels: ['Vé cuối bán cho', 'Truy vấn mỗi lượt', 'Lượt mua tối đa'],
  legend: { request: 'hỏi', response: 'trả lời', write: 'ghi', error: 'hết vé' },
  steps: [
    {
      name: 'Đọc rồi ghi',
      title: 'Hai request chạy xen kẽ và cùng thấy còn một vé',
      text: [
        'Request của A đang chờ database thì request của B được chạy. Cả hai cùng đọc "còn 1" rồi cùng ghi (chấm xanh dương).',
        'Từng request đều đúng nếu chạy một mình. Chỉ thứ tự xen kẽ làm chiếc vé cuối được bán hai lần.',
      ],
      nodes: { a: { note: 'mua được' }, b: { note: 'mua được' }, app1: {}, db: { note: 'bán 2 vé', bad: true } },
      journeys: [readThenWrite('a', 'app1'), readThenWrite('b', 'app1')],
      gap: 500,
      metrics: [{ value: '2 người', tone: 'bad' }, { value: '2' }, { value: '50/giây' }],
    },
    {
      name: 'Khóa nội bộ',
      title: 'Mỗi lúc chỉ một request được mua',
      text: [
        'B tới nơi nhưng phải đợi A làm xong cả đọc lẫn ghi. Tới lượt B thì đã hết vé (chấm đỏ).',
        'Đúng rồi, nhưng mọi người mua đều phải xếp hàng sau một khóa. Mỗi lượt giữ khóa 200 ms, nên chỉ còn 5 lượt mỗi giây.',
      ],
      nodes: { a: { note: 'mua được' }, b: { note: 'phải đợi' }, app1: { note: 'A giữ khóa' }, db: {} },
      journeys: [
        readThenWrite('a', 'app1'),
        [['b', 'app1', 'request']],
        [['app1', 'db', 'request'], ['db', 'app1', 'response'], ['app1', 'b', 'error']],
      ],
      gap: 0,
      starts: [0, 400, 3700],
      metrics: [{ value: '1 người', tone: 'good' }, { value: '2' }, { value: '5/giây', tone: 'bad' }],
    },
    {
      name: 'Thêm một bản',
      title: 'Chạy hai bản ứng dụng, vé lại bán trùng',
      text: [
        'Để chịu tải hơn, ta chạy thêm Ứng dụng 2. Nhưng khóa nằm trong bộ nhớ của từng bản, bản này không biết bản kia đang giữ khóa.',
        'A và B vào hai bản khác nhau và lại cùng đọc "còn 1". Khóa trong code chỉ có tác dụng trong một process.',
      ],
      nodes: { a: { note: 'mua được' }, b: { note: 'mua được' }, app1: { note: 'khóa riêng' }, app2: { note: 'khóa riêng' }, db: { note: 'bán 2 vé', bad: true } },
      journeys: [readThenWrite('a', 'app1'), readThenWrite('b', 'app2')],
      gap: 400,
      metrics: [{ value: '2 người', tone: 'bad' }, { value: '2' }, { value: '10/giây', tone: 'bad' }],
    },
    {
      name: 'Gộp vào SQL',
      title: 'Kiểm tra và trừ vé trong một câu ở database',
      text: [
        'Mỗi bản gửi thẳng một câu `UPDATE ... WHERE tickets_left > 0`. Database là nơi dùng chung nên nó xếp thứ tự giúp cả hai bản.',
        'A đổi được 1 dòng, B đổi 0 dòng và biết đã hết vé. Mỗi lượt chỉ còn một truy vấn.',
      ],
      nodes: { a: { note: 'mua được' }, b: { note: 'hết vé' }, app1: {}, app2: {}, db: { note: 'bán 1 vé' } },
      journeys: [oneQuery('a', 'app1', 'response'), oneQuery('b', 'app2', 'error')],
      gap: 400,
      metrics: [{ value: '1 người', tone: 'good' }, { value: '1', tone: 'good' }, { value: '100/giây', tone: 'good' }],
    },
    {
      name: 'Xếp hàng',
      title: '200 request cùng tới, chỉ có 10 kết nối',
      text: [
        'Request dồn vào ứng dụng rất nhanh, nhưng mỗi lúc chỉ vài cái được xuống database. Số còn lại đợi tới lượt có kết nối rảnh.',
        'Ứng dụng gần như chỉ ngồi chờ. Thêm thread không giúp gì: 10 kết nối, mỗi truy vấn 100 ms, tối đa 100 truy vấn mỗi giây.',
      ],
      nodes: { crowd: {}, app1: { note: 'pool 10 kết nối' }, db: { note: '10 việc cùng lúc' } },
      journeys: [...Array.from({ length: 8 }, () => arrive), ...Array.from({ length: 8 }, () => served)],
      gap: 0,
      starts: [0, 90, 180, 270, 360, 450, 540, 630, 800, 960, 2300, 2460, 3800, 3960, 5300, 5460],
      metrics: [{ value: '1 người', tone: 'good' }, { value: '1' }, { value: '100/giây' }],
    },
    {
      name: 'Pool quá to',
      title: 'Mở 200 kết nối, database không nhanh hơn',
      text: [
        'Cả 200 truy vấn cùng tràn xuống. Database vẫn chỉ xong 100 truy vấn mỗi giây, nên mỗi truy vấn kéo dài thành 200 / 100 = 2 giây.',
        'Hàng đợi chỉ chuyển chỗ, từ ứng dụng sang database. Muốn nhanh hơn thật thì rút ngắn truy vấn, hoặc bớt truy vấn.',
      ],
      nodes: { crowd: {}, app1: { note: 'pool 200 kết nối' }, db: { note: '200 việc cùng lúc', bad: true } },
      journeys: [
        ...Array.from({ length: 8 }, (): Leg[] => [...arrive, ['app1', 'db', 'write']]),
        ...Array.from({ length: 8 }, (): Leg[] => [['db', 'app1', 'response'], ['app1', 'crowd', 'response']]),
      ],
      gap: 0,
      starts: [0, 90, 180, 270, 360, 450, 540, 630, 2600, 3200, 3800, 4400, 5000, 5600, 6200, 6800],
      metrics: [{ value: '1 người', tone: 'good' }, { value: '1' }, { value: '100/giây', tone: 'bad' }],
    },
  ],
};

export default simulation;
