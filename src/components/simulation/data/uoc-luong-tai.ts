import type { Leg, Simulation } from '../types.ts';

const read: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'request'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const cached: Leg[] = [['users', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'response'], ['app', 'users', 'response']];
const book: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const image: Leg[] = [['users', 'cdn', 'request'], ['cdn', 'users', 'other']];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Tính từ `assumption`, khớp với các phép tính trong bài:
 * - Trung bình: 200.000 × 10 × 3 / 86.400 ≈ 70 request/giây. Cao điểm: 70 × 5 = 350.
 * - Mở bán: 10.000 × 20 / 60 ≈ 3.300. Số bản ứng dụng: 3.300 / 500 = 6,6, làm tròn lên 7; tải mỗi bản 3.300 / 3.500 = 94%.
 * - Đang xử lý cùng lúc = request/giây × thời gian xử lý (0,1 giây, hoặc 1 giây khi database chậm).
 * - Băng thông API = request/giây × 20 KB. Ảnh lúc cao điểm: 200.000 × 10 × 100 KB / 86.400 × 5 ≈ 12 MB/giây.
 * - Dung lượng mỗi năm: vé 50.000 × 500 byte × 365 ≈ 9 GB; poster 200 × 5 × 500 KB × 365 ≈ 180 GB.
 */
