import type { Leg, Simulation } from '../types.ts';

const acquire = (machine: string, granted: boolean): Leg[] => [[machine, 'lock', 'request'], ['lock', machine, granted ? 'response' : 'error']];
const acquireAndWrite = (machine: string): Leg[] => [...acquire(machine, true), [machine, 'store', 'write']];

/*
 * "Máy tin có khóa" đếm số máy nghĩ mình được chạy; "Lần ghi được nhận" đếm số chấm xanh dương mà kho chấp nhận.
 * Thời gian trên hình là tượng trưng, chỉ giữ đúng thứ tự trước sau.
 */
const simulation: Simulation = {
  title: 'Báo cáo doanh thu chạy trên ba máy',
  assumption: 'Giả định: tác vụ chạy lúc 23 giờ trên cả ba máy, khóa tự hết hạn sau 30 giây, máy A bị dừng 40 giây. Thời gian trên hình đã rút ngắn.',
  nodes: [
    { id: 'a', label: 'Máy A', shape: 'server', at: [0, -3.1], small: true },
    { id: 'lock', label: 'Redis giữ khóa', shape: 'lock', at: [-3.4, 0] },
    { id: 'b', label: 'Máy B', shape: 'server', at: [0, 0], small: true },
    { id: 'c', label: 'Máy C', shape: 'server', at: [0, 3.1], small: true },
    { id: 'store', label: 'Database', shape: 'database', at: [4.4, 0] },
  ],
  metricLabels: ['Máy tin có khóa', 'Lần ghi được nhận'],
  legend: { request: 'xin khóa', response: 'được', error: 'bị từ chối', write: 'ghi kết quả', other: 'ghi muộn' },
  steps: [
    {
      name: 'Cùng chạy',
      title: 'Đúng 23 giờ, cả ba máy cùng làm một việc',
      text: [
        'Tác vụ báo cáo được cài trên cả ba máy, nên tới giờ thì cả ba cùng ghi (chấm xanh dương). Ban tổ chức nhận ba báo cáo.',
        'Khóa trong ngôn ngữ lập trình không giúp được, vì nó chỉ có tác dụng bên trong một process.',
      ],
      nodes: { a: {}, b: {}, c: {}, store: { note: '3 báo cáo', bad: true } },
      journeys: [[['a', 'store', 'write']], [['b', 'store', 'write']], [['c', 'store', 'write']]],
      gap: 0,
      metrics: [{ value: 'chưa có khóa' }, { value: '3 lần', tone: 'bad' }],
    },
    {
      name: 'Khóa chung',
      title: 'Đặt khóa ở nơi cả ba máy cùng nhìn thấy',
      text: [
        'Ba máy cùng gọi `SET ... NX`. Redis chỉ cho máy đầu tiên (chấm xanh lục), hai máy còn lại bị từ chối (chấm đỏ) và thôi.',
      ],
      nodes: { a: { note: 'được chạy' }, b: {}, c: {}, lock: { note: 'khóa của A' }, store: { note: '1 báo cáo' } },
      journeys: [acquireAndWrite('a'), acquire('b', false), acquire('c', false)],
      gap: 0,
      starts: [0, 350, 700],
      metrics: [{ value: '1', tone: 'good' }, { value: '1 lần', tone: 'good' }],
    },
    {
      name: 'A chết',
      title: 'Máy giữ khóa chết thì không ai mở được nữa',
      text: [
        'A lấy khóa rồi chết trước khi làm xong. Khóa vẫn nằm trong Redis, nên B và C hỏi bao nhiêu lần cũng bị từ chối.',
        'Báo cáo tối nay không có, và các tối sau cũng vậy.',
      ],
      nodes: { a: { off: true }, b: {}, c: {}, lock: { note: 'kẹt khóa của A', bad: true }, store: { note: 'chưa có gì' } },
      journeys: [acquire('b', false), acquire('c', false), acquire('b', false), acquire('c', false)],
      gap: 900,
      metrics: [{ value: '0', tone: 'bad' }, { value: '0 lần', tone: 'bad' }],
    },
    {
      name: 'Tự hết hạn',
      title: 'Khóa có thời hạn, máy khác làm thay được',
      text: [
        'Thêm `PX 30000`: sau 30 giây Redis tự xóa khóa. Lần đầu B hỏi thì chưa được, lần sau khóa đã hết hạn nên B lấy được và làm nốt.',
      ],
      nodes: { a: { off: true }, b: { note: 'làm thay A' }, c: {}, lock: { note: 'hạn 30 giây' }, store: { note: '1 báo cáo' } },
      journeys: [acquire('b', false), acquireAndWrite('b')],
      gap: 3000,
      metrics: [{ value: '1', tone: 'good' }, { value: '1 lần', tone: 'good' }],
    },
    {
      name: 'A tỉnh lại',
      title: 'A không chết, chỉ bị dừng 40 giây',
      text: [
        'Trong lúc A đứng im, khóa hết hạn và B đã vào làm. A tỉnh lại, vẫn tin mình giữ khóa và ghi đè (chấm tím) lên kết quả của B.',
        'Thời hạn giúp không kẹt, nhưng mở ra đúng tình huống mà khóa sinh ra để ngăn.',
      ],
      nodes: { a: { note: 'dừng 40 giây', bad: true }, b: { note: 'đang giữ khóa' }, c: {}, lock: { note: 'khóa của B' }, store: { note: 'bị A ghi đè', bad: true } },
      journeys: [acquire('a', true), acquireAndWrite('b'), [['a', 'store', 'other']]],
      gap: 0,
      starts: [0, 2400, 5200],
      metrics: [{ value: '2', tone: 'bad' }, { value: '2 lần', tone: 'bad' }],
    },
    {
      name: 'Fencing',
      title: 'Nơi nhận ghi tự từ chối người đến muộn',
      text: [
        'Mỗi lần cấp khóa kèm một số tăng dần: A cầm số 33, B cầm số 34. Database nhớ số lớn nhất đã thấy.',
        'A tỉnh lại, ghi với số 33 và bị trả về (chấm đỏ). Vẫn có hai máy tin mình giữ khóa, nhưng dữ liệu không sai.',
      ],
      nodes: { a: { note: 'số 33' }, b: { note: 'số 34' }, c: {}, lock: { note: 'cấp số tăng dần' }, store: { note: 'đã thấy số 34' } },
      journeys: [acquire('a', true), acquireAndWrite('b'), [['a', 'store', 'other'], ['store', 'a', 'error']]],
      gap: 0,
      starts: [0, 2400, 5200],
      metrics: [{ value: '2' }, { value: '1 lần', tone: 'good' }],
    },
    {
      name: 'Bỏ khóa',
      title: 'Dữ liệu nằm trong database thì chưa cần khóa ngoài',
      text: [
        'Hai máy cùng bán ghế 10 bằng một câu `UPDATE` có điều kiện. Database nhận câu đầu, câu sau đổi được 0 dòng.',
        'Không thời hạn, không phụ thuộc đồng hồ, và đúng dù chạy từ bao nhiêu máy. Hãy thử cách này trước khi nghĩ tới distributed lock.',
      ],
      nodes: { a: {}, b: {}, c: {}, store: { note: 'ghế 10: đã bán' } },
      journeys: [[['b', 'store', 'write'], ['store', 'b', 'response']], [['a', 'store', 'write'], ['store', 'a', 'error']]],
      gap: 0,
      starts: [0, 500],
      metrics: [{ value: 'không cần khóa' }, { value: '1 lần', tone: 'good' }],
    },
  ],
};

export default simulation;
