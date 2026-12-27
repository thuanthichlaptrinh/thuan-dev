import type { Leg, Simulation } from '../types.ts';

const whoAmI: Leg[] = [['an', 'server', 'request'], ['server', 'session', 'request'], ['session', 'server', 'response']];
const guess: Leg[] = [['attacker', 'server', 'other'], ['server', 'attacker', 'error']];
const blocked: Leg[] = [['attacker', 'gate', 'other'], ['gate', 'attacker', 'error']];
const normal: Leg[] = [...whoAmI, ['server', 'db', 'request'], ['db', 'server', 'response'], ['server', 'an', 'response']];
const byToken: Leg[] = [['an', 'server', 'request'], ['server', 'db', 'request'], ['db', 'server', 'response'], ['server', 'an', 'response']];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Tính từ `assumption`: CPU = 10% cho request thường + 0,2 giây × số lượt đăng nhập mỗi giây.
 * - 20 lượt mỗi giây cần 400% CPU, máy chỉ có một nhân nên kẹt ở 100%.
 * - Cổng cho qua 1 lượt mỗi giây: 10% + 20% = 30%.
 */
const simulation: Simulation = {
  title: 'Hai câu hỏi, và người lạ gõ cửa',
  assumption: 'Số liệu giả định: máy chủ có một nhân CPU, request thường chiếm 10%, băm một mật khẩu mất 200 ms. Token có hạn 15 phút.',
  nodes: [
    { id: 'attacker', label: 'Người lạ', shape: 'client', at: [-6.7, 0] },
    { id: 'gate', label: 'Giới hạn tần suất', shape: 'gate', at: [-3.4, 0] },
    { id: 'session', label: 'Kho phiên', shape: 'cache', at: [0, -3.8] },
    { id: 'server', label: 'Máy chủ', shape: 'server', at: [0, 0] },
    { id: 'an', label: 'An', shape: 'client', at: [0, 3.5] },
    { id: 'db', label: 'Database', shape: 'database', at: [3.6, 0] },
  ],
  metricLabels: ['Đơn của Bình', 'CPU máy chủ', 'Hỏi kho phiên', 'Khóa tài khoản'],
  legend: { request: 'request của An', response: 'được phép', error: 'bị từ chối', write: 'hủy đơn', other: 'dò mật khẩu' },
  steps: [
    {
      name: 'Quên một câu',
      title: 'An đăng nhập đúng, và hủy được đơn của Bình',
      text: [
        'An gửi `DELETE /bookings/56`. Máy chủ hỏi kho phiên: đây là ai? Đúng là An, nên cho hủy (chấm xanh dương).',
        'Nó quên hỏi câu thứ hai: đơn 56 có phải của An không? Đăng nhập đúng chưa có nghĩa là được phép.',
      ],
      nodes: { session: {}, server: {}, an: { note: 'xin hủy đơn 56' }, db: { note: 'mất đơn của Bình', bad: true } },
      journeys: [[...whoAmI, ['server', 'db', 'write'], ['db', 'server', 'response'], ['server', 'an', 'response']]],
      gap: 0,
      metrics: [{ value: 'bị hủy', tone: 'bad' }, { value: '10%' }, { value: 'mỗi request' }, { value: 'hiệu lực ngay', tone: 'good' }],
    },
    {
      name: 'Hỏi của ai',
      title: 'Đưa chủ sở hữu vào ngay câu truy vấn',
      text: [
        'Thêm `AND user_id = 7` vào câu lệnh hủy, với số 7 lấy từ phiên của An. Không có dòng nào khớp nên An nhận 404.',
        'Điều kiện nằm trong câu truy vấn thì không có đường nào quên kiểm tra.',
      ],
      nodes: { session: {}, server: {}, an: { note: 'nhận 404' }, db: { note: '0 dòng khớp' } },
      journeys: [[...whoAmI, ['server', 'db', 'write'], ['db', 'server', 'error'], ['server', 'an', 'error']]],
      gap: 0,
      metrics: [{ value: 'còn nguyên', tone: 'good' }, { value: '10%' }, { value: 'mỗi request' }, { value: 'hiệu lực ngay', tone: 'good' }],
    },
    {
      name: 'Dò mật khẩu',
      title: 'Người lạ thử mật khẩu 20 lần mỗi giây',
      text: [
        'Mật khẩu được băm cố ý chậm, 200 ms một lần, để khó dò. Nhưng một nhân CPU cũng chỉ băm được 5 lần mỗi giây.',
        'Các lượt dò (chấm tím) chiếm hết CPU. An không làm gì sai mà cũng phải chờ.',
      ],
      nodes: { attacker: { note: 'thử liên tục' }, session: {}, server: { load: 100, bad: true }, an: { note: 'phải chờ' }, db: {} },
      journeys: [...times(10, guess), normal.slice(0, 1)],
      gap: 230,
      metrics: [{ value: 'còn nguyên', tone: 'good' }, { value: '100%', tone: 'bad' }, { value: 'mỗi request' }, { value: 'hiệu lực ngay', tone: 'good' }],
    },
    {
      name: 'Giới hạn',
      title: 'Chặn bớt trước khi tốn công băm',
      text: [
        'Mỗi giây chỉ một lượt đăng nhập được đi qua, các lượt khác bị trả về ngay (429). Đếm thì rẻ, băm mới tốn.',
        'Người lạ dò chậm đi 20 lần, CPU còn 30%, và An dùng bình thường trở lại.',
      ],
      nodes: { attacker: { note: 'bị trả về' }, gate: { note: '1 lượt mỗi giây' }, session: {}, server: { load: 30 }, an: {}, db: {} },
      journeys: [
        ...times(7, blocked),
        [
          ['attacker', 'gate', 'other'],
          ['gate', 'server', 'other'],
          ['server', 'gate', 'error'],
          ['gate', 'attacker', 'error'],
        ],
        normal,
      ],
      gap: 0,
      starts: [0, 350, 700, 1050, 1400, 1750, 2100, 2450, 500],
      metrics: [{ value: 'còn nguyên', tone: 'good' }, { value: '30%', tone: 'good' }, { value: 'mỗi request' }, { value: 'hiệu lực ngay', tone: 'good' }],
    },
    {
      name: 'Token có ký',
      title: 'Máy chủ tự kiểm tra, không phải hỏi kho phiên',
      text: [
        'An mang theo token có chữ ký và hạn 15 phút. Máy nào cũng tự xem chữ ký là biết token thật hay giả.',
        'Bớt được một lượt hỏi cho mỗi request, rất hợp khi có nhiều máy. Kho phiên chỉ cần tới khi xin token mới.',
      ],
      nodes: { session: { note: 'rảnh' }, server: { note: 'xem chữ ký' }, an: { note: 'mang token' }, db: {} },
      journeys: [byToken, byToken, byToken],
      gap: 1100,
      metrics: [{ value: 'còn nguyên', tone: 'good' }, { value: '10%' }, { value: '15 phút một lần', tone: 'good' }, { value: 'tối đa 15 phút', tone: 'bad' }],
    },
    {
      name: 'Khóa An lại',
      title: 'Khóa tài khoản, nhưng token cũ vẫn còn hạn',
      text: [
        'Lúc bị khóa, token trong tay An vẫn đúng chữ ký nên vẫn được phép. Tới khi hết hạn và xin token mới, kho phiên mới từ chối.',
        'Session thì khóa được ngay nhưng lượt nào cũng phải hỏi. Chọn cách nào là chọn cái giá nào.',
      ],
      nodes: { session: { note: 'An đã bị khóa' }, server: {}, an: { note: 'token còn hạn' }, db: {} },
      journeys: [
        byToken,
        [
          ['an', 'server', 'request'],
          ['server', 'session', 'request'],
          ['session', 'server', 'error'],
          ['server', 'an', 'error'],
        ],
      ],
      gap: 3300,
      metrics: [{ value: 'còn nguyên', tone: 'good' }, { value: '10%' }, { value: '15 phút một lần', tone: 'good' }, { value: 'tối đa 15 phút', tone: 'bad' }],
    },
  ],
};

export default simulation;
