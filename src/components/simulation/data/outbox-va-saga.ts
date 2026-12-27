import type { Leg, Simulation } from '../types.ts';

/*
 * Theo dõi đúng một đơn (đơn 55) nên các chỉ số là trạng thái, không phải số đo.
 * Bước 1 đến 5 là outbox, bước 6 và 7 là saga: ứng dụng đóng vai điều phối.
 */
const relaySend: Leg[] = [['relay', 'db', 'request'], ['db', 'relay', 'response'], ['relay', 'queue', 'write'], ['queue', 'mail', 'write']];
const holdSeat: Leg[] = [['app', 'db', 'write'], ['db', 'app', 'response']];
const charge: Leg[] = [['app', 'pay', 'write'], ['pay', 'app', 'response']];
const issue: Leg[] = [['app', 'ticket', 'write'], ['ticket', 'app', 'error']];

const simulation: Simulation = {
  title: 'Đơn 55: ghi một nơi, báo cho nhiều nơi',
  assumption: 'Giả định: vé giá 500.000 đồng. Đặt vé gồm ba việc: giữ ghế ở database, trừ tiền ở dịch vụ thanh toán, phát vé ở dịch vụ vé.',
  nodes: [
    { id: 'mail', label: 'Gửi email', shape: 'worker', at: [-3.3, -3.3], small: true },
    { id: 'queue', label: 'Hàng đợi', shape: 'queue', at: [0, -3.3], small: true },
    { id: 'relay', label: 'Relay', shape: 'worker', at: [3.4, -3.3], small: true },
    { id: 'pay', label: 'Thanh toán', shape: 'external', at: [-3.3, 0], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [3.4, 0], small: true },
    { id: 'ticket', label: 'Phát vé', shape: 'external', at: [0, 3.3], small: true },
  ],
  metricLabels: ['Đơn 55', 'Khách nhận được'],
  legend: { request: 'đọc', response: 'xong', error: 'thất bại', write: 'ghi hoặc gửi đi', other: 'bù trừ' },
  steps: [
    {
      name: 'Chết giữa',
      title: 'Ghi đơn xong, chết trước khi gửi message',
      text: [
        'Ứng dụng commit đơn 55 vào database rồi chết. Nó chưa kịp báo cho hàng đợi, nên không có chấm nào đi về phía email.',
        'Đơn có thật nhưng khách không nhận được vé, và không nơi nào báo lỗi.',
      ],
      nodes: { app: { note: 'chết ở đây', bad: true }, db: { note: 'có đơn 55' }, queue: { note: 'không có gì' }, mail: {} },
      journeys: [[['app', 'db', 'write'], ['db', 'app', 'response']]],
      gap: 0,
      metrics: [{ value: 'đã ghi' }, { value: 'không có email', tone: 'bad' }],
    },
    {
      name: 'Đảo thứ tự',
      title: 'Gửi message trước thì sai theo kiểu khác',
      text: [
        'Lần này message đi trước, email tới tay khách. Sau đó database từ chối ghi (chấm đỏ) và rollback.',
        'Khách cầm email cho một đơn không tồn tại. Ghi vào hai nơi thì luôn có khe hở ở giữa, đảo thứ tự chỉ đổi loại lỗi.',
      ],
      nodes: { app: {}, db: { note: 'rollback', bad: true }, queue: {}, mail: { note: 'đã gửi mất rồi' } },
      journeys: [[['app', 'queue', 'write'], ['queue', 'mail', 'write']], [['app', 'db', 'write'], ['db', 'app', 'error']]],
      gap: 0,
      starts: [0, 1600],
      metrics: [{ value: 'không có', tone: 'bad' }, { value: 'email sai', tone: 'bad' }],
    },
    {
      name: 'Outbox',
      title: 'Chỉ ghi một nơi: đơn và message cùng transaction',
      text: [
        'Ứng dụng ghi đơn và dòng "cần gửi email" vào cùng database, trong một transaction. Hoặc có cả hai, hoặc không có gì.',
        'Giờ ứng dụng chết lúc nào cũng được: việc cần làm đã nằm an toàn trong bảng `outbox`.',
      ],
      nodes: { app: {}, db: { note: 'đơn và outbox' } },
      journeys: [[['app', 'db', 'write'], ['db', 'app', 'response']]],
      gap: 0,
      metrics: [{ value: 'đã ghi', tone: 'good' }, { value: 'chưa có email' }],
    },
    {
      name: 'Relay',
      title: 'Một tiến trình riêng đưa message ra ngoài',
      text: [
        'Relay đọc các dòng chưa gửi, đẩy vào hàng đợi, rồi quay lại đánh dấu `published_at`.',
        'Hàng đợi đang hỏng thì relay thử lại sau. Cái giá là thêm một tiến trình phải vận hành, và email tới trễ một chút.',
      ],
      nodes: { app: {}, db: { note: 'đơn và outbox' }, relay: {}, queue: {}, mail: {} },
      journeys: [[['app', 'db', 'write']], relaySend, [['relay', 'db', 'write']]],
      gap: 0,
      starts: [0, 900, 3300],
      metrics: [{ value: 'đã ghi', tone: 'good' }, { value: '1 email', tone: 'good' }],
    },
    {
      name: 'Gửi trùng',
      title: 'Relay chết trước khi đánh dấu, nên gửi lại',
      text: [
        'Relay gửi xong thì chết, chưa kịp ghi "đã gửi". Khởi động lại, nó thấy dòng cũ và gửi lần nữa.',
        'Outbox bảo đảm message không mất, không bảo đảm chỉ tới một lần. Nơi gửi email phải nhớ đơn 55 đã xử lý và bỏ qua lần sau.',
      ],
      nodes: { app: {}, db: { note: 'chưa đánh dấu' }, relay: { note: 'chạy lại', bad: true }, queue: { note: 'có 2 message' }, mail: { note: 'bỏ qua lần hai' } },
      journeys: [relaySend, relaySend],
      gap: 3600,
      metrics: [{ value: 'đã ghi', tone: 'good' }, { value: '1 email', tone: 'good' }],
    },
    {
      name: 'Bị từ chối',
      title: 'Trừ tiền rồi, bước cuối lại thất bại',
      text: [
        'Outbox lo việc báo tin. Nhưng nơi khác còn có thể từ chối: ghế đã giữ, tiền đã trừ, rồi dịch vụ vé báo lỗi (chấm đỏ).',
        'Ba việc nằm ở ba hệ thống nên không có lệnh rollback chung nào cho tất cả.',
      ],
      nodes: { app: { note: 'điều phối' }, db: { note: 'ghế đang giữ' }, pay: { note: 'đã trừ tiền' }, ticket: { note: 'lỗi', bad: true } },
      journeys: [holdSeat, charge, issue],
      gap: 1500,
      metrics: [{ value: 'dở dang', tone: 'bad' }, { value: 'mất 500.000 đ', tone: 'bad' }],
    },
    {
      name: 'Bù trừ',
      title: 'Saga: hoàn tác từng bước, theo thứ tự ngược lại',
      text: [
        'Ứng dụng chạy các bước bù trừ (chấm tím): hoàn tiền trước, nhả ghế sau.',
        'Mọi thứ về trạng thái đúng mà không cần transaction chung. Đổi lại, có lúc khách thấy đơn dở dang, và bước hoàn tiền cũng phải thử lại tới khi được.',
      ],
      nodes: { app: { note: 'điều phối' }, db: { note: 'ghế được nhả' }, pay: { note: 'đã hoàn tiền' }, ticket: { note: 'lỗi', bad: true } },
      journeys: [issue, [['app', 'pay', 'other'], ['pay', 'app', 'response']], [['app', 'db', 'other'], ['db', 'app', 'response']]],
      gap: 1700,
      metrics: [{ value: 'đã hủy', tone: 'good' }, { value: 'hoàn đủ tiền', tone: 'good' }],
    },
  ],
};

export default simulation;
