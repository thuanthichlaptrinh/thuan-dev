import type { Leg, PacketKind, Simulation } from '../types.ts';

const call = (app: string, result: PacketKind): Leg[] => [[app, 'api', 'request'], ['api', 'db', 'request'], ['db', 'api', 'response'], ['api', app, result]];
/** Sau khi trả lời, API báo mã trạng thái cho hệ thống giám sát. Bắt đầu cùng lúc với chặng trả lời cuối. */
const report = (kind: PacketKind): Leg[] => [['api', 'monitor', kind]];

/*
 * Tính từ `assumption`:
 * - Trang cuối là trang 100.000 / 20 = 5.000, tức OFFSET 99.980: database đi qua 99.980 + 20 = 100.000 dòng.
 * - Keyset có index đúng thứ tự nên chỉ đọc 20 dòng của trang đó.
 */
const simulation: Simulation = {
  title: 'API đặt vé: từ dễ vỡ tới một hợp đồng rõ ràng',
  assumption: 'Số liệu giả định: bảng sự kiện có 100.000 dòng, mỗi trang 20 dòng, và có index đúng thứ tự sắp xếp.',
  nodes: [
    { id: 'monitor', label: 'Giám sát', shape: 'external', at: [0, -3.8] },
    { id: 'old', label: 'App bản cũ', shape: 'client', at: [-3.8, 0] },
    { id: 'api', label: 'API đặt vé', shape: 'server', at: [0, 0] },
    { id: 'app', label: 'App bản mới', shape: 'client', at: [0, 3.5] },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0] },
  ],
  metricLabels: ['App hiểu lỗi', 'App bản cũ', 'Dòng phải đọc', 'Dòng gửi về'],
  legend: { request: 'gọi API', response: 'trả 2xx', error: 'trả mã lỗi', other: 'thiếu trường cần đọc' },
  steps: [
    {
      name: 'Luôn trả 200',
      title: 'Ghế đã bán, nhưng API vẫn trả 200 OK',
      text: [
        'Lỗi chỉ nằm trong nội dung: `{"success": false}`. App không phân biệt được ghế đã bán với máy chủ hỏng.',
        'Hệ thống giám sát cũng chỉ thấy toàn chấm xanh, nên báo mọi thứ bình thường.',
      ],
      nodes: { monitor: { note: 'tưởng là ổn', bad: true }, api: {}, app: { note: 'lỗi gì đây?', bad: true }, db: { note: 'ghế đã bán' } },
      journeys: [call('app', 'response'), report('response')],
      gap: 0,
      starts: [0, 2160],
      metrics: [{ value: 'không', tone: 'bad' }, { value: 'chạy được' }, { value: '1' }, { value: '1' }],
    },
    {
      name: 'Đúng mã lỗi',
      title: '409 là ghế đã bán, 500 là máy chủ hỏng',
      text: [
        'Lỗi đi kèm đúng mã (chấm đỏ) và nội dung cùng một dạng. App gặp `409` thì mời chọn ghế khác, gặp `500` thì báo thử lại sau.',
        'Giám sát thấy lỗi `500` tăng là cảnh báo được ngay.',
      ],
      nodes: { monitor: { note: 'đếm được lỗi' }, api: {}, app: { note: 'mời chọn ghế khác' }, db: { note: 'ghế đã bán' } },
      journeys: [call('app', 'error'), report('error'), call('app', 'response'), report('response')],
      gap: 0,
      starts: [0, 2160, 1440, 3600],
      metrics: [{ value: 'có', tone: 'good' }, { value: 'chạy được' }, { value: '1' }, { value: '1' }],
    },
    {
      name: 'Đổi tên trường',
      title: 'Đổi một cái tên, app bản cũ trắng màn hình',
      text: [
        'Bạn đổi `msg` thành `message`. App bản mới chạy tốt, còn người chưa cập nhật vẫn tìm `msg` và không thấy (chấm tím).',
        'Bạn không điều khiển được khi nào họ cập nhật. API là lời hứa với những người đó.',
      ],
      nodes: { old: { note: 'màn hình trắng', bad: true }, api: { note: 'chỉ có message' }, app: {}, db: {} },
      journeys: [call('app', 'response'), call('old', 'other')],
      gap: 1300,
      metrics: [{ value: 'có', tone: 'good' }, { value: 'hỏng', tone: 'bad' }, { value: '1' }, { value: '1' }],
    },
    {
      name: 'Giữ tên cũ',
      title: 'Thêm thì an toàn, đổi hay bỏ thì không',
      text: [
        'API trả cả `msg` lẫn `message`. Bản cũ và bản mới đều đọc được thứ mình cần.',
        'Chờ mọi phía chuyển xong rồi mới bỏ tên cũ. Cái giá là phải nuôi cả hai tên trong một thời gian.',
      ],
      nodes: { old: {}, api: { note: 'msg và message' }, app: {}, db: {} },
      journeys: [call('app', 'response'), call('old', 'response')],
      gap: 1300,
      metrics: [{ value: 'có', tone: 'good' }, { value: 'chạy được', tone: 'good' }, { value: '1' }, { value: '1' }],
    },
    {
      name: 'Trả hết',
      title: 'Một request kéo về cả 100.000 dòng',
      text: [
        'API danh sách sự kiện không giới hạn số dòng. Lúc mới làm thì ổn, dữ liệu lớn dần thì một lượt gọi đủ làm máy chủ hết bộ nhớ.',
        'App cũng phải tải về thứ mà người dùng chỉ xem vài dòng đầu.',
      ],
      nodes: { api: { note: 'hết bộ nhớ', bad: true }, app: { note: 'tải mãi', bad: true }, db: {} },
      journeys: [[['app', 'api', 'request'], ['api', 'db', 'request']], ...Array.from({ length: 10 }, (): Leg[] => [['db', 'api', 'response'], ['api', 'app', 'response']])],
      gap: 0,
      starts: [0, ...Array.from({ length: 10 }, (_, i) => 1440 + i * 200)],
      metrics: [{ value: 'có', tone: 'good' }, { value: 'chạy được', tone: 'good' }, { value: '100.000', tone: 'bad' }, { value: '100.000', tone: 'bad' }],
    },
    {
      name: 'Offset',
      title: 'Chia trang theo vị trí: trang sâu vẫn chậm',
      text: [
        'Mỗi lần chỉ gửi 20 dòng, app nhẹ hẳn. Nhưng để tới trang 5.000, database phải đi qua 99.980 dòng rồi bỏ đi.',
        'Có sự kiện mới chen vào đầu thì các trang sau còn bị lệch, một dòng hiện hai lần.',
      ],
      nodes: { api: {}, app: { note: 'trang 5.000' }, db: { note: 'đếm lại từ đầu', bad: true } },
      journeys: [call('app', 'response')],
      gap: 0,
      metrics: [{ value: 'có', tone: 'good' }, { value: 'chạy được', tone: 'good' }, { value: '100.000', tone: 'bad' }, { value: '20', tone: 'good' }],
    },
    {
      name: 'Keyset',
      title: 'Nhớ dòng cuối của trang trước, rồi đọc tiếp',
      text: [
        'App gửi kèm dòng cuối nó đã thấy. Index nhảy thẳng tới đó và đọc 20 dòng, trang nào cũng nhanh như nhau. Đổi lại, không nhảy được tới trang bất kỳ.',
        'API tốt là khi phía gọi đoán được, hiểu được lỗi và không bị hỏng.',
      ],
      nodes: { api: {}, app: { note: 'sau dòng 981' }, db: { note: 'nhảy thẳng tới' } },
      journeys: [call('app', 'response'), call('app', 'response'), call('app', 'response')],
      gap: 1100,
      metrics: [{ value: 'có', tone: 'good' }, { value: 'chạy được', tone: 'good' }, { value: '20', tone: 'good' }, { value: '20', tone: 'good' }],
    },
  ],
};

export default simulation;
