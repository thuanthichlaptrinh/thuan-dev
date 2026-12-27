import type { Leg, Simulation } from '../types.ts';

const dns: Leg[] = [['client', 'dns', 'request'], ['dns', 'client', 'response']];
const handshake: Leg[] = [['client', 'server', 'other'], ['server', 'client', 'other']];
const get: Leg[] = [['client', 'server', 'request'], ['server', 'client', 'response']];
const near: Leg[] = [['client', 'edge', 'request'], ['edge', 'client', 'response']];

/*
 * Tính từ `assumption`: chờ ở mạng = số vòng × 100 ms (hoặc 10 ms tới điểm gần); tổng = chờ ở mạng + máy chủ làm việc.
 * Bốn bước đầu cộng dồn. Trong bài, ví dụ 320 ms đã biết sẵn địa chỉ IP nên ít hơn một vòng DNS.
 */
const simulation: Simulation = {
  title: 'Mở https://ve.example/api/events',
  assumption: 'Số liệu giả định: mỗi vòng đi về mất 100 ms, tới điểm gần người dùng mất 10 ms. Máy chủ xử lý trong 20 ms, dùng TLS 1.3.',
  nodes: [
    { id: 'client', label: 'Trình duyệt', shape: 'client', at: [0, 0] },
    { id: 'dns', label: 'DNS', shape: 'external', at: [0, -3.9] },
    { id: 'server', label: 'Máy chủ', shape: 'server', at: [5.2, 0] },
    { id: 'edge', label: 'Điểm gần', shape: 'cdn', at: [0, 3.5] },
  ],
  metricLabels: ['Số vòng đi về', 'Chờ ở mạng', 'Máy chủ làm việc', 'Người dùng chờ'],
  legend: { request: 'hỏi', response: 'trả lời', other: 'bắt tay' },
  steps: [
    {
      name: 'Tìm địa chỉ',
      title: 'Hỏi DNS: ve.example nằm ở đâu?',
      text: [
        'Trình duyệt chỉ biết tên miền, chưa biết địa chỉ IP. Nó phải hỏi DNS và chờ trả lời.',
        'Một lần gửi đi rồi chờ về như vậy là một vòng. Chưa làm được gì mà đã mất 100 ms.',
      ],
      nodes: { client: {}, dns: { note: 'tên thành IP' }, server: {} },
      journeys: [dns],
      gap: 0,
      metrics: [{ value: '1' }, { value: '100 ms' }, { value: '0 ms' }, { value: '100 ms' }],
    },
    {
      name: 'TCP',
      title: 'Mở kết nối: thêm một vòng',
      text: [
        'Có địa chỉ rồi, trình duyệt xin mở kết nối TCP và chờ máy chủ đồng ý (chấm tím).',
        'Máy chủ gần như không phải làm gì. Thời gian mất hết vào đường đi.',
      ],
      nodes: { client: { note: 'đã có IP' }, server: {} },
      journeys: [handshake],
      gap: 0,
      metrics: [{ value: '2' }, { value: '200 ms' }, { value: '0 ms' }, { value: '200 ms' }],
    },
    {
      name: 'TLS',
      title: 'Thỏa thuận khóa mã hóa: thêm một vòng nữa',
      text: [
        'Hai bên xác minh máy chủ và thống nhất khóa, để người ở giữa không đọc hay sửa được.',
        'TLS 1.3 mất một vòng, TLS 1.2 mất hai. Vẫn chưa có byte dữ liệu nào về sự kiện.',
      ],
      nodes: { client: { note: 'đã nối' }, server: { note: 'đưa chứng chỉ' } },
      journeys: [handshake],
      gap: 0,
      metrics: [{ value: '3' }, { value: '300 ms' }, { value: '0 ms' }, { value: '300 ms' }],
    },
    {
      name: 'Gửi request',
      title: 'Máy chủ chỉ làm 20 ms trong tổng số 420 ms',
      text: [
        'Lúc này request mới được gửi. Hình chạy lại cả bốn vòng: DNS, TCP, TLS, rồi tới `GET /api/events`.',
        'Log máy chủ ghi 20 ms nên trông rất nhanh. Người dùng thì chờ 420 ms, gần hết là ở mạng.',
      ],
      nodes: { client: { note: 'chờ 420 ms', bad: true }, dns: {}, server: { note: 'xử lý 20 ms' } },
      journeys: [[...dns, ...handshake, ...handshake, ...get]],
      gap: 0,
      metrics: [{ value: '4', tone: 'bad' }, { value: '400 ms', tone: 'bad' }, { value: '20 ms' }, { value: '420 ms', tone: 'bad' }],
    },
    {
      name: 'Giữ kết nối',
      title: 'Request thứ hai dùng lại kết nối cũ',
      text: [
        'Không phải hỏi DNS hay bắt tay lại, mỗi request chỉ còn đúng một vòng (keep-alive).',
        'Máy chủ không nhanh hơn chút nào, mà người dùng chờ ít đi 300 ms. Đổi lại, máy chủ tốn bộ nhớ cho mỗi kết nối đang mở.',
      ],
      nodes: { client: { note: 'kết nối còn mở' }, server: { note: 'xử lý 20 ms' } },
      journeys: [get, get, get],
      gap: 1440,
      metrics: [{ value: '1', tone: 'good' }, { value: '100 ms' }, { value: '20 ms' }, { value: '120 ms', tone: 'good' }],
    },
    {
      name: 'Lại gần hơn',
      title: 'Rút ngắn chính vòng đi về',
      text: [
        'Một vòng 100 ms là do khoảng cách, máy mạnh hơn cũng không rút ngắn được. Đặt bản sao ở điểm gần người dùng thì mỗi vòng còn 10 ms.',
        'Muốn trang nhanh, có hai hướng: bớt số vòng, hoặc làm mỗi vòng ngắn lại.',
      ],
      nodes: { client: {}, edge: { note: 'có bản sao' }, server: { note: 'không phải làm' } },
      journeys: [near, near, near, near],
      gap: 1440,
      metrics: [{ value: '1', tone: 'good' }, { value: '10 ms', tone: 'good' }, { value: '0 ms' }, { value: '10 ms', tone: 'good' }],
    },
  ],
};

export default simulation;
