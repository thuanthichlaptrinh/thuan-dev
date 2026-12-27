import type { Leg, Simulation } from '../types.ts';

const book = (shard: string): Leg[] => [['app', 'router', 'request'], ['router', shard, 'request'], [shard, 'router', 'response'], ['router', 'app', 'response']];
const direct: Leg[] = [['app', 'primary', 'request'], ['primary', 'app', 'response']];
const move = (from: string, to: string): Leg[] => [[from, 'router', 'write'], ['router', to, 'write']];

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * CPU = lượt ghi mỗi giây / 4.000; chia đều thì mỗi máy nhận 3.600 / số shard lượt ghi và 3 TB / số shard dữ liệu.
 * Sự kiện hot chiếm 75%: shard của nó nhận 2.700 + 900 / 3 = 3.000, hai shard kia mỗi bên 300.
 * Từ 3 lên 4 shard: chia lấy dư chuyển 9/12 key (bảng trong bài), consistent hashing chuyển khoảng 1/4.
 */
const simulation: Simulation = {
  title: 'Chia một database ra nhiều shard',
  assumption: 'Số liệu giả định: 3.600 lượt ghi mỗi giây và 3 TB dữ liệu, mỗi database ghi được tối đa 4.000 lượt mỗi giây.',
  nodes: [
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [-3.4, 0], small: true },
    { id: 'primary', label: 'Một database', shape: 'database', at: [0, 0] },
    { id: 'router', label: 'Bộ định tuyến', shape: 'balancer', at: [0, 0], small: true },
    { id: 's1', label: 'Shard 1', shape: 'database', at: [3.4, -2.7], small: true },
    { id: 's2', label: 'Shard 2', shape: 'database', at: [3.4, 0], small: true },
    { id: 's3', label: 'Shard 3', shape: 'database', at: [3.4, 3.2], small: true },
    { id: 's4', label: 'Shard 4', shape: 'database', at: [3.4, 6], small: true },
  ],
  metricLabels: ['Ghi, máy bận nhất', 'Dữ liệu mỗi máy', 'Shard phải hỏi', 'Key phải chuyển'],
  legend: { request: 'đặt vé', response: 'trả lời', other: 'hỏi không có shard key', write: 'chuyển dữ liệu' },
  steps: [
    {
      name: 'Một database',
      title: 'Mọi lượt ghi dồn vào một máy',
      text: [
        'Cache và replica đã đỡ phần đọc, nhưng cả 3.600 lượt ghi mỗi giây vẫn vào đúng một máy, và ổ đĩa của nó sắp đầy.',
        'Thêm replica không giúp: máy nào cũng phải ghi lại đủ mọi thay đổi.',
      ],
      nodes: { app: {}, primary: { load: 90, bad: true } },
      journeys: Array.from({ length: 8 }, () => direct),
      gap: 300,
      metrics: [{ value: '3.600/giây', tone: 'bad' }, { value: '3 TB', tone: 'bad' }, { value: '1' }, { value: 'chưa có' }],
    },
    {
      name: 'Chia ba',
      title: 'Mỗi shard chỉ giữ một phần sự kiện',
      text: [
        'Bộ định tuyến nhìn `event_id` để biết sự kiện nằm ở shard nào. Mỗi lượt đặt vé chỉ chạm đúng một máy.',
        'Mỗi máy còn một phần ba lượt ghi và một phần ba dữ liệu.',
      ],
      nodes: { app: {}, router: { note: 'tra event_id' }, s1: { load: 30 }, s2: { load: 30 }, s3: { load: 30 } },
      journeys: [book('s1'), book('s2'), book('s3'), book('s1'), book('s2'), book('s3')],
      gap: 560,
      metrics: [{ value: '1.200/giây', tone: 'good' }, { value: '1 TB', tone: 'good' }, { value: '1', tone: 'good' }, { value: 'chưa có' }],
    },
    {
      name: 'Thiếu key',
      title: 'Trang "Đơn của tôi" phải hỏi mọi shard',
      text: [
        'Trang này tìm theo người dùng, không có `event_id`. Bộ định tuyến không biết hỏi ai nên hỏi cả ba (chấm tím) rồi gộp kết quả.',
        'Vì vậy shard key phải có mặt trong hầu hết truy vấn.',
      ],
      nodes: { app: {}, router: { note: 'gộp kết quả' }, s1: {}, s2: {}, s3: {} },
      journeys: [
        [['app', 'router', 'other']],
        [['router', 's1', 'other'], ['s1', 'router', 'response']],
        [['router', 's2', 'other'], ['s2', 'router', 'response']],
        [['router', 's3', 'other'], ['s3', 'router', 'response']],
        [['router', 'app', 'response']],
      ],
      gap: 0,
      starts: [0, 720, 720, 720, 2160],
      metrics: [{ value: '1.200/giây', tone: 'good' }, { value: '1 TB', tone: 'good' }, { value: '3', tone: 'bad' }, { value: 'chưa có' }],
    },
    {
      name: 'Sự kiện hot',
      title: 'Chia đều dữ liệu không có nghĩa là chia đều tải',
      text: [
        'Giả sử 75% lượt ghi thuộc về một sự kiện đang mở bán. Cả sự kiện nằm ở shard 2, nên shard 2 gần quá tải trong khi hai máy kia rảnh.',
        'Đổi lại, ghế và đơn nằm chung một máy nên đặt vé vẫn là một transaction.',
      ],
      nodes: { app: {}, router: {}, s1: { load: 8 }, s2: { load: 75, bad: true }, s3: { load: 8 } },
      journeys: [book('s2'), book('s2'), book('s2'), book('s1'), book('s2'), book('s2'), book('s2'), book('s3')],
      gap: 420,
      metrics: [{ value: '3.000/giây', tone: 'bad' }, { value: '1 TB', tone: 'good' }, { value: '1', tone: 'good' }, { value: 'chưa có' }],
    },
    {
      name: 'Chia lấy dư',
      title: 'Thêm máy thứ tư, gần như mọi key phải dọn nhà',
      text: [
        'Với `hash % số shard`, đổi từ 3 sang 4 làm kết quả của hầu hết key thay đổi. Dữ liệu chạy qua lại giữa các máy (chấm xanh dương), kể cả giữa ba máy cũ.',
        'Máy mới chỉ cần một phần tư dữ liệu, vậy mà ba phần tư phải di chuyển.',
      ],
      nodes: { app: {}, router: { note: 'hash % 4' }, s1: {}, s2: {}, s3: {}, s4: { note: 'máy mới' } },
      journeys: [move('s1', 's4'), move('s2', 's1'), move('s3', 's2'), move('s1', 's2'), move('s2', 's4'), move('s3', 's1'), move('s1', 's3'), move('s2', 's3'), move('s3', 's4')],
      gap: 260,
      metrics: [{ value: '900/giây', tone: 'good' }, { value: '0,75 TB', tone: 'good' }, { value: '1', tone: 'good' }, { value: '75%', tone: 'bad' }],
    },
    {
      name: 'Vòng hash',
      title: 'Consistent hashing: chỉ chuyển phần của máy mới',
      text: [
        'Mỗi shard chiếm vài điểm trên một vòng hash. Shard 4 chen vào thì chỉ nhận những key nằm ngay trước điểm của nó, các key khác đứng yên.',
        'Chấm xanh dương giờ chỉ đi về một phía. Đặt vé ở chỗ khác không bị ảnh hưởng.',
      ],
      nodes: { app: {}, router: { note: 'tra trên vòng' }, s1: {}, s2: {}, s3: {}, s4: { note: 'máy mới' } },
      journeys: [move('s1', 's4'), book('s2'), move('s2', 's4'), book('s1'), move('s3', 's4'), book('s3')],
      gap: 640,
      metrics: [{ value: '900/giây', tone: 'good' }, { value: '0,75 TB', tone: 'good' }, { value: '1', tone: 'good' }, { value: 'khoảng 25%', tone: 'good' }],
    },
  ],
};

export default simulation;
