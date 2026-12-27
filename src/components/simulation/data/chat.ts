import type { Leg, Simulation } from '../types.ts';

const send: Leg[] = [['an', 'g1', 'request'], ['g1', 'chat', 'request'], ['chat', 'db', 'write'], ['db', 'chat', 'response']];
const ack: Leg[] = [['chat', 'g1', 'response'], ['g1', 'an', 'response']];
const deliver: Leg[] = [['chat', 'bus', 'other'], ['bus', 'g2', 'other'], ['g2', 'binh', 'other']];

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * một máy giữ 50.000 kết nối; 10 máy × 50.000 = 500.000; một máy chết còn 9 × 50.000 = 450.000.
 */
const simulation: Simulation = {
  title: 'Một tin nhắn từ An tới Bình',
  assumption: 'Số liệu giả định: 500.000 người đang mở ứng dụng, mỗi máy kết nối giữ được 50.000 kết nối. Hình chỉ vẽ 2 trong số 10 máy.',
  nodes: [
    { id: 'db', label: 'PostgreSQL', shape: 'database', at: [-3, 0], small: true },
    { id: 'bus', label: 'Redis Pub/Sub', shape: 'queue', at: [0, -3], small: true },
    { id: 'chat', label: 'Dịch vụ chat', shape: 'server', at: [0, 0], small: true },
    { id: 'g1', label: 'Máy 1', shape: 'gate', at: [0, 3], small: true },
    { id: 'g2', label: 'Máy 2', shape: 'gate', at: [3, 0], small: true },
    { id: 'an', label: 'An', shape: 'client', at: [0, 6], small: true },
    { id: 'binh', label: 'Bình', shape: 'client', at: [6, 0], small: true },
  ],
  metricLabels: ['Giữ được kết nối', 'Bình thấy tin', 'Tin bị mất', 'Tin bị trùng'],
  legend: { request: 'gửi hoặc hỏi', response: 'xác nhận, trả tin', error: 'không tới nơi', write: 'lưu', other: 'đẩy cho Bình' },
  steps: [
    {
      name: 'Một máy',
      title: 'Cả hai cùng nối vào một máy',
      text: [
        'Tin của An được lưu vào database rồi mới báo "đã gửi" (chấm xanh lục). Máy 1 giữ luôn kết nối của Bình nên đẩy tin sang ngay.',
        'Mọi thứ đơn giản, nhưng một máy chỉ giữ được 50.000 người trong số 500.000.',
      ],
      nodes: { an: {}, binh: {}, g1: { note: 'đã đầy', bad: true }, chat: {}, db: {} },
      journeys: [[...send, ...ack], [['g1', 'binh', 'other']]],
      gap: 0,
      starts: [0, 3600],
      metrics: [{ value: '50.000 người', tone: 'bad' }, { value: 'ngay', tone: 'good' }, { value: '0' }, { value: '0' }],
    },
    {
      name: 'Nhiều máy',
      title: 'Mười máy, và không ai biết Bình ở đâu',
      text: [
        'Giờ đủ chỗ cho 500.000 người. Nhưng Bình lại nối vào máy 2, còn tin quay về máy 1.',
        'Máy 1 không có kết nối nào tới Bình, nên tin dừng ở đó (chấm đỏ). Tin đã lưu, chỉ là Bình không thấy.',
      ],
      nodes: { an: {}, binh: {}, g1: { note: 'không có Bình', bad: true }, g2: { note: 'đang giữ Bình' }, chat: {}, db: {} },
      journeys: [send, ack, [['chat', 'g1', 'error']]],
      gap: 0,
      starts: [0, 2880, 3300],
      metrics: [{ value: '500.000 người', tone: 'good' }, { value: 'không', tone: 'bad' }, { value: '0' }, { value: '0' }],
    },
    {
      name: 'Pub/Sub',
      title: 'Phát vào kênh của Bình, máy nào giữ Bình thì nhận',
      text: [
        'Khi Bình kết nối, máy 2 đăng ký kênh `user:2`. Dịch vụ chat chỉ cần phát vào kênh đó, Redis chuyển tới đúng máy (chấm tím).',
        'Không cần sổ ghi ai đang ở máy nào.',
      ],
      nodes: { an: {}, binh: {}, g1: {}, g2: { note: 'nghe user:2' }, chat: {}, db: {}, bus: {} },
      journeys: [send, ack, deliver],
      gap: 0,
      starts: [0, 2880, 3000],
      metrics: [{ value: '500.000 người', tone: 'good' }, { value: 'ngay', tone: 'good' }, { value: '0', tone: 'good' }, { value: '0' }],
    },
    {
      name: 'Bình rớt mạng',
      title: 'Không ai nghe thì tin trôi mất khỏi Pub/Sub',
      text: [
        'Bình vào thang máy. Redis Pub/Sub không lưu lại gì, nên tin 105 tới máy 2 rồi biến mất (chấm đỏ).',
        'An vẫn thấy "đã gửi", và điều đó đúng: tin đã nằm trong database trước khi được phát đi.',
      ],
      nodes: { an: {}, binh: { off: true }, g1: {}, g2: { note: 'mất Bình' }, chat: {}, db: { note: 'có tin 105' }, bus: {} },
      journeys: [send, ack, [['chat', 'bus', 'other'], ['bus', 'g2', 'other'], ['g2', 'binh', 'error']]],
      gap: 0,
      starts: [0, 2880, 3000],
      metrics: [{ value: '500.000 người', tone: 'good' }, { value: 'chưa' }, { value: '0, còn bản lưu', tone: 'good' }, { value: '0' }],
    },
    {
      name: 'Lấy bù',
      title: 'Bình nối lại và hỏi "có gì sau số 101?"',
      text: [
        'Tin trong một cuộc trò chuyện được đánh số liền nhau. Bình nhớ số cuối đã nhận, nên chỉ cần hỏi phần còn thiếu và nhận đủ 102 đến 105.',
        'Server không phải nhớ ai đã nhận gì.',
      ],
      nodes: { an: {}, binh: { note: 'đã có tới 101' }, g1: {}, g2: {}, chat: {}, db: { note: 'có 102 đến 105' }, bus: {} },
      journeys: [
        [['binh', 'g2', 'request'], ['g2', 'chat', 'request'], ['chat', 'db', 'request'], ['db', 'chat', 'response']],
        ...[0, 1, 2, 3].map((): Leg[] => [['chat', 'g2', 'response'], ['g2', 'binh', 'response']]),
      ],
      gap: 0,
      starts: [0, 2880, 3080, 3280, 3480],
      metrics: [{ value: '500.000 người', tone: 'good' }, { value: 'đủ 4 tin', tone: 'good' }, { value: '0', tone: 'good' }, { value: '0' }],
    },
    {
      name: 'Gửi lại',
      title: 'An gửi hai lần, Bình chỉ thấy một tin',
      text: [
        'Xác nhận bị rớt giữa đường (chấm đỏ), nên ứng dụng của An gửi lại với cùng `clientMsgId`.',
        'Ràng buộc `UNIQUE` chặn dòng thứ hai. Server trả lại số 105 đã cấp lần trước, và không phát thêm lần nào nữa.',
      ],
      nodes: { an: { note: 'gửi lại' }, binh: {}, g1: {}, g2: {}, chat: {}, db: { note: 'vẫn một dòng' }, bus: {} },
      journeys: [send, [['chat', 'g1', 'response'], ['g1', 'an', 'error']], deliver, send, ack],
      gap: 0,
      starts: [0, 2880, 3000, 5400, 8280],
      metrics: [{ value: '500.000 người', tone: 'good' }, { value: 'một lần', tone: 'good' }, { value: '0', tone: 'good' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Máy 2 chết',
      title: 'Bình sang máy khác, không mất tin nào',
      text: [
        '50.000 người của máy 2 phải nối lại, mỗi người chờ một khoảng ngẫu nhiên để không dồn cùng lúc. Bình vào máy 1 rồi lấy bù như cũ.',
        'Máy kết nối và Redis chỉ giúp nhanh. Bản chính nằm trong database nên hỏng phần nào cũng lấy lại được.',
      ],
      nodes: { an: {}, binh: { note: 'nối lại' }, g1: {}, g2: { off: true }, chat: {}, db: { note: 'bản chính' }, bus: {} },
      journeys: [[['binh', 'g1', 'request'], ['g1', 'chat', 'request'], ['chat', 'db', 'request'], ['db', 'chat', 'response'], ['chat', 'g1', 'response'], ['g1', 'binh', 'response']]],
      gap: 0,
      metrics: [{ value: '450.000 người', tone: 'bad' }, { value: 'sau khi nối lại' }, { value: '0', tone: 'good' }, { value: '0', tone: 'good' }],
    },
  ],
};

export default simulation;
