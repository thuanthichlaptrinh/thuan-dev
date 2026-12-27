import type { Leg, Simulation } from '../types.ts';

const read = (store: string, end: Leg[2] = 'response'): Leg[] => [
  ['users', 'app', 'request'],
  ['app', store, 'request'],
  [store, 'app', end],
  ['app', 'users', end],
];
const write = (store: string, end: Leg[2] = 'response'): Leg[] => [
  ['users', 'app', 'write'],
  ['app', store, 'write'],
  [store, 'app', end],
  ['app', 'users', end],
];
const copyTo = (replica: string, from = 'primary'): Leg[] => [[from, replica, 'other']];

/*
 * Mỗi máy chịu tối đa 1.000 lượt mỗi giây; có 900 lượt đọc và 50 lượt ghi. CPU = (đọc + ghi) / 1.000. Replica cũng phải ghi lại đủ 50 lượt.
 * Một máy: 950 = 95%. Hai replica chia lượt đọc: primary 50 = 5%, mỗi replica 450 + 50 = 50%.
 * 100 trong 900 lượt đọc là "đơn của tôi": đọc ở primary thì primary 150 = 15%, mỗi replica 400 + 50 = 45%.
 * Primary hỏng, chưa thay: 900 lượt đọc chia hai replica, không còn lượt ghi: 45%.
 * Sau failover: máy mới nhận ghi và "đơn của tôi" 150 = 15%, replica còn lại 800 + 50 = 85%.
 * Lượt ghi có thể mất khi chép trễ 1 giây: 50 × 1 = 50.
 */
