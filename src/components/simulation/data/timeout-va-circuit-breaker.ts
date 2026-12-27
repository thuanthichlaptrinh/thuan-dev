import type { Leg, Simulation } from '../types.ts';

const view: Leg[] = [['users', 'app', 'other'], ['app', 'db', 'other'], ['db', 'app', 'response'], ['app', 'users', 'response']];
const pay: Leg[] = [['users', 'app', 'request'], ['app', 'pay', 'request'], ['pay', 'app', 'response'], ['app', 'users', 'response']];
const askPay: Leg[] = [['users', 'app', 'request'], ['app', 'pay', 'request']];
const giveUp: Leg[] = [['app', 'users', 'error']];
const refused: Leg[] = [['users', 'app', 'request'], ['app', 'users', 'error']];
const later: Leg[] = [['users', 'app', 'request'], ['app', 'db', 'write'], ['db', 'app', 'response'], ['app', 'users', 'response']];

/*
 * Thread bận = 100 request/giây × thời gian mỗi lời gọi:
 * 100 × 0,05 = 5; treo 30 giây cần 3.000, vượt quá 200 nên cạn sau 200 / 100 = 2 giây; timeout 1 giây cần 100.
 * Mạch ngắt thì không chờ ai, gần như 0.
 */
const simulation: Simulation = {
  title: 'Cổng thanh toán treo, ứng dụng sập theo',
  assumption: 'Số liệu giả định: ứng dụng có 200 thread, nhận 100 request thanh toán mỗi giây. Cổng thanh toán bình thường trả lời trong 50 ms, khi treo thì 30 giây.',
  nodes: [
    { id: 'db', label: 'Database', shape: 'database', at: [-3.6, 0] },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0] },
    { id: 'users', label: 'Khách', shape: 'users', at: [0, 3.6] },
    { id: 'pay', label: 'Cổng thanh toán', shape: 'external', at: [3.6, 0] },
  ],
  metricLabels: ['Thread đang bận', 'Khách thanh toán', 'Khách xem sự kiện'],
  legend: { request: 'thanh toán', other: 'xem sự kiện', response: 'thành công', error: 'báo lỗi', write: 'giữ ghế, trả sau' },
  steps: [
    {
      name: 'Bình thường',
      title: 'Hai loại việc dùng chung một nhóm thread',
      text: [
        'Khách thanh toán (chấm vàng) và khách xem sự kiện (chấm tím) đều đi qua ứng dụng.',
        'Mỗi lời gọi thanh toán chỉ giữ thread 50 ms, nên trung bình có 5 trong 200 thread đang bận.',
      ],
      nodes: { users: {}, app: {}, db: {}, pay: {} },
      journeys: [pay, view, pay, view, pay, view],
      gap: 620,
      metrics: [{ value: '5/200', tone: 'good' }, { value: 'xong ngay', tone: 'good' }, { value: 'bình thường', tone: 'good' }],
    },
    {
      name: 'Cổng treo',
      title: 'Cổng thanh toán chậm, trang xem sự kiện cũng chết',
      text: [
        'Chấm vàng đi vào cổng thanh toán rồi không thấy ra. Mỗi thread đứng chờ 30 giây, và 200 thread cạn chỉ sau 2 giây.',
        'Database vẫn khỏe, nhưng người xem sự kiện cũng bị từ chối vì không còn thread nào.',
      ],
      nodes: { users: {}, app: { note: 'cạn thread', bad: true }, db: { note: 'vẫn khỏe' }, pay: { note: 'đang treo', bad: true } },
      journeys: [askPay, askPay, askPay, askPay, [['users', 'app', 'other'], ['app', 'users', 'error']], [['users', 'app', 'other'], ['app', 'users', 'error']], [['users', 'app', 'other'], ['app', 'users', 'error']]],
      gap: 380,
      metrics: [{ value: '200/200', tone: 'bad' }, { value: 'chờ 30 giây', tone: 'bad' }, { value: 'không vào được', tone: 'bad' }],
    },
    {
      name: 'Timeout',
      title: 'Chờ tối đa 1 giây rồi thôi',
      text: [
        'Lời gọi thanh toán quá 1 giây thì bỏ, trả thread lại và báo lỗi. Một nửa số thread luôn rảnh nên trang xem sự kiện sống lại.',
        'Nhưng khách nào thanh toán cũng phải chờ đủ 1 giây để nhận cùng một lỗi.',
      ],
      nodes: { users: {}, app: { note: 'timeout 1 giây' }, db: {}, pay: { note: 'đang treo', bad: true } },
      journeys: [askPay, giveUp, view, askPay, giveUp, view, askPay, giveUp, view],
      gap: 0,
      starts: [0, 2440, 300, 900, 3340, 1500, 1800, 4240, 2700],
      metrics: [{ value: '100/200' }, { value: 'lỗi sau 1 giây', tone: 'bad' }, { value: 'bình thường', tone: 'good' }],
    },
    {
      name: 'Ngắt mạch',
      title: 'Lỗi liên tiếp 3 lần thì ngừng gọi',
      text: [
        'Circuit breaker ngắt. Request thanh toán bị từ chối ngay tại ứng dụng, không đi ra mạng nữa.',
        'Thread không phải chờ ai, và cổng thanh toán có thời gian nghỉ để hồi phục.',
      ],
      nodes: { users: {}, app: { note: 'mạch: ngắt' }, db: {}, pay: { note: 'được nghỉ', bad: true } },
      journeys: [refused, view, refused, refused, view, refused, refused],
      gap: 460,
      metrics: [{ value: 'gần 0/200', tone: 'good' }, { value: 'lỗi ngay' }, { value: 'bình thường', tone: 'good' }],
    },
    {
      name: 'Dự phòng',
      title: 'Không gọi được thì vẫn có câu trả lời tử tế',
      text: [
        'Thay vì báo lỗi, ứng dụng giữ ghế trong database (chấm xanh dương) và mời khách thanh toán lại sau.',
        'Fallback là quyết định của nghiệp vụ: giữ ghế thì được, còn coi như đã trả tiền thì không.',
      ],
      nodes: { users: {}, app: { note: 'mạch: ngắt' }, db: { note: 'giữ ghế' }, pay: { note: 'được nghỉ', bad: true } },
      journeys: [later, view, later, view, later, view],
      gap: 620,
      metrics: [{ value: 'gần 0/200', tone: 'good' }, { value: 'được giữ ghế', tone: 'good' }, { value: 'bình thường', tone: 'good' }],
    },
    {
      name: 'Thử lại',
      title: 'Cho một lời gọi đi thử, thành công thì đóng mạch',
      text: [
        'Sau một lúc, mạch cho đúng một request đi thử. Nó quay về thành công, nên những request sau được đi như cũ.',
        'Nếu lần thử vẫn lỗi thì ngắt tiếp. Cổng vừa hồi phục không bị dồn cả đám đông vào cùng lúc.',
      ],
      nodes: { users: {}, app: { note: 'mạch: thử rồi đóng' }, db: {}, pay: { note: 'đã hồi phục' } },
      journeys: [pay, pay, view, pay, pay, view],
      gap: 0,
      starts: [0, 3400, 3700, 4000, 4600, 5000],
      metrics: [{ value: '5/200', tone: 'good' }, { value: 'xong ngay', tone: 'good' }, { value: 'bình thường', tone: 'good' }],
    },
  ],
};

export default simulation;
