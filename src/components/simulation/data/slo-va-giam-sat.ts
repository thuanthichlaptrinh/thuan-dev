import type { Leg, Simulation } from '../types.ts';

const good: Leg[] = [['users', 'lb', 'request'], ['lb', 'app', 'request'], ['app', 'lb', 'response'], ['lb', 'users', 'response']];
const failed: Leg[] = [['users', 'lb', 'request'], ['lb', 'app', 'request'], ['app', 'lb', 'error'], ['lb', 'users', 'error']];
const measuredAtApp: Leg[] = [['app', 'monitor', 'other']];
const measuredAtEdge: Leg[] = [['lb', 'monitor', 'other']];

/*
 * SLO 99,9% nên được phép lỗi 0,1%. Burn rate = tỉ lệ lỗi / 0,1%.
 *   lỗi 1,44%: thành công 98,56%, burn rate 14,4, ngân sách 30 ngày hết sau 720 giờ / 14,4 = 50 giờ
 *   lỗi 0,2%: thành công 99,8%, burn rate 2, hết sau 30 / 2 = 15 ngày
 */
const simulation: Simulation = {
  title: 'Khi nào nên gọi người trực dậy',
  assumption: 'Giả định: SLO 99,9% trong 30 ngày, sự cố làm 1,44% request đặt vé bị lỗi. Chấm trên hình là tượng trưng, không đúng tỉ lệ lỗi thật.',
  nodes: [
    { id: 'trace', label: 'Trace và log', shape: 'storage', at: [-3.4, -3.3], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, -3.3], small: true },
    { id: 'lb', label: 'Load balancer', shape: 'balancer', at: [0, 0], small: true },
    { id: 'monitor', label: 'Giám sát', shape: 'database', at: [3.4, 0], small: true },
    { id: 'users', label: 'Khách mua vé', shape: 'users', at: [0, 3.4], small: true },
    { id: 'oncall', label: 'Người trực', shape: 'client', at: [3.4, 3.4], small: true },
  ],
  metricLabels: ['Đặt vé thành công', 'Burn rate', 'Người trực'],
  legend: { request: 'đặt vé', response: 'thành công', error: 'lỗi hoặc chuông reo', write: 'dấu vết request', other: 'số đo' },
  steps: [
    {
      name: 'Báo nhầm',
      title: '2 giờ sáng: CPU cao, nhưng không ai bị ảnh hưởng',
      text: [
        'Hệ thống giám sát chỉ nhìn CPU. Lên 90% là chuông reo (chấm đỏ), dù mọi khách vẫn đặt được vé.',
        'Bị gọi dậy vô ích vài lần thì người ta sẽ bắt đầu lờ chuông đi.',
      ],
      nodes: { users: {}, lb: {}, app: { load: 90 }, monitor: { note: 'chỉ nhìn CPU' }, oncall: { note: 'bị gọi dậy', bad: true } },
      journeys: [good, good, [...measuredAtApp, ['monitor', 'oncall', 'error']]],
      gap: 900,
      metrics: [{ value: '100%', tone: 'good' }, { value: 'chưa đo' }, { value: 'mất ngủ vô ích', tone: 'bad' }],
    },
    {
      name: 'Im lặng',
      title: 'Tuần sau: khách bị lỗi mà biểu đồ vẫn xanh',
      text: [
        'Một phần lượt đặt vé trả về lỗi. CPU lại thấp, nên hệ thống giám sát thấy mọi thứ đều ổn và không gọi ai.',
        'Cả hai lần đều đo sai thứ: đo cái máy, trong khi khách quan tâm chuyện mua được vé hay không.',
      ],
      nodes: { users: { note: 'không mua được', bad: true }, lb: {}, app: { load: 35 }, monitor: { note: 'CPU ổn' }, oncall: {} },
      journeys: [failed, good, measuredAtApp, failed],
      gap: 900,
      metrics: [{ value: '98,56%', tone: 'bad' }, { value: 'chưa đo' }, { value: 'không hay biết', tone: 'bad' }],
    },
    {
      name: 'Đo từ ngoài',
      title: 'Đo thứ khách cảm thấy, ở chỗ gần khách nhất',
      text: [
        'Load balancer thấy mọi request, kể cả khi ứng dụng đã chết. Đếm ở đây: số lượt không lỗi chia cho tổng số lượt.',
        'Con số đó là SLI. Giờ sự cố đã hiện trên biểu đồ, nhưng vẫn phải có người mở ra xem.',
      ],
      nodes: { users: { note: 'không mua được', bad: true }, lb: { note: 'đếm lượt lỗi' }, app: {}, monitor: { note: 'thấy lỗi tăng' }, oncall: {} },
      journeys: [failed, good, measuredAtEdge, failed, measuredAtEdge],
      gap: 800,
      metrics: [{ value: '98,56%', tone: 'bad' }, { value: 'chưa đo' }, { value: 'phải tự đi xem', tone: 'bad' }],
    },
    {
      name: 'Burn rate',
      title: 'Hỏi: với tốc độ này, bao lâu nữa hết ngân sách?',
      text: [
        'SLO 99,9% cho phép lỗi 0,1%. Đang lỗi 1,44%, tức là tiêu ngân sách nhanh gấp 14,4 lần. Cứ thế thì 50 giờ là hết phần của cả tháng.',
        'Lần này chuông reo vì khách thật sự đang bị ảnh hưởng.',
      ],
      nodes: { users: { note: 'không mua được', bad: true }, lb: {}, app: {}, monitor: { note: 'vượt ngưỡng', bad: true }, oncall: { note: 'dậy là đúng' } },
      journeys: [failed, good, [...measuredAtEdge, ['monitor', 'oncall', 'error']], failed],
      gap: 800,
      metrics: [{ value: '98,56%', tone: 'bad' }, { value: '14,4', tone: 'bad' }, { value: 'gọi đúng lúc', tone: 'good' }],
    },
    {
      name: 'Tìm chỗ hỏng',
      title: 'Metric báo có chuyện, trace và log chỉ ra ở đâu',
      text: [
        'Ứng dụng để lại dấu vết của từng request (chấm xanh dương). Người trực lần theo một request lỗi để thấy nó hỏng ở đoạn nào, rồi đọc log đúng request đó để biết vì sao.',
      ],
      nodes: { users: {}, lb: {}, app: { note: 'lỗi ở đây', bad: true }, trace: { note: 'theo mã request' }, monitor: {}, oncall: { note: 'đang sửa' } },
      journeys: [failed, [['app', 'trace', 'write']], good, [['app', 'trace', 'write']], measuredAtEdge],
      gap: 800,
      metrics: [{ value: '98,56%', tone: 'bad' }, { value: '14,4', tone: 'bad' }, { value: 'biết sửa ở đâu', tone: 'good' }],
    },
    {
      name: 'Lỗi nhỏ',
      title: 'Lỗi 0,2% kéo dài: đáng sửa, nhưng để sáng mai',
      text: [
        'Burn rate chỉ là 2, ngân sách còn đủ cho 15 ngày. Hệ thống tạo một việc để xem trong giờ làm, không gọi ai dậy.',
        'CPU, đĩa hay một máy chết là thứ để tra cứu. Chuông chỉ nên reo theo điều khách cảm thấy.',
      ],
      nodes: { users: {}, lb: {}, app: {}, trace: {}, monitor: { note: 'ghi việc cần làm' }, oncall: { note: 'ngủ yên' } },
      journeys: [good, good, measuredAtEdge, failed, good],
      gap: 800,
      metrics: [{ value: '99,8%' }, { value: '2' }, { value: 'xem buổi sáng', tone: 'good' }],
    },
  ],
};

export default simulation;
