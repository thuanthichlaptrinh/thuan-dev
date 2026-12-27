import type { Leg, Simulation } from '../types.ts';

const gather: Leg[] = [['users', 'api', 'request'], ['api', 'db', 'request'], ['db', 'api', 'response'], ['api', 'users', 'response']];
const readFeed: Leg[] = [['users', 'api', 'request'], ['api', 'redis', 'request'], ['redis', 'api', 'response'], ['api', 'users', 'response']];
const savePost: Leg[] = [['users', 'api', 'write'], ['api', 'db', 'write'], ['db', 'api', 'response'], ['api', 'users', 'response']];
const fanOut: Leg[] = [['queue', 'worker', 'other'], ['worker', 'redis', 'other']];
const push: Leg = ['api', 'redis', 'other'];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Mọi con số tính từ giả định ghi ở `assumption`, Redis nhận 50.000 lượt ghi mỗi giây:
 * người thường 200 / 50.000 = 4 ms; người nổi tiếng 5.000.000 / 50.000 = 100 giây;
 * chỉ phát cho tác giả dưới 100.000 follower thì một bài nhiều nhất 100.000 / 50.000 = 2 giây.
 */
const simulation: Simulation = {
  title: 'Đưa một bài viết tới bảng tin của mọi người',
  assumption:
    'Số liệu giả định: người đọc theo dõi 1.000 tài khoản, tác giả thường có 200 follower, người nổi tiếng có 5 triệu, Redis nhận 50.000 lượt ghi mỗi giây.',
  nodes: [
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [-3, 0], small: true },
    { id: 'redis', label: 'Redis', shape: 'cache', at: [0, -3], small: true },
    { id: 'api', label: 'API', shape: 'server', at: [0, 0], small: true },
    { id: 'worker', label: 'Phát bài', shape: 'worker', at: [3.1, -3], small: true },
    { id: 'queue', label: 'Hàng đợi', shape: 'queue', at: [3.1, 0], small: true },
    { id: 'users', label: 'Người dùng', shape: 'users', at: [0, 3.2], small: true },
  ],
  metricLabels: ['Mở bảng tin', 'Ghi cho mỗi bài', 'Người đăng chờ', 'Follower thấy sau'],
  legend: { request: 'mở bảng tin', response: 'trả lời', write: 'đăng bài', other: 'phát tới follower' },
  steps: [
    {
      name: 'Gom lúc đọc',
      title: 'Ai mở bảng tin thì đi gom bài cho người đó',
      text: [
        'Đăng bài chỉ tốn một lượt ghi. Nhưng mỗi lần có người mở bảng tin, database phải xem bài của cả 1.000 tài khoản họ theo dõi rồi trộn lại.',
        'Đọc nhiều gấp khoảng 100 lần đăng, nên phần nặng nhất lại lặp lại nhiều nhất.',
      ],
      nodes: { users: {}, api: {}, db: { note: 'trộn 1.000 nguồn', bad: true } },
      journeys: times(6, gather),
      gap: 380,
      metrics: [{ value: 'gom 1.000 nguồn', tone: 'bad' }, { value: '1 lượt', tone: 'good' }, { value: 'lưu bài' }, { value: 'ngay' }],
    },
    {
      name: 'Phát lúc ghi',
      title: 'Chuẩn bị sẵn bảng tin cho từng người',
      text: [
        'Có bài mới thì đặt mã bài vào danh sách của từng follower trong Redis (chấm tím). Mở bảng tin chỉ còn là lấy một danh sách có sẵn.',
        'Với tác giả 200 follower, việc phát xong trong 4 ms.',
      ],
      nodes: { users: {}, api: {}, db: {}, redis: { note: 'bảng tin sẵn' } },
      journeys: [[['users', 'api', 'write'], ['api', 'db', 'write'], ['db', 'api', 'response'], push, ['redis', 'api', 'response'], ['api', 'users', 'response']], readFeed, readFeed, readFeed],
      gap: 1100,
      metrics: [{ value: 'lấy 1 danh sách', tone: 'good' }, { value: '200 lượt' }, { value: 'thêm 4 ms' }, { value: '4 ms', tone: 'good' }],
    },
    {
      name: 'Nổi tiếng',
      title: 'Một bài của người có 5 triệu follower',
      text: [
        'Vẫn cách đó, nhưng một bài giờ thành 5 triệu lượt ghi. Redis cần 100 giây để nhận hết.',
        'Người đăng ngồi chờ suốt 100 giây, và bài của mọi người khác cũng phải xếp sau.',
      ],
      nodes: { users: {}, api: { note: 'đang phát', bad: true }, db: {}, redis: { note: '5 triệu lượt ghi', bad: true } },
      journeys: [[['users', 'api', 'write'], ['api', 'db', 'write'], ['db', 'api', 'response']], ...times(14, [push])],
      gap: 0,
      starts: [0, ...Array.from({ length: 14 }, (_, i) => 2200 + i * 260)],
      metrics: [{ value: 'lấy 1 danh sách', tone: 'good' }, { value: '5 triệu lượt', tone: 'bad' }, { value: '100 giây', tone: 'bad' }, { value: 'tới 100 giây', tone: 'bad' }],
    },
    {
      name: 'Hàng đợi',
      title: 'Lưu bài xong là trả lời, phát sau',
      text: [
        'API chỉ lưu bài rồi bỏ việc phát vào hàng đợi. Người đăng không còn phải chờ, một worker chạy phía sau làm phần nặng.',
        'Nhưng tổng lượng ghi không đổi: đợt 5 triệu lượt vẫn chặn đường bài của người khác 100 giây.',
      ],
      nodes: { users: {}, api: {}, db: {}, queue: { note: 'bài mới' }, worker: {}, redis: { note: '5 triệu lượt ghi', bad: true } },
      journeys: [savePost, [['api', 'queue', 'other']], ...times(9, fanOut)],
      gap: 0,
      starts: [0, 2160, ...Array.from({ length: 9 }, (_, i) => 2900 + i * 300)],
      metrics: [{ value: 'lấy 1 danh sách', tone: 'good' }, { value: '5 triệu lượt', tone: 'bad' }, { value: 'lưu bài', tone: 'good' }, { value: 'tới 100 giây', tone: 'bad' }],
    },
    {
      name: 'Kết hợp',
      title: 'Người nổi tiếng thì không phát, đọc tới đâu lấy tới đó',
      text: [
        'Chỉ phát bài của tác giả dưới 100.000 follower. Lúc mở bảng tin, API lấy danh sách có sẵn rồi trộn thêm bài mới của vài tài khoản lớn.',
        'Không còn đợt ghi khổng lồ. Đổi lại, code có hai đường xử lý.',
      ],
      nodes: { users: {}, api: { note: 'trộn hai nguồn' }, db: { note: 'bài tài khoản lớn' }, queue: {}, worker: {}, redis: { note: 'bảng tin sẵn' } },
      journeys: [
        savePost,
        [['api', 'queue', 'other'], ...fanOut],
        ...times(2, [['users', 'api', 'request'], ['api', 'redis', 'request'], ['redis', 'api', 'response'], ['api', 'db', 'request'], ['db', 'api', 'response'], ['api', 'users', 'response']]),
      ],
      gap: 0,
      starts: [0, 2160, 3300, 5000],
      metrics: [{ value: '1 + vài nguồn', tone: 'good' }, { value: 'tối đa 100.000' }, { value: 'lưu bài', tone: 'good' }, { value: 'tối đa 2 giây', tone: 'good' }],
    },
    {
      name: 'Mất Redis',
      title: 'Bảng tin là bản sao, dựng lại được',
      text: [
        'Redis chết thì API quay về gom bài từ database như bước 1. Mở bảng tin chậm hơn, nhưng không mất bài nào.',
        'Đây là điều cần giữ: làm sẵn lúc ghi để lúc đọc được nhẹ, còn bản gốc luôn nằm ở PostgreSQL.',
      ],
      nodes: { users: {}, api: {}, db: { note: 'bản gốc' }, queue: {}, worker: {}, redis: { off: true } },
      journeys: [[['users', 'api', 'request'], ['api', 'db', 'request'], ['db', 'api', 'response'], ['api', 'users', 'response']], gather, gather],
      gap: 900,
      metrics: [{ value: 'gom 1.000 nguồn', tone: 'bad' }, { value: '1 lượt' }, { value: 'lưu bài', tone: 'good' }, { value: 'ngay' }],
    },
  ],
};

export default simulation;
