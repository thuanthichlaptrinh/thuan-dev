import type { Leg, Simulation } from '../types.ts';

const webhook: Leg[] = [['psp', 'app', 'response'], ['app', 'db', 'write']];
const ticket: Leg[] = [['db', 'queue', 'other']];

/*
 * Mô phỏng theo dõi một đơn duy nhất nên các chỉ số là trạng thái, không phải số đo.
 */
const simulation: Simulation = {
  title: 'Trả 1.000.000 đồng cho đơn 55, đúng một lần',
  assumption: 'Giả định: theo dõi một đơn vé 1.000.000 đồng, cổng thanh toán là dịch vụ của công ty khác và nhận ra mã giao dịch bạn gửi kèm.',
  nodes: [
    { id: 'queue', label: 'Hàng đợi gửi vé', shape: 'queue', at: [-3.7, -3], small: true },
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [0, -3], small: true },
    { id: 'app', label: 'Thanh toán', shape: 'server', at: [0, 0], small: true },
    { id: 'job', label: 'Đối soát', shape: 'worker', at: [3.1, -3], small: true },
    { id: 'psp', label: 'Cổng thanh toán', shape: 'external', at: [3.1, 0], small: true },
    { id: 'user', label: 'Khách', shape: 'client', at: [0, 3], small: true },
  ],
  metricLabels: ['Khách bị trừ', 'Database ghi', 'Vé của khách'],
  legend: { request: 'yêu cầu', response: 'trả lời, báo kết quả', error: 'mất hoặc bị chặn', write: 'ghi, trả tiền', other: 'việc gửi vé' },
  steps: [
    {
      name: 'Gọi rồi ghi',
      title: 'Cách viết đầu tiên: có kết quả mới ghi lại',
      text: [
        'Ứng dụng gọi cổng thanh toán, khách trả tiền ở trang bên đó, cổng báo về rồi ứng dụng mới ghi vào database.',
        'Chạy thử thì luôn đúng. Hãy xem khi có thứ hỏng ở giữa.',
      ],
      nodes: { user: {}, app: {}, psp: {}, db: {}, queue: {} },
      journeys: [[['user', 'app', 'request'], ['app', 'psp', 'request'], ['psp', 'app', 'response'], ['app', 'user', 'response'], ['user', 'psp', 'write'], ...webhook, ...ticket]],
      gap: 0,
      metrics: [{ value: '1 lần' }, { value: 'đã trả tiền' }, { value: 'đã gửi' }],
    },
    {
      name: 'Chết ở giữa',
      title: 'Tiền đã trừ, còn bạn không có dấu vết nào',
      text: [
        'Ứng dụng chết sau khi khách trả tiền. Cổng thanh toán báo về nhưng không ai nghe (chấm đỏ).',
        'Khởi động lại, database trống trơn. Bạn không biết là có một giao dịch cần đi tìm, và khách mất tiền mà không có vé.',
      ],
      nodes: { user: {}, app: { off: true }, psp: { note: 'đã trừ tiền' }, db: { note: 'không có gì', bad: true }, queue: {} },
      journeys: [[['user', 'psp', 'write'], ['psp', 'app', 'error']]],
      gap: 0,
      metrics: [{ value: '1 lần' }, { value: 'không có gì', tone: 'bad' }, { value: 'không có', tone: 'bad' }],
    },
    {
      name: 'Ghi trước',
      title: 'Lưu PENDING xong mới gọi ra ngoài',
      text: [
        'Giao dịch 901 được ghi vào database trước mọi thứ khác (chấm xanh dương), rồi mới gọi cổng thanh toán.',
        'Từ đây ứng dụng chết lúc nào cũng còn một dòng `PENDING` nhắc rằng có việc chưa xong.',
      ],
      nodes: { user: {}, app: {}, psp: {}, db: { note: '901: PENDING' }, queue: {} },
      journeys: [[['user', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'psp', 'request'], ['psp', 'app', 'response'], ['app', 'user', 'response']]],
      gap: 0,
      metrics: [{ value: 'chưa' }, { value: 'PENDING', tone: 'good' }, { value: 'chờ kết quả' }],
    },
    {
      name: 'Bấm hai lần',
      title: 'Lần bấm thứ hai bị database chặn lại',
      text: [
        'Khách sốt ruột bấm thêm lần nữa, hoặc mở tab thứ hai. Mỗi đơn chỉ được có một giao dịch đang chờ, nên lần ghi sau bị từ chối (chấm đỏ).',
        'Khách nhận lại đúng giao dịch 901 thay vì một lần trừ tiền mới.',
      ],
      nodes: { user: { note: 'bấm hai lần' }, app: {}, psp: {}, db: { note: '901: PENDING' }, queue: {} },
      journeys: [
        [['user', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'psp', 'request']],
        [['user', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'error'], ['app', 'user', 'response']],
      ],
      gap: 420,
      metrics: [{ value: 'chưa' }, { value: 'một dòng', tone: 'good' }, { value: 'chờ kết quả' }],
    },
    {
      name: 'Timeout',
      title: 'Không có trả lời nghĩa là chưa biết',
      text: [
        'Lời gọi hoặc tin báo bị rớt giữa đường (chấm đỏ). Tiền có thể đã trừ, có thể chưa.',
        'Giữ nguyên `PENDING`. Vội đánh dấu thất bại rồi mời khách trả lại chính là cách trừ tiền hai lần.',
      ],
      nodes: { user: {}, app: { note: 'không đoán' }, psp: {}, db: { note: '901: PENDING' }, queue: {} },
      journeys: [[['user', 'psp', 'write'], ['psp', 'app', 'error']]],
      gap: 0,
      metrics: [{ value: 'chưa biết', tone: 'bad' }, { value: 'PENDING' }, { value: 'chờ kết quả' }],
    },
    {
      name: 'Đối soát',
      title: 'Không đợi được thì tự đi hỏi',
      text: [
        'Vài phút một lần, một worker tìm các dòng `PENDING` quá lâu và hỏi cổng thanh toán: giao dịch 901 thế nào?',
        'Có câu trả lời chắc chắn mới ghi `SUCCEEDED`, và việc gửi vé được đẩy vào hàng đợi (chấm tím).',
      ],
      nodes: { user: {}, app: {}, psp: { note: '901: thành công' }, db: { note: '901: SUCCEEDED' }, job: {}, queue: { note: 'gửi vé' } },
      journeys: [[['db', 'job', 'request'], ['job', 'psp', 'request'], ['psp', 'job', 'response'], ['job', 'db', 'write'], ...ticket]],
      gap: 0,
      metrics: [{ value: '1 lần', tone: 'good' }, { value: 'SUCCEEDED', tone: 'good' }, { value: 'đã gửi', tone: 'good' }],
    },
    {
      name: 'Báo trùng',
      title: 'Kết quả tới từ hai đường, chỉ được tính một lần',
      text: [
        'Tin báo muộn cũng tới, lại còn tới ba lần. `UPDATE` chỉ đổi dòng còn `PENDING`, nên các lần sau đổi 0 dòng (chấm đỏ) và không có vé thứ hai.',
        'Hỏng một đường vẫn còn đường kia, còn database giữ cho kết quả chỉ được ghi một lần.',
      ],
      nodes: { user: {}, app: {}, psp: { note: 'báo ba lần' }, db: { note: '901: SUCCEEDED' }, job: {}, queue: { note: 'vẫn một vé' } },
      journeys: [0, 1, 2].map((): Leg[] => [...webhook, ['db', 'app', 'error'], ['app', 'psp', 'response']]),
      gap: 1100,
      metrics: [{ value: '1 lần', tone: 'good' }, { value: 'SUCCEEDED', tone: 'good' }, { value: 'một vé', tone: 'good' }],
    },
  ],
};

export default simulation;
