import type { Leg, Simulation } from '../types.ts';

/** Một request đi tới một kho rồi quay về. */
const visit = (store: string, end: Leg[2] = 'response'): Leg[] => [
  ['users', 'app', 'request'],
  ['app', store, 'request'],
  [store, 'app', end],
  ['app', 'users', end],
];
const order: Leg[] = [['users', 'app', 'request'], ['app', 'pg', 'write'], ['pg', 'app', 'response'], ['app', 'users', 'response']];
const copy: Leg[] = [['pg', 'sync', 'other'], ['sync', 'es', 'other']];

/*
 * CPU của PostgreSQL = tổng phần của các việc nó đang nhận:
 * đơn và ghế 20%, tra phiên đăng nhập 30%, tìm kiếm theo chữ 45%. Cả ba: 95%. Bỏ phiên: 65%. Bỏ thêm tìm kiếm: 20%.
 * Số kho đếm các nơi có lưu dữ liệu, không tính bộ đồng bộ.
 */
const simulation: Simulation = {
  title: 'Mỗi kho một việc, một nơi giữ bản gốc',
  assumption: 'Giả định: trên PostgreSQL, đơn và ghế tốn 20% CPU, tra phiên đăng nhập 30%, tìm kiếm theo chữ 45%. Số kho không tính bộ đồng bộ.',
  nodes: [
    { id: 'es', label: 'Elasticsearch', shape: 'storage', at: [0, -3.4], small: true },
    { id: 'redis', label: 'Redis', shape: 'cache', at: [-3.4, 0], small: true },
    { id: 'sync', label: 'Bộ đồng bộ', shape: 'worker', at: [3.4, -3.4], small: true },
    { id: 'app', label: 'Ứng dụng', shape: 'server', at: [0, 0], small: true },
    { id: 'users', label: 'Người dùng', shape: 'users', at: [0, 3.4], small: true },
    { id: 'pg', label: 'PostgreSQL', shape: 'database', at: [3.4, 0], small: true },
  ],
  metricLabels: ['Số kho phải lo', 'PostgreSQL gánh', 'Kết quả tìm kiếm', 'Đặt vé'],
  legend: { request: 'hỏi', response: 'trả lời', write: 'ghi', other: 'chép sang kho khác', error: 'cũ hoặc lỗi' },
  steps: [
    {
      name: 'Một kho',
      title: 'Bắt đầu bằng một database quan hệ',
      text: [
        'Đơn và ghế có quan hệ chặt và phải đúng, nên nằm trong PostgreSQL. Database giữ luật giúp bạn: khóa ngoại, unique, transaction.',
        'Một kho, một chỗ để sao lưu và theo dõi. Nhiều hệ thống dừng ở đây là đủ.',
      ],
      nodes: { users: {}, app: {}, pg: { load: 20 } },
      journeys: [order, order, order],
      gap: 900,
      metrics: [{ value: '1' }, { value: '1 việc' }, { value: 'chưa có' }, { value: 'bình thường' }],
    },
    {
      name: 'Thêm việc',
      title: 'Phiên đăng nhập và tìm kiếm cũng dồn vào một chỗ',
      text: [
        'Request nào cũng phải tra phiên, còn tìm theo chữ thì mỗi lượt đều nặng. Hai việc này cộng lại tốn 75% CPU.',
        'PostgreSQL làm được cả ba. Nhưng việc quan trọng nhất là đặt vé giờ phải xếp hàng cùng các việc kia.',
      ],
      nodes: { users: {}, app: {}, pg: { load: 95, bad: true } },
      journeys: [visit('pg'), order, visit('pg'), visit('pg'), visit('pg'), visit('pg'), order, visit('pg')],
      gap: 360,
      metrics: [{ value: '1' }, { value: '3 việc', tone: 'bad' }, { value: 'bản mới' }, { value: 'phải chờ', tone: 'bad' }],
    },
    {
      name: 'Tách phiên',
      title: 'Phiên chỉ cần lấy theo khóa, đưa sang Redis',
      text: [
        'Tra phiên luôn là một câu: có mã phiên, lấy thông tin. Kho key-value sinh ra để làm đúng việc đó.',
        'CPU của PostgreSQL giảm từ 95% còn 65%. Đổi lại có thêm một kho phải vận hành, và Redis không trả lời được câu hỏi phức tạp.',
      ],
      nodes: { users: {}, app: {}, redis: { note: 'phiên' }, pg: { load: 65 } },
      journeys: [visit('redis'), order, visit('redis'), visit('pg'), visit('redis'), visit('pg')],
      gap: 520,
      metrics: [{ value: '2' }, { value: '2 việc' }, { value: 'bản mới' }, { value: 'bình thường' }],
    },
    {
      name: 'Tách tìm kiếm',
      title: 'Tìm theo chữ đi sang một kho chuyên tìm kiếm',
      text: [
        'Elasticsearch giữ một bản sao tên và mô tả sự kiện, xếp sẵn để tìm. Bộ đồng bộ chép thay đổi từ PostgreSQL sang (chấm tím).',
        'PostgreSQL trở lại 20% CPU, chỉ còn lo đơn và ghế. Mỗi kho làm đúng kiểu đọc ghi mà nó giỏi.',
      ],
      nodes: { users: {}, app: {}, redis: { note: 'phiên' }, es: { note: 'tìm kiếm' }, sync: {}, pg: { load: 20 } },
      journeys: [visit('es'), order, visit('redis'), copy, visit('es'), visit('redis')],
      gap: 560,
      metrics: [{ value: '3' }, { value: '1 việc', tone: 'good' }, { value: 'bản mới' }, { value: 'bình thường', tone: 'good' }],
    },
    {
      name: 'Bản sao trễ',
      title: 'Đổi tên sự kiện, tìm kiếm vẫn ra tên cũ',
      text: [
        'Tên mới ghi vào PostgreSQL trước. Trong lúc bộ đồng bộ chưa chép xong, người tìm kiếm vẫn nhận tên cũ (chấm đỏ).',
        'Có nhiều kho là có lúc chúng lệch nhau. Với tìm kiếm thì chấp nhận được, với ghế và tiền thì không.',
      ],
      nodes: { users: {}, app: {}, es: { note: 'tên cũ', bad: true }, sync: { note: 'đang chép' }, pg: { note: 'tên mới' } },
      journeys: [[['app', 'pg', 'write']], visit('es', 'error'), visit('es', 'error'), copy, visit('es')],
      gap: 0,
      starts: [0, 500, 1500, 4300, 5400],
      metrics: [{ value: '3' }, { value: '1 việc' }, { value: 'bản cũ', tone: 'bad' }, { value: 'bình thường' }],
    },
    {
      name: 'Kho phụ chết',
      title: 'Mất kho tìm kiếm, việc bán vé vẫn chạy',
      text: [
        'Elasticsearch hỏng nên tìm kiếm báo lỗi. Đơn và ghế không bị ảnh hưởng, vì bản gốc chỉ nằm ở PostgreSQL.',
        'Dựng lại kho tìm kiếm bằng cách chép lại từ bản gốc. Trước khi thêm kho nào, hãy trả lời được: bản nào là bản gốc?',
      ],
      nodes: { users: {}, app: {}, redis: { note: 'phiên' }, es: { note: 'đã chết', off: true }, sync: { note: 'chờ chép lại' }, pg: { note: 'bản gốc' } },
      journeys: [order, visit('es', 'error'), order, visit('redis'), order],
      gap: 760,
      metrics: [{ value: '3, hỏng 1', tone: 'bad' }, { value: '1 việc' }, { value: 'lỗi', tone: 'bad' }, { value: 'bình thường', tone: 'good' }],
    },
  ],
};

export default simulation;
