import type { Leg, Simulation } from '../types.ts';

const accept: Leg[] = [['src', 'api', 'request'], ['api', 'db', 'write'], ['db', 'api', 'response'], ['api', 'src', 'response']];
const campaign: Leg[] = [['q2', 'worker', 'other'], ['worker', 'out', 'other']];
const urgent: Leg[] = [['api', 'q1', 'request'], ['q1', 'worker', 'request'], ['worker', 'out', 'request']];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * chiến dịch dùng hết tốc độ: 2.000.000 / 500 = 4.000 giây = 67 phút;
 * chỉ dùng 400 email/giây: 2.000.000 / 400 = 5.000 giây = 83 phút, chừa 100 email/giây cho hàng gấp.
 */
const simulation: Simulation = {
  title: 'Mã đăng nhập và một chiến dịch 2 triệu email',
  assumption: 'Số liệu giả định: nhà cung cấp trả lời sau 1 giây và nhận tối đa 500 email mỗi giây, chiến dịch gửi cho 2 triệu người.',
  nodes: [
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [-3, 0], small: true },
    { id: 'q1', label: 'Hàng gấp', shape: 'queue', at: [0, -3], small: true },
    { id: 'api', label: 'Thông báo', shape: 'server', at: [0, 0], small: true },
    { id: 'worker', label: 'Worker', shape: 'worker', at: [3, -3], small: true },
    { id: 'q2', label: 'Hàng thường', shape: 'queue', at: [3, 0], small: true },
    { id: 'src', label: 'Dịch vụ gọi', shape: 'server', at: [0, 3], small: true },
    { id: 'out', label: 'Nhà cung cấp', shape: 'external', at: [6, -3], small: true },
  ],
  metricLabels: ['Bên gọi chờ', 'Mã đăng nhập tới', 'Chiến dịch xong', 'Tin bị mất'],
  legend: { request: 'tin giao dịch', response: 'trả lời', error: 'lỗi, không trả lời', write: 'lưu', other: 'tin quảng bá' },
  steps: [
    {
      name: 'Gửi thẳng',
      title: 'Nhận yêu cầu rồi gọi nhà cung cấp ngay',
      text: [
        'Dịch vụ gọi xin gửi một mã đăng nhập. Hệ thống gọi nhà cung cấp email và chờ họ trả lời, nên bên gọi cũng phải chờ theo.',
        'Lúc mọi thứ êm đẹp thì chấp nhận được.',
      ],
      nodes: { src: {}, api: {}, out: {} },
      journeys: times(2, [['src', 'api', 'request'], ['api', 'out', 'request'], ['out', 'api', 'response'], ['api', 'src', 'response']]),
      gap: 1500,
      metrics: [{ value: '1 giây' }, { value: 'sau 1 giây', tone: 'good' }, { value: 'chưa có' }, { value: '0' }],
    },
    {
      name: 'Bên kia chết',
      title: 'Nhà cung cấp hỏng, tin mất theo',
      text: [
        'Nhà cung cấp ngừng trả lời. Tin không gửi được mà cũng không được cất ở đâu, nên mất luôn (chấm đỏ).',
        'Lỗi còn lan ngược về bên gọi: một email hỏng có thể làm hỏng cả việc đặt vé.',
      ],
      nodes: { src: { note: 'bị lỗi theo', bad: true }, api: {}, out: { off: true } },
      journeys: times(3, [['src', 'api', 'request'], ['api', 'out', 'request'], ['out', 'api', 'error'], ['api', 'src', 'error']]),
      gap: 900,
      metrics: [{ value: 'tới khi timeout', tone: 'bad' }, { value: 'không tới', tone: 'bad' }, { value: 'chưa có' }, { value: 'có', tone: 'bad' }],
    },
    {
      name: 'Nhận rồi gửi',
      title: 'Cất vào hàng đợi, trả lời ngay, gửi sau',
      text: [
        'Hệ thống lưu tin, bỏ vào hàng đợi rồi trả `202`. Worker lấy ra gửi dần. Nhà cung cấp chết thì tin nằm chờ, không mất.',
        'Cái giá: bên gọi chỉ biết "đã nhận", không biết ngay tin có tới hay không.',
      ],
      nodes: { src: {}, api: {}, db: { note: 'lịch sử gửi' }, q2: { note: 'hàng duy nhất' }, worker: {}, out: {} },
      journeys: [accept, [['api', 'q2', 'request'], ['q2', 'worker', 'request'], ['worker', 'out', 'request'], ['out', 'worker', 'response']]],
      gap: 2160,
      metrics: [{ value: 'gần như không', tone: 'good' }, { value: 'sau 1 giây', tone: 'good' }, { value: 'chưa có' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Chiến dịch',
      title: '2 triệu email đứng trước một mã đăng nhập',
      text: [
        'Nhà cung cấp chỉ nhận 500 email mỗi giây, nên chiến dịch (chấm tím) chiếm hàng đợi suốt 67 phút.',
        'Mã đăng nhập (chấm vàng) vào sau cùng. Khi nó tới nơi thì đã hết hạn từ lâu.',
      ],
      nodes: { src: {}, api: {}, db: {}, q2: { note: '2 triệu tin', bad: true }, worker: {}, out: { note: '500 email/giây' } },
      journeys: [...times(13, campaign), [['src', 'api', 'request'], ['api', 'q2', 'request']], [['q2', 'worker', 'request'], ['worker', 'out', 'request']]],
      gap: 0,
      starts: [...Array.from({ length: 13 }, (_, i) => i * 300), 300, 4100],
      metrics: [{ value: 'gần như không', tone: 'good' }, { value: 'sau 67 phút', tone: 'bad' }, { value: '67 phút' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Tách hàng',
      title: 'Hàng gấp đi riêng, có phần tốc độ để dành',
      text: [
        'Tin giao dịch vào hàng gấp. Quảng bá chỉ được dùng 400 trong 500 email mỗi giây, 100 còn lại luôn chờ sẵn cho hàng gấp.',
        'Chiến dịch chậm thêm 16 phút, và không ai thấy phiền vì điều đó.',
      ],
      nodes: { src: {}, api: {}, db: {}, q1: { note: 'mã đăng nhập' }, q2: { note: '2 triệu tin' }, worker: {}, out: { note: '500 email/giây' } },
      journeys: [...times(9, campaign), [['src', 'api', 'request'], ...urgent], [['src', 'api', 'request'], ...urgent]],
      gap: 0,
      starts: [...Array.from({ length: 9 }, (_, i) => i * 480), 200, 2300],
      metrics: [{ value: 'gần như không', tone: 'good' }, { value: 'sau 1 giây', tone: 'good' }, { value: '83 phút' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Timeout',
      title: 'Gửi rồi mà không biết đã tới hay chưa',
      text: [
        'Câu trả lời bị rớt (chấm đỏ). Worker gửi lại với cùng một khóa, nhà cung cấp nhận ra và không gửi email thứ hai.',
        'Bên kia không hỗ trợ khóa thì phải chọn: tin giao dịch thà trùng còn hơn mất, tin quảng bá thì ngược lại.',
      ],
      nodes: { src: {}, api: {}, db: { note: 'đánh dấu SENT' }, q1: { note: 'mã đăng nhập' }, q2: {}, worker: { note: 'gửi lại' }, out: { note: 'nhận ra khóa cũ' } },
      journeys: [[['q1', 'worker', 'request'], ['worker', 'out', 'request'], ['out', 'worker', 'error']], [['worker', 'out', 'request'], ['out', 'worker', 'response']]],
      gap: 0,
      starts: [0, 3000],
      metrics: [{ value: 'gần như không', tone: 'good' }, { value: 'chỉ một lần', tone: 'good' }, { value: '83 phút' }, { value: '0', tone: 'good' }],
    },
  ],
};

export default simulation;
