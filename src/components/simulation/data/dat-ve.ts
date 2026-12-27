import type { Leg, Simulation } from '../types.ts';

const read: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'request'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const readCached: Leg[] = [['users', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'response'], ['app', 'users', 'response']];
/** Đọc thấy trống rồi mới ghi, hai lệnh rời nhau. */
const naiveHold: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'request'], ['db', 'app', 'response'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const won: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const lost: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'error'], ['app', 'users', 'error']];
const waiting: Leg[] = [['users', 'gate', 'request'], ['gate', 'users', 'other']];
const admittedRead: Leg[] = [['users', 'gate', 'request'], ['gate', 'app', 'request'], ['app', 'cache', 'request'], ['cache', 'app', 'response']];
const admittedHold: Leg[] = [['users', 'gate', 'request'], ['gate', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response']];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * ngày thường 100.000 / 86.400 = 1,2 request/giây;
 * mở bán 10.000 / 2 giây = 5.000 lượt đọc + 10.000 / 10 giây = 1.000 lượt giữ ghế, tổng 6.000/giây;
 * có cache 1 giây: 1.000 lượt giữ + 1 lượt đọc xuống database;
 * có phòng chờ: 1.000 người bên trong / 2 giây = 500 request/giây, 200 người vào mỗi phút / 60 = 3,3 lượt giữ/giây, cộng 1 lượt đọc;
 * CPU database = 5% + 0,09% cho mỗi lượt mỗi giây, tối đa 100%.
 */
const simulation: Simulation = {
  title: 'Mở bán 500 ghế cho 10.000 người',
  assumption:
    'Số liệu giả định: sơ đồ ghế tự làm mới 2 giây một lần, ai cũng bấm giữ ghế trong 10 giây đầu, database dùng 5% CPU khi rảnh và thêm 0,09% cho mỗi lượt mỗi giây.',
  nodes: [
    { id: 'pay', label: 'Cổng thanh toán', shape: 'external', at: [-3, 0], small: true },
    { id: 'cache', label: 'Redis', shape: 'cache', at: [0, -3], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0], small: true },
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [3, 0], small: true },
    { id: 'gate', label: 'Phòng chờ', shape: 'gate', at: [0, 3], small: true },
    { id: 'users', label: 'Người mua', shape: 'users', at: [0, 6.1], small: true },
  ],
  metricLabels: ['Vào ứng dụng', 'Xuống database', 'Ghế bán trùng'],
  legend: { request: 'hỏi', response: 'được', error: 'bị từ chối', write: 'ghi', other: 'chờ hoặc hoàn tiền' },
  steps: [
    {
      name: 'Ngày thường',
      title: 'Một ứng dụng, một database là đủ',
      text: [
        'Cả ngày có 100.000 lượt xem, chia ra chỉ hơn 1 request mỗi giây. Database gần như ngồi chơi.',
        'Đừng thêm gì vào lúc này. Hãy xem chuyện gì xảy ra khi mở bán.',
      ],
      nodes: { users: {}, app: {}, db: { load: 5 } },
      journeys: [read],
      gap: 0,
      metrics: [{ value: '1,2/giây' }, { value: '1,2/giây', tone: 'good' }, { value: '0' }],
    },
    {
      name: 'Mở bán',
      title: '10.000 người vào cùng một lúc',
      text: [
        'Sơ đồ ghế tự làm mới tạo ra 5.000 lượt đọc mỗi giây, cộng 1.000 lượt bấm giữ ghế. Database quá tải, ai cũng phải chờ.',
        'Tệ hơn, có ghế bị bán cho hai người. Bước sau sẽ thấy vì sao.',
      ],
      nodes: { users: {}, app: {}, db: { load: 100, bad: true } },
      journeys: times(8, read),
      gap: 210,
      metrics: [{ value: '6.000/giây', tone: 'bad' }, { value: '6.000/giây', tone: 'bad' }, { value: 'có', tone: 'bad' }],
    },
    {
      name: 'Bán trùng',
      title: 'Hai người cùng thấy ghế 10 còn trống',
      text: [
        'Hai request đọc ghế gần như cùng lúc và đều được trả lời là còn trống. Sau đó cả hai cùng ghi (chấm xanh dương), cả hai đều nhận vé.',
        'Lỗi nằm ở khoảng hở giữa lúc đọc và lúc ghi. Bọc transaction bên ngoài cũng không khép lại được.',
      ],
      nodes: { users: {}, app: {}, db: { note: 'ghế 10: hai đơn', bad: true } },
      journeys: [naiveHold, naiveHold],
      gap: 300,
      metrics: [{ value: '6.000/giây', tone: 'bad' }, { value: '6.000/giây', tone: 'bad' }, { value: 'có', tone: 'bad' }],
    },
    {
      name: 'Có điều kiện',
      title: 'Gộp kiểm tra và ghi vào một câu lệnh',
      text: [
        '`UPDATE` chỉ đổi ghế khi nó còn trống. Database xếp hai lệnh thành hàng: người đầu đổi được 1 dòng, người sau đổi 0 dòng và nhận 409 (chấm đỏ).',
        'Không còn bán trùng. Nhưng database vẫn quá tải.',
      ],
      nodes: { users: {}, app: {}, db: { note: 'ghế 10: một đơn' } },
      journeys: [won, lost],
      gap: 420,
      metrics: [{ value: '6.000/giây', tone: 'bad' }, { value: '6.000/giây', tone: 'bad' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Cache ghế',
      title: 'Sơ đồ ghế lấy từ Redis, cũ tối đa 1 giây',
      text: [
        '5.000 lượt xem dừng ở Redis. Database chỉ tính lại sơ đồ mỗi giây một lần.',
        'Còn 1.000 lượt giữ ghế thì không cache được, vì chúng phải hỏi đúng nơi quyết định. Database vẫn sát giới hạn.',
      ],
      nodes: { users: {}, app: {}, cache: { note: 'sơ đồ ghế' }, db: { load: 95, bad: true } },
      journeys: [readCached, readCached, lost, readCached, readCached, readCached, won],
      gap: 480,
      metrics: [{ value: '6.000/giây', tone: 'bad' }, { value: '1.001/giây', tone: 'bad' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Phòng chờ',
      title: 'Cho vào từng đợt vừa sức',
      text: [
        'Chỉ có 250 đơn thành công, nên phần lớn người vào chỉ tạo thêm tải. Phòng chờ giữ họ ở ngoài (chấm tím) và mỗi phút cho 200 người vào.',
        'Database rảnh trở lại. Cái giá là khách phải xếp hàng, và bạn có thêm một phần phải trông coi.',
      ],
      nodes: { users: {}, gate: { note: '200 người/phút' }, app: {}, cache: { note: 'sơ đồ ghế' }, db: { load: 5 } },
      journeys: [waiting, waiting, admittedRead, waiting, waiting, admittedHold, waiting, waiting, waiting],
      gap: 460,
      metrics: [{ value: '500/giây', tone: 'good' }, { value: 'khoảng 4/giây', tone: 'good' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Thanh toán',
      title: 'Giữ ghế 10 phút để khách trả tiền',
      text: [
        'Ghế chuyển sang `HELD` trước, rồi khách mới đi trả tiền. Cổng thanh toán báo về, ứng dụng đổi ghế thành `SOLD`.',
        'Quá 10 phút mà chưa trả thì người khác được lấy ghế, không cần chờ ai dọn dẹp.',
      ],
      nodes: { users: {}, gate: {}, app: {}, cache: {}, pay: {}, db: { note: 'HELD rồi SOLD' } },
      journeys: [
        [['users', 'gate', 'request'], ['gate', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'pay', 'request'], ['pay', 'app', 'response'], ['app', 'db', 'write'], ['db', 'app', 'response']],
      ],
      gap: 0,
      metrics: [{ value: '500/giây', tone: 'good' }, { value: 'khoảng 4/giây', tone: 'good' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Tiền về muộn',
      title: 'Khách trả tiền, nhưng ghế đã có người khác giữ',
      text: [
        'Báo thanh toán tới sau khi hết hạn giữ. Lệnh xác nhận không đổi đủ số ghế (chấm đỏ), nên hệ thống hoàn tiền (chấm tím).',
        'Cache và phòng chờ chỉ giảm tải. Ghế thuộc về ai luôn do một câu lệnh trong PostgreSQL quyết định.',
      ],
      nodes: { users: {}, gate: {}, app: {}, cache: {}, pay: { note: 'báo về trễ' }, db: { note: 'ghế có chủ mới' } },
      journeys: [[['pay', 'app', 'response'], ['app', 'db', 'write'], ['db', 'app', 'error'], ['app', 'pay', 'other']]],
      gap: 0,
      metrics: [{ value: '500/giây', tone: 'good' }, { value: 'khoảng 4/giây', tone: 'good' }, { value: '0', tone: 'good' }],
    },
  ],
};

export default simulation;