const simulation: Simulation = {
  title: 'Từ số người dùng ra tải của từng khối',
  assumption:
    'Số liệu giả định: 200.000 người mỗi ngày, mỗi người 30 request và 10 ảnh 100 KB. Cao điểm gấp 5 trung bình. Một request mất 100 ms, trả về 20 KB. Một bản ứng dụng chịu 500 request/giây.',
  nodes: [
    { id: 'users', label: 'Người dùng', shape: 'users', at: [0, 3.7] },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0] },
    { id: 'cache', label: 'Cache', shape: 'cache', at: [-3.7, 0] },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0] },
    { id: 'cdn', label: 'CDN', shape: 'cdn', at: [3.7, 3.7] },
    { id: 'storage', label: 'Kho ảnh', shape: 'storage', at: [7.7, 3.7] },
  ],
  metricLabels: ['Request mỗi giây', 'Xử lý cùng lúc', 'Băng thông'],
  legend: { request: 'hỏi', response: 'trả lời', write: 'ghi đơn', other: 'ảnh' },
  steps: [
    {
      name: 'Trung bình',
      title: 'Bắt đầu từ số người, đổi ra mỗi giây',
      text: [
        '200.000 người, mỗi người 30 request, thành 6 triệu request mỗi ngày. Chia cho 86.400 giây chỉ còn khoảng 70.',
        'Con số này loại ngay nhiều ý tưởng to tát: một bản ứng dụng và một database là quá đủ.',
      ],
      nodes: { users: {}, app: { load: 14 }, db: {} },
      journeys: [read],
      gap: 0,
      metrics: [{ value: '70' }, { value: '7' }, { value: '1,4 MB/giây' }],
    },
    {
      name: 'Cao điểm',
      title: 'Thiết kế cho lúc đông nhất, không phải trung bình',
      text: [
        'Buổi tối đông gấp 5 lần, thành 350 request mỗi giây. Ứng dụng dùng 70% sức, vẫn còn chịu được.',
        'Nếu chỉ tính cho mức trung bình, hệ thống sẽ hỏng đúng vào lúc có nhiều người dùng nhất.',
      ],
      nodes: { users: {}, app: { load: 70 }, db: {} },
      journeys: times(4, read),
      gap: 560,
      metrics: [{ value: '350' }, { value: '35' }, { value: '7 MB/giây' }],
    },
    {
      name: 'Mở bán',
      title: 'Một phút mở bán nặng gấp gần 10 lần cao điểm',
      text: [
        '10.000 người vào trong một phút, mỗi người tải lại sơ đồ ghế 20 lần: khoảng 3.300 request mỗi giây.',
        'Lấy 3.300 chia 500 là 6,6, vậy cần 7 bản ứng dụng. Chưa cần viết dòng code nào cũng đã biết.',
      ],
      nodes: { users: {}, app: { note: '7 bản', load: 94 }, db: { note: 'nhận hết' } },
      journeys: times(9, read),
      gap: 190,
      metrics: [{ value: '3.300' }, { value: '330' }, { value: '66 MB/giây' }],
    },
    {
      name: 'Một chỗ chậm',
      title: 'Database chậm 10 lần, việc dở dang cũng gấp 10',
      text: [
        'Số người không đổi. Nhưng mỗi request giờ mất 1 giây thay vì 0,1 giây, nên ứng dụng phải ôm 3.300 request cùng lúc.',
        'Đó là định luật Little: số đang xử lý bằng request mỗi giây nhân thời gian xử lý.',
      ],
      nodes: { users: {}, app: { note: 'ôm quá nhiều việc', bad: true }, db: { note: 'chậm 10 lần', bad: true } },
      journeys: [...times(9, read.slice(0, 2)), read],
      gap: 150,
      starts: [0, 150, 300, 450, 600, 750, 900, 1050, 1200, 3000],
      metrics: [{ value: '3.300' }, { value: '3.300', tone: 'bad' }, { value: '66 MB/giây' }],
    },
    {
      name: 'Tách đọc ghi',
      title: 'Gần như tất cả là đọc, chỉ có 500 lượt ghi',
      text: [
        'Sơ đồ ghế được hỏi liên tục, còn đơn thành công nhiều nhất là 500, vì chỉ có 500 ghế.',
        'Vậy phần đọc để cache lo, database chỉ còn việc ghi đơn (chấm xanh dương). Ghi không cần nhanh hơn, mà cần đúng.',
      ],
      nodes: { users: {}, app: { load: 94 }, cache: { note: 'sơ đồ ghế' }, db: { note: 'tối đa 500 đơn' } },
      journeys: [...times(4, cached), book, ...times(3, cached)],
      gap: 260,
      metrics: [{ value: '3.300' }, { value: '330', tone: 'good' }, { value: '66 MB/giây' }],
    },
    {
      name: 'Ảnh qua CDN',
      title: 'Ngày thường, ảnh mới là thứ tốn băng thông',
      text: [
        'Lúc cao điểm, API gửi 7 MB mỗi giây, còn ảnh cần tới 12 MB. Vì vậy ảnh nên đi qua CDN (chấm tím), không qua ứng dụng.',
        'Cùng một số người dùng, mỗi khối chịu một loại tải khác nhau, nên phải tính riêng.',
      ],
      nodes: { users: {}, app: { load: 70 }, cache: {}, db: {}, cdn: { note: '12 MB/giây' } },
      journeys: [cached, ...times(6, image), cached],
      gap: 330,
      metrics: [{ value: '350' }, { value: '35' }, { value: '7 + 12 MB/giây' }],
    },
    {
      name: 'Dung lượng',
      title: 'Vé 9 GB một năm, ảnh 180 GB một năm',
      text: [
        'Dữ liệu vé nhỏ tới mức một database giữ được nhiều năm, chưa có lý do gì để chia nhỏ. Ảnh nặng gấp 20 lần nên để ở kho riêng.',
        'Vài phép nhân đã quyết định được gần hết thiết kế. Khi có số thật, chỉ cần thay giả định rồi tính lại.',
      ],
      nodes: { users: {}, app: { load: 70 }, cache: {}, db: { note: '9 GB mỗi năm' }, cdn: {}, storage: { note: '180 GB mỗi năm' } },
      journeys: [
        book,
        [
          ['users', 'cdn', 'request'],
          ['cdn', 'storage', 'request'],
          ['storage', 'cdn', 'other'],
          ['cdn', 'users', 'other'],
        ],
        image,
        image,
      ],
      gap: 700,
      metrics: [{ value: '350' }, { value: '35' }, { value: '7 + 12 MB/giây' }],
    },
  ],
};

export default simulation;
