import type { Leg, Simulation } from '../types.ts';

type Worker = 'worker1' | 'worker2';
const book: Leg[] = [['client', 'app', 'request'], ['app', 'db', 'request'], ['db', 'app', 'response']];
const answer: Leg = ['app', 'client', 'response'];
const quick: Leg[] = [...book, ['app', 'queue', 'write'], answer];
const send = (worker: Worker): Leg[] => [['queue', worker, 'write'], [worker, 'mail', 'other']];
const done = (worker: Worker): Leg[] => [...send(worker), ['mail', worker, 'response'], [worker, 'queue', 'response']];

/*
 * Làm hết trong một request: 50 + 500 + 300 = 850 ms. Có hàng đợi: khách chỉ chờ bước ghi đơn, 50 ms.
 * Một worker gửi 1 / 0,3 ≈ 3,33 email/giây: 500 email hết 150 giây. Năm worker: 30 giây. Còn bốn worker: 37,5 giây.
 */
const simulation: Simulation = {
  title: 'Tách việc gửi vé ra khỏi việc đặt vé',
  assumption: 'Số liệu giả định: ghi đơn 50 ms, tạo file PDF 500 ms, gửi email 300 ms. Giờ mở bán có 500 đơn, mỗi worker gửi từng email một.',
  nodes: [
    { id: 'client', label: 'Khách', shape: 'client', at: [-3, 0], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [0, 3], small: true },
    { id: 'queue', label: 'Hàng đợi', shape: 'queue', at: [3, 0], small: true },
    { id: 'worker2', label: 'Worker 2 đến 5', shape: 'worker', at: [3, -3], small: true },
    { id: 'worker1', label: 'Worker 1', shape: 'worker', at: [6, 0], small: true },
    { id: 'mail', label: 'Dịch vụ email', shape: 'external', at: [6, -3], small: true },
    { id: 'dlq', label: 'Dead letter queue', shape: 'queue', at: [3, 3], small: true },
  ],
  metricLabels: ['Khách chờ', 'Hàng đợi hết sau', 'Email mỗi khách'],
  legend: { request: 'đặt vé', response: 'đã xong', write: 'message', other: 'gửi email', error: 'lỗi' },
  steps: [
    {
      name: 'Làm hết',
      title: 'Khách chờ cả những việc không cần chờ',
      text: [
        'Ứng dụng ghi đơn, tạo file PDF rồi gọi dịch vụ email, xong hết mới trả lời.',
        'Khách chỉ cần biết đã giữ được ghế chưa, việc đó mất 50 ms. Phần còn lại của 850 ms là chờ thừa.',
      ],
      nodes: { client: {}, app: {}, db: {}, mail: {} },
      journeys: Array.from({ length: 3 }, (): Leg[] => [...book, ['app', 'mail', 'other'], ['mail', 'app', 'response'], answer]),
      gap: 1500,
      metrics: [{ value: '850 ms', tone: 'bad' }, { value: 'chưa có' }, { value: '1' }],
    },
    {
      name: 'Email hỏng',
      title: 'Việc phụ hỏng, việc chính báo lỗi theo',
      text: [
        'Đơn đã ghi vào database, ghế đã bán. Nhưng dịch vụ email không trả lời, nên cả request báo lỗi (chấm đỏ).',
        'Khách tưởng đặt không được và bấm lại, trong khi ghế đã là của họ.',
      ],
      nodes: { client: { note: 'thấy lỗi', bad: true }, app: {}, db: { note: 'đơn đã ghi' }, mail: { off: true } },
      journeys: Array.from({ length: 3 }, (): Leg[] => [...book, ['app', 'mail', 'other'], ['mail', 'app', 'error'], ['app', 'client', 'error']]),
      gap: 1500,
      metrics: [{ value: 'báo lỗi', tone: 'bad' }, { value: 'chưa có' }, { value: '0', tone: 'bad' }],
    },
    {
      name: 'Hàng đợi',
      title: 'Ghi đơn xong là trả lời, email để làm sau',
      text: [
        'Ứng dụng gửi message "đơn 55 đã đặt" vào hàng đợi (chấm xanh dương) rồi trả lời khách ngay.',
        'Worker lấy message ra, tạo file và gửi email. Dịch vụ email có hỏng thì message nằm chờ, khách không bị ảnh hưởng.',
      ],
      nodes: { client: {}, app: {}, db: {}, queue: {}, worker1: {}, mail: {} },
      journeys: [quick, done('worker1'), quick, done('worker1')],
      gap: 0,
      starts: [0, 2880, 3600, 6480],
      metrics: [{ value: '50 ms', tone: 'good' }, { value: 'dưới 1 giây', tone: 'good' }, { value: '1' }],
    },
    {
      name: 'Mở bán',
      title: '500 đơn tới dồn dập, hàng đợi giữ hộ',
      text: [
        'Đơn vào nhanh hơn nhiều so với tốc độ gửi email. Message xếp hàng, không cái nào bị mất, và khách vẫn chỉ chờ 50 ms.',
        'Đổi lại, một worker cần 150 giây mới gửi hết. Người cuối nhận vé trễ hai phút rưỡi.',
      ],
      nodes: { client: { note: '500 đơn' }, app: {}, db: {}, queue: { note: 'đang dài ra', bad: true }, worker1: {}, mail: {} },
      journeys: [...Array.from({ length: 5 }, () => quick), done('worker1')],
      gap: 420,
      starts: [0, 420, 840, 1260, 1680, 2880],
      metrics: [{ value: '50 ms', tone: 'good' }, { value: '150 giây', tone: 'bad' }, { value: '1' }],
    },
    {
      name: 'Thêm worker',
      title: 'Năm worker cùng lấy việc từ một hàng đợi',
      text: [
        'Mỗi message chỉ giao cho một worker, nên thêm worker là chia được việc. Hàng đợi vơi nhanh gấp 5.',
        'Ứng dụng không phải sửa gì, nó không biết có bao nhiêu worker phía sau.',
      ],
      nodes: { client: {}, app: {}, db: {}, queue: { note: 'vơi dần' }, worker1: {}, worker2: {}, mail: {} },
      journeys: [quick, done('worker1'), done('worker2'), done('worker2'), done('worker1'), done('worker2')],
      gap: 0,
      starts: [0, 300, 700, 1300, 2300, 2700],
      metrics: [{ value: '50 ms', tone: 'good' }, { value: '30 giây', tone: 'good' }, { value: '1' }],
    },
    {
      name: 'Giao hai lần',
      title: 'Worker chết trước khi kịp báo xong',
      text: [
        'Worker 1 đã gửi email nhưng chết trước khi ack. Hàng đợi không biết việc đã xong nên giao lại cho worker khác, và khách nhận hai email.',
        'Trùng còn phát hiện được, mất thì không. Vì vậy worker phải chịu được message tới hai lần.',
      ],
      nodes: { client: {}, app: {}, db: {}, queue: { note: 'giao lại' }, worker1: { note: 'chết', off: true }, worker2: {}, mail: { note: 'gửi hai lần', bad: true } },
      journeys: [send('worker1'), done('worker2')],
      gap: 2400,
      metrics: [{ value: '50 ms', tone: 'good' }, { value: 'khoảng 38 giây' }, { value: '2', tone: 'bad' }],
    },
    {
      name: 'Message hỏng',
      title: 'Thử vài lần không được thì để riêng ra',
      text: [
        'Một message có dữ liệu sai làm worker lỗi lần nào cũng như lần nào (chấm đỏ). Không giới hạn thì nó lặp mãi.',
        'Sau 3 lần, nó được chuyển sang dead letter queue để người xem lại. Những đơn khác vẫn đi bình thường.',
      ],
      nodes: { client: {}, app: {}, db: {}, queue: {}, worker1: {}, worker2: {}, mail: {}, dlq: { note: 'cần người xem', bad: true } },
      journeys: [
        [['queue', 'worker1', 'write'], ['worker1', 'queue', 'error'], ['queue', 'worker1', 'write'], ['worker1', 'queue', 'error'], ['queue', 'worker1', 'write'], ['worker1', 'queue', 'error'], ['queue', 'dlq', 'error']],
        done('worker2'),
        done('worker2'),
      ],
      gap: 0,
      starts: [0, 500, 3300],
      metrics: [{ value: '50 ms', tone: 'good' }, { value: '30 giây', tone: 'good' }, { value: '1, đơn hỏng 0' }],
    },
  ],
};

export default simulation;