const simulation: Simulation = {
  title: 'Từ một database tới ba bản sao',
  assumption:
    'Giả định: mỗi máy chịu 1.000 lượt mỗi giây. Có 900 lượt đọc (100 lượt là khách xem đơn của mình) và 50 lượt ghi. Bản sao trễ 1 giây.',
  nodes: [
    { id: 'users', label: 'Khách', shape: 'users', at: [-3.4, 0], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0], small: true },
    { id: 'r1', label: 'Replica 1', shape: 'database', at: [3.4, -3.4], small: true },
    { id: 'primary', label: 'Primary', shape: 'database', at: [3.4, 0], small: true },
    { id: 'r2', label: 'Replica 2', shape: 'database', at: [3.4, 3.4], small: true },
  ],
  metricLabels: ['Máy bận nhất', 'Khách xem đơn mình', 'Đặt vé', 'Lượt ghi có thể mất'],
  legend: { request: 'đọc', response: 'trả lời', write: 'ghi', other: 'chép sang bản sao', error: 'thiếu hoặc lỗi' },
  steps: [
    {
      name: 'Một máy',
      title: 'Mọi lượt đọc và ghi dồn vào một database',
      text: [
        '900 lượt đọc và 50 lượt ghi mỗi giây làm máy gần đầy. Phần lớn là người xem sự kiện, không phải người mua.',
        'Đáng lo hơn: ổ đĩa hỏng thì chỉ còn bản sao lưu đêm qua. Mọi đơn của hôm nay biến mất.',
      ],
      nodes: { users: {}, app: {}, primary: { load: 95, bad: true } },
      journeys: [read('primary'), read('primary'), write('primary'), read('primary'), read('primary'), read('primary')],
      gap: 420,
      metrics: [{ value: '95%', tone: 'bad' }, { value: 'thấy ngay' }, { value: 'được' }, { value: 'cả ngày', tone: 'bad' }],
    },
    {
      name: 'Thêm replica',
      title: 'Ghi vào một nơi, đọc từ nhiều nơi',
      text: [
        'Primary nhận mọi lượt ghi rồi chép sang hai replica (chấm tím). Lượt đọc chia đôi cho hai replica.',
        'Mỗi replica chỉ bận 50%, primary còn 5%. Primary hỏng thì cũng chỉ mất vài thay đổi cuối chưa kịp chép.',
      ],
      nodes: { users: {}, app: {}, primary: { load: 5 }, r1: { load: 50 }, r2: { load: 50 } },
      journeys: [read('r1'), read('r2'), write('primary'), copyTo('r1'), copyTo('r2'), read('r1'), read('r2')],
      gap: 0,
      starts: [0, 500, 1000, 2500, 2500, 3000, 3500],
      metrics: [{ value: '50%', tone: 'good' }, { value: 'có thể trễ' }, { value: 'được' }, { value: 'khoảng 50' }],
    },
    {
      name: 'Bản sao trễ',
      title: 'Vừa đặt xong, mở lại thì không thấy đơn',
      text: [
        'Khách đặt vé, primary ghi xong và báo thành công. Khách mở "Đơn của tôi", lượt đọc vào Replica 1 trước khi bản chép tới nơi (chấm đỏ).',
        'Đơn không mất, chỉ tới trễ. Nhưng khách tưởng đặt hỏng và rất có thể sẽ đặt lần nữa.',
      ],
      nodes: { users: {}, app: {}, primary: { note: 'có đơn 55' }, r1: { note: 'chưa có đơn 55', bad: true } },
      journeys: [write('primary'), read('r1', 'error'), copyTo('r1')],
      gap: 0,
      starts: [0, 2950, 6100],
      metrics: [{ value: '50%' }, { value: 'chưa thấy', tone: 'bad' }, { value: 'được' }, { value: 'khoảng 50' }],
    },
    {
      name: 'Đọc đúng chỗ',
      title: 'Dữ liệu của chính mình thì đọc từ primary',
      text: [
        '"Đơn của tôi" đọc primary nên luôn thấy đơn vừa đặt. "Danh sách sự kiện" vẫn đọc replica, cũ một giây không sao.',
        'Primary nhận thêm 100 lượt đọc, vẫn chỉ 15%. Đọc để quyết định ghi, như kiểm tra ghế trống, cũng bắt buộc ở primary.',
      ],
      nodes: { users: {}, app: {}, primary: { load: 15 }, r1: { load: 45 }, r2: { load: 45 } },
      journeys: [write('primary'), read('primary'), copyTo('r1'), copyTo('r2'), read('r1'), read('r2')],
      gap: 0,
      starts: [0, 2950, 1500, 1500, 3500, 4200],
      metrics: [{ value: '45%', tone: 'good' }, { value: 'thấy ngay', tone: 'good' }, { value: 'được' }, { value: 'khoảng 50' }],
    },
    {
      name: 'Primary hỏng',
      title: 'Vẫn xem được sự kiện, nhưng không ai đặt được vé',
      text: [
        'Replica vẫn trả lời lượt đọc bình thường. Lượt ghi thì không có chỗ nào nhận (chấm đỏ).',
        'Bản sao không tự lên thay. Phải có người hoặc công cụ xác nhận primary đã chết thật, rồi chọn máy thay.',
      ],
      nodes: { users: {}, app: {}, primary: { note: 'đã chết', off: true }, r1: { load: 45 }, r2: { load: 45 } },
      journeys: [write('primary', 'error'), read('r1'), read('r2'), write('primary', 'error'), read('r1')],
      gap: 680,
      metrics: [{ value: '45%' }, { value: 'không được', tone: 'bad' }, { value: 'dừng', tone: 'bad' }, { value: 'khoảng 50', tone: 'bad' }],
    },
    {
      name: 'Failover',
      title: 'Replica 1 lên làm primary mới',
      text: [
        'Lượt ghi chuyển sang Replica 1, và Replica 2 chép từ nó. Máy cũ phải bị ngắt hẳn trước, nếu không hai nơi cùng nhận ghi.',
        'Vé bán lại được, nhưng chỉ còn một máy gánh lượt đọc nên nó bận 85%. Những thay đổi chưa kịp chép thì mất.',
      ],
      nodes: { users: {}, app: {}, r1: { note: 'primary mới', load: 15 }, r2: { load: 85 } },
      journeys: [write('r1'), copyTo('r2', 'r1'), read('r2'), read('r2'), read('r1'), read('r2')],
      gap: 0,
      starts: [0, 1500, 600, 1200, 3100, 3700],
      metrics: [{ value: '85%', tone: 'bad' }, { value: 'thấy ngay' }, { value: 'được', tone: 'good' }, { value: 'khoảng 50', tone: 'bad' }],
    },
    {
      name: 'Chép đồng bộ',
      title: 'Đợi một replica nhận xong rồi mới báo thành công',
      text: [
        'Primary gửi bản chép sang Replica 1, đợi xác nhận, rồi mới trả lời khách. Primary cháy ngay sau đó cũng không mất đơn nào.',
        'Cái giá là mỗi lượt ghi thêm một vòng đi về giữa hai máy. Replica giúp đọc nhiều hơn và sống sót, không giúp ghi nhanh hơn.',
      ],
      nodes: { users: {}, app: {}, primary: { load: 15 }, r1: { note: 'phải xác nhận' }, r2: { load: 45 } },
      journeys: [
        [['users', 'app', 'write'], ['app', 'primary', 'write'], ['primary', 'r1', 'other'], ['r1', 'primary', 'response'], ['primary', 'app', 'response'], ['app', 'users', 'response']],
        copyTo('r2'),
        read('r2'),
        read('primary'),
      ],
      gap: 0,
      starts: [0, 1440, 2600, 4300],
      metrics: [{ value: '45%' }, { value: 'thấy ngay' }, { value: 'chậm hơn chút' }, { value: '0', tone: 'good' }],
    },
  ],
};

export default simulation;
