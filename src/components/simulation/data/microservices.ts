import type { Leg, Simulation } from '../types.ts';

const inOneApp: Leg[] = [['users', 'mono', 'request'], ['mono', 'db', 'write'], ['db', 'mono', 'response'], ['mono', 'users', 'response']];
const acrossServices: Leg[] = [
  ['users', 'book', 'request'],
  ['book', 'db', 'write'],
  ['book', 'pay', 'request'],
  ['pay', 'paydb', 'write'],
  ['pay', 'book', 'response'],
  ['book', 'users', 'response'],
];

/*
 * Độ sẵn sàng của một lượt đặt vé = 0,999 mũ số dịch vụ phải trả lời ngay: 1 dịch vụ 99,9%, 2 dịch vụ 99,8%.
 * Gửi thông báo chạy sau nên không tính vào. "Dịch vụ phải nuôi" đếm số ứng dụng đang chạy.
 */
const simulation: Simulation = {
  title: 'Tách dần một hệ thống đặt vé',
  assumption: 'Giả định: mỗi dịch vụ sẵn sàng 99,9% và hỏng độc lập, chưa tính database. Một lượt đặt vé chỉ thành công khi mọi dịch vụ nó phải chờ đều sống.',
  nodes: [
    { id: 'pay', label: 'Thanh toán', shape: 'server', at: [0, -3.4], small: true },
    { id: 'paydb', label: 'DB thanh toán', shape: 'database', at: [3.4, -3.4], small: true },
    { id: 'notify', label: 'Thông báo', shape: 'worker', at: [-3.4, 0], small: true },
    { id: 'mono', label: 'Monolith', shape: 'server', at: [0, 0] },
    { id: 'book', label: 'Đặt vé', shape: 'server', at: [0, 0], small: true },
    { id: 'db', label: 'Database', shape: 'database', at: [3.4, 0], small: true },
    { id: 'users', label: 'Khách', shape: 'users', at: [0, 3.5], small: true },
  ],
  metricLabels: ['Phát hành', 'Đặt vé sẵn sàng', 'Dịch vụ phải nuôi'],
  legend: { request: 'gọi', response: 'trả lời', error: 'lỗi', write: 'ghi hoặc báo tin', other: 'nhả ghế' },
  steps: [
    {
      name: 'Một khối',
      title: 'Năm nhóm cùng sửa một ứng dụng',
      text: [
        'Một lượt đặt vé chỉ đi qua một ứng dụng và một database: nhanh, có transaction chung.',
        'Chỗ đau nằm ở con người. Nhóm thanh toán sửa một dòng cũng phải chờ kiểm thử lại toàn bộ và chờ lịch phát hành chung.',
      ],
      nodes: { users: {}, mono: { note: '5 nhóm cùng sửa', bad: true }, db: {} },
      journeys: [inOneApp, inOneApp, inOneApp],
      gap: 900,
      metrics: [{ value: 'chờ nhau', tone: 'bad' }, { value: '99,9%', tone: 'good' }, { value: '1', tone: 'good' }],
    },
    {
      name: 'Chia module',
      title: 'Vẽ ranh giới bên trong trước, chưa cần mạng',
      text: [
        'Đường đi của request không đổi chút nào. Khác ở bên trong: mỗi module có bảng riêng và chỉ gọi nhau qua interface.',
        'Các nhóm bớt giẫm chân nhau. Vẽ sai ranh giới thì sửa trong vài ngày, vì chưa có dữ liệu nào phải chuyển đi.',
      ],
      nodes: { users: {}, mono: { note: 'chia module' }, db: { note: 'bảng theo module' } },
      journeys: [inOneApp, inOneApp, inOneApp],
      gap: 900,
      metrics: [{ value: 'chung một lịch' }, { value: '99,9%', tone: 'good' }, { value: '1', tone: 'good' }],
    },
    {
      name: 'Tách một phần',
      title: 'Tách phần ít ràng buộc nhất: gửi thông báo',
      text: [
        'Monolith trả lời khách trước, rồi mới báo cho dịch vụ thông báo (chấm xanh dương). Dịch vụ này chết thì vé vẫn bán bình thường.',
        'Nhóm thông báo giờ tự phát hành được. Đổi lại, có thêm một dịch vụ phải theo dõi.',
      ],
      nodes: { users: {}, mono: {}, db: {}, notify: { note: 'chạy sau' } },
      journeys: [[...inOneApp, ['mono', 'notify', 'write']], [...inOneApp, ['mono', 'notify', 'write']]],
      gap: 1700,
      metrics: [{ value: 'riêng 1 phần', tone: 'good' }, { value: '99,9%', tone: 'good' }, { value: '2' }],
    },
    {
      name: 'Hai dịch vụ',
      title: 'Mỗi dịch vụ một database, gọi nhau qua mạng',
      text: [
        'Thanh toán có database riêng và phát hành riêng. Nhưng một lượt đặt vé giờ phải chờ cả hai dịch vụ cùng sống: 99,9% × 99,9% còn 99,8%.',
        'Chuỗi năm dịch vụ thì chỉ còn khoảng 99,5%.',
      ],
      nodes: { users: {}, book: {}, db: { note: 'chỉ đơn và ghế' }, pay: {}, paydb: {}, notify: {} },
      journeys: [[...acrossServices, ['book', 'notify', 'write']], acrossServices],
      gap: 2600,
      metrics: [{ value: 'từng nhóm', tone: 'good' }, { value: '99,8%', tone: 'bad' }, { value: '3', tone: 'bad' }],
    },
    {
      name: 'Hỏng một nửa',
      title: 'Thanh toán chết, không còn rollback chung',
      text: [
        'Ghế đã giữ ở database này, tiền nằm ở database kia. Gọi thanh toán không được (chấm đỏ), dịch vụ đặt vé phải tự nhả ghế (chấm tím).',
        'Trước đây một transaction lo việc này. Giờ bạn phải tự viết timeout, thử lại và bước bù trừ.',
      ],
      nodes: { users: {}, book: {}, db: { note: 'ghế phải nhả' }, pay: { off: true }, paydb: { off: true }, notify: {} },
      journeys: [
        [['users', 'book', 'request'], ['book', 'db', 'write'], ['book', 'pay', 'request'], ['pay', 'book', 'error'], ['book', 'db', 'other'], ['book', 'users', 'error']],
      ],
      gap: 0,
      metrics: [{ value: 'từng nhóm', tone: 'good' }, { value: 'đang hỏng', tone: 'bad' }, { value: '3', tone: 'bad' }],
    },
    {
      name: 'Vừa đủ',
      title: 'Chỉ tách khi có lý do rõ ràng',
      text: [
        'Với một nhóm nhỏ, monolith chia module cộng một phần đã tách thường là điểm dừng hợp lý.',
        'Tách tiếp khi các nhóm thật sự phải chờ nhau và ranh giới đã rõ. Ứng dụng chậm hay cần thêm máy thì không phải là lý do để tách.',
      ],
      nodes: { users: {}, mono: { note: 'chia module' }, db: {}, notify: { note: 'đã tách' } },
      journeys: [[...inOneApp, ['mono', 'notify', 'write']], [...inOneApp, ['mono', 'notify', 'write']]],
      gap: 1700,
      metrics: [{ value: 'riêng 1 phần', tone: 'good' }, { value: '99,9%', tone: 'good' }, { value: '2' }],
    },
  ],
};

export default simulation;
