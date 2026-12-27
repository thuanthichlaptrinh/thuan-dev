import type { Leg, Simulation } from '../types.ts';

const direct: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'request'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const hit: Leg[] = [['users', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'response'], ['app', 'users', 'response']];
const miss: Leg[] = [
  ['users', 'app', 'request'],
  ['app', 'cache', 'request'],
  ['cache', 'app', 'error'],
  ['app', 'db', 'request'],
  ['db', 'app', 'response'],
  ['app', 'cache', 'write'],
  ['app', 'users', 'response'],
];
const stale: Leg[] = [['users', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'other'], ['app', 'users', 'other']];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * CPU database = 5% + 0,09% cho mỗi lượt đọc mỗi giây; chờ trung bình = tỉ lệ trúng × 2 ms + tỉ lệ trượt × 40 ms.
 */
const simulation: Simulation = {
  title: 'Thêm cache vào trang sự kiện',
  assumption: 'Số liệu giả định: 1.000 lượt đọc mỗi giây, cache trả lời trong 2 ms, database trong 40 ms khi không quá tải.',
  nodes: [
    { id: 'cache', label: 'Redis', shape: 'cache', at: [-3.6, 0] },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0] },
    { id: 'users', label: 'Người xem', shape: 'users', at: [0, 3.6] },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0] },
  ],
  metricLabels: ['Hit rate', 'Xuống database', 'Chờ trung bình', 'Người xem thấy'],
  legend: { request: 'hỏi', response: 'trả lời', error: 'cache không có', write: 'ghi hoặc xóa', other: 'dữ liệu cũ' },
  steps: [
    {
      name: 'Quá tải',
      title: 'Mọi lượt xem đều xuống database',
      text: [
        'Trang sự kiện có 1.000 lượt đọc mỗi giây. Lượt nào cũng chạy lại đúng câu truy vấn đó.',
        'Database gần hết sức nên các truy vấn phải xếp hàng. Người xem chờ lâu, kể cả người đang đặt vé.',
      ],
      nodes: { users: {}, app: {}, db: { load: 95, bad: true } },
      journeys: times(6, direct),
      gap: 420,
      metrics: [{ value: 'chưa có' }, { value: '1.000/giây', tone: 'bad' }, { value: 'khoảng 400 ms', tone: 'bad' }, { value: 'bản mới' }],
    },
    {
      name: 'Thêm cache',
      title: 'Lượt đầu tiên: cache còn trống',
      text: [
        'Ứng dụng hỏi Redis trước. Lúc này chưa có gì (chấm đỏ), nên nó đọc database như cũ.',
        'Đọc xong, nó cất một bản sao vào Redis (chấm xanh dương). Lượt này không nhanh hơn, nhưng đã chuẩn bị cho mọi lượt sau.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'đang trống' }, db: { load: 95, bad: true } },
      journeys: [miss],
      gap: 0,
      metrics: [{ value: '0%', tone: 'bad' }, { value: '1.000/giây', tone: 'bad' }, { value: 'khoảng 400 ms', tone: 'bad' }, { value: 'bản mới' }],
    },
    {
      name: 'Hit 80%',
      title: 'Phần lớn lượt đọc dừng ở cache',
      text: [
        'Cứ 5 lượt thì 4 lượt có sẵn trong Redis và quay về ngay. Chỉ 1 lượt phải đi tiếp xuống database.',
        'Database còn 200 lượt đọc mỗi giây, hết cảnh xếp hàng.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'có bản sao' }, db: { load: 23 } },
      journeys: [...times(4, hit), miss],
      gap: 620,
      metrics: [{ value: '80%', tone: 'good' }, { value: '200/giây', tone: 'good' }, { value: '10 ms', tone: 'good' }, { value: 'bản mới' }],
    },
    {
      name: 'Hit 95%',
      title: 'Thêm 15% hit rate, database nhẹ đi 4 lần',
      text: [
        'Từ 80% lên 95% nghe không nhiều. Nhưng phần trượt giảm từ 20% còn 5%, nên database chỉ còn 50 lượt mỗi giây thay vì 200.',
        'Khi đo cache, hãy nhìn phần trượt chứ đừng nhìn phần trúng.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'có bản sao' }, db: { load: 10 } },
      journeys: times(9, hit),
      gap: 380,
      metrics: [{ value: '95%', tone: 'good' }, { value: '50/giây', tone: 'good' }, { value: '4 ms', tone: 'good' }, { value: 'bản mới' }],
    },
    {
      name: 'Dữ liệu cũ',
      title: 'Admin đổi tên sự kiện, người xem vẫn thấy tên cũ',
      text: [
        'Database đã có tên mới, nhưng Redis không hề biết. Nó tiếp tục trả bản sao cũ (chấm tím) cho tới khi hết hạn.',
        'Đây là cái giá của cache. Với `EX 300`, người xem có thể thấy tên cũ tới 5 phút.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'tên cũ', bad: true }, db: { note: 'tên mới', load: 10 } },
      journeys: [[['app', 'db', 'write']], ...times(5, stale)],
      gap: 620,
      metrics: [{ value: '95%', tone: 'good' }, { value: '50/giây', tone: 'good' }, { value: '4 ms', tone: 'good' }, { value: 'bản cũ', tone: 'bad' }],
    },
    {
      name: 'Xóa khi ghi',
      title: 'Ghi database xong thì xóa bản sao',
      text: [
        'Ứng dụng ghi tên mới vào database, commit xong rồi mới xóa key trong Redis.',
        'Lượt đọc kế tiếp thấy trống, lấy bản mới từ database và cất lại. Vẫn giữ TTL để phòng lúc xóa bị sót.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'xóa rồi cất lại' }, db: { note: 'tên mới', load: 10 } },
      journeys: [[['app', 'db', 'write'], ['app', 'cache', 'write']], miss, hit, hit],
      gap: 1500,
      metrics: [{ value: '95%', tone: 'good' }, { value: '50/giây', tone: 'good' }, { value: '4 ms', tone: 'good' }, { value: 'bản mới', tone: 'good' }],
    },
    {
      name: 'Stampede',
      title: 'Key nóng hết hạn, tất cả cùng dồn xuống',
      text: [
        'Bản sao vừa hết hạn đúng lúc đông người. Mọi request cùng thấy cache trống và cùng chạy một câu truy vấn.',
        'Database trở lại đúng tình trạng ở bước 1, chỉ vì một key.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'vừa hết hạn', bad: true }, db: { load: 95, bad: true } },
      journeys: times(6, miss.slice(0, 5)),
      gap: 110,
      metrics: [{ value: '0%', tone: 'bad' }, { value: '1.000/giây', tone: 'bad' }, { value: 'khoảng 400 ms', tone: 'bad' }, { value: 'bản mới' }],
    },
    {
      name: 'Gộp lượt hỏi',
      title: 'Chỉ một request được đi tính lại',
      text: [
        'Request đầu tiên giữ quyền làm mới key. Các request khác chờ một chút, hoặc dùng tạm bản cũ, rồi lấy kết quả từ cache.',
        'Database chỉ nhận một truy vấn thay vì hàng trăm. Cộng thêm một khoảng ngẫu nhiên vào TTL để nhiều key không hết hạn cùng lúc.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'được làm mới' }, db: { load: 10 } },
      journeys: [miss, ...times(5, hit)],
      gap: 760,
      metrics: [{ value: '95%', tone: 'good' }, { value: '50/giây', tone: 'good' }, { value: '4 ms', tone: 'good' }, { value: 'bản mới', tone: 'good' }],
    },
  ],
};

export default simulation;
