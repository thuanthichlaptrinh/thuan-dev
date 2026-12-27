import type { Leg, Simulation } from '../types.ts';

const ask = (who: string): Leg => [who, 'db', 'request'];
const seen = (who: string): Leg => ['db', who, 'response'];
const save = (who: string): Leg => [who, 'db', 'write'];
const refused = (who: string): Leg => ['db', who, 'error'];
const lock = (who: string): Leg => [who, 'db', 'other'];

/*
 * Các chỉ số là phép đếm trên hai khách trong mỗi bước:
 * số đơn chứa ghế 10, số người bị khóa chặn, số người đã đọc hoặc giữ ghế rồi mới bị từ chối lúc ghi.
 */
const simulation: Simulation = {
  title: 'Hai khách cùng đặt ghế 10',
  assumption: 'Hai khách bấm đặt gần như cùng lúc, mỗi người chạy trong một transaction. Các con số đếm trên hai người này.',
  nodes: [
    { id: 'db', label: 'Database', shape: 'database', at: [0, 0] },
    { id: 'a', label: 'Khách A', shape: 'client', at: [0, 3.7] },
    { id: 'b', label: 'Khách B', shape: 'client', at: [3.7, 0] },
  ],
  metricLabels: ['Đơn cho ghế 10', 'Người phải chờ', 'Làm rồi phải bỏ'],
  legend: { request: 'đọc ghế', response: 'trả lời được', write: 'ghi', other: 'xin khóa', error: 'bị từ chối' },
  steps: [
    {
      name: 'Bán trùng',
      title: 'Cả hai cùng đọc trước khi ai kịp ghi',
      text: [
        'A và B lần lượt hỏi ghế 10 (chấm vàng) và cùng nhận câu trả lời "còn trống". Sau đó cả hai cùng ghi (chấm xanh dương).',
        'Hai transaction đều thành công, và ghế 10 có hai chủ. Lỗi nằm ở khoảng trống giữa đọc và ghi.',
      ],
      nodes: { a: { note: 'có vé ghế 10' }, b: { note: 'có vé ghế 10' }, db: { note: 'bán 2 lần', bad: true } },
      journeys: [
        [ask('a'), seen('a'), save('a'), seen('a')],
        [ask('b'), seen('b'), save('b'), seen('b')],
      ],
      gap: 420,
      metrics: [{ value: '2', tone: 'bad' }, { value: '0' }, { value: '0' }],
    },
    {
      name: 'Khóa trước',
      title: 'Người đến sau dừng ngay ở câu đọc',
      text: [
        'Đọc bằng `SELECT ... FOR UPDATE` là vừa đọc vừa giữ dòng đó (chấm tím). B xin khóa nhưng chưa được trả lời, phải đứng chờ tới khi A commit.',
        'Lúc đó B đọc được `SOLD` và dừng lại. Đúng, nhưng A giữ khóa càng lâu thì B chờ càng lâu.',
      ],
      nodes: { a: { note: 'có vé ghế 10' }, b: { note: 'đang chờ' }, db: { note: 'A giữ ghế 10' } },
      journeys: [[lock('a'), seen('a'), save('a'), seen('a')], [lock('b')], [refused('b')]],
      gap: 0,
      starts: [0, 420, 3200],
      metrics: [{ value: '1', tone: 'good' }, { value: '1' }, { value: '0' }],
    },
    {
      name: 'So phiên bản',
      title: 'Không khóa lúc đọc, chỉ kiểm tra lúc ghi',
      text: [
        'Cả hai đều đọc được phiên bản 7 mà không ai phải chờ. Lúc ghi, mỗi người đòi phiên bản vẫn phải là 7.',
        'A ghi trước nên phiên bản thành 8. Câu ghi của B không khớp dòng nào (chấm đỏ), B phải làm lại từ đầu.',
      ],
      nodes: { a: { note: 'có vé ghế 10' }, b: { note: 'phải làm lại' }, db: { note: 'phiên bản 7 → 8' } },
      journeys: [
        [ask('a'), seen('a'), save('a'), seen('a')],
        [ask('b'), seen('b'), save('b'), refused('b')],
      ],
      gap: 420,
      metrics: [{ value: '1', tone: 'good' }, { value: '0', tone: 'good' }, { value: '1' }],
    },
    {
      name: 'Gộp một câu',
      title: 'Kiểm tra và ghi trong cùng một câu UPDATE',
      text: [
        'Không đọc trước nữa. Mỗi người gửi đúng một câu: đổi ghế 10 thành `SOLD` nếu nó còn `AVAILABLE`.',
        'Câu của B vẫn chờ câu của A xong, nhưng rất ngắn, rồi thấy điều kiện không còn đúng. Ít lượt đi về nhất, hợp với bài toán đặt ghế.',
      ],
      nodes: { a: { note: 'có vé ghế 10' }, b: { note: '0 dòng đổi' }, db: { note: 'ghế 10 đã bán' } },
      journeys: [[save('a'), seen('a')], [save('b')], [refused('b')]],
      gap: 0,
      starts: [0, 260, 1500],
      metrics: [{ value: '1', tone: 'good' }, { value: '1, rất ngắn' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Deadlock',
      title: 'Mỗi người giữ một ghế và chờ ghế của người kia',
      text: [
        'Giờ mỗi đơn có hai ghế. A khóa ghế 10 rồi xin ghế 11, B khóa ghế 11 rồi xin ghế 10. Hai lượt xin sau không ai được trả lời.',
        'PostgreSQL phát hiện vòng chờ và hủy một bên. Hệ thống không treo, nhưng B nhận lỗi vô cớ.',
      ],
      nodes: { a: { note: 'giữ 10, chờ 11' }, b: { note: 'giữ 11, chờ 10', bad: true }, db: { note: 'chờ lẫn nhau', bad: true } },
      journeys: [[lock('a'), seen('a'), lock('a')], [lock('b'), seen('b'), lock('b')], [refused('b')], [seen('a')]],
      gap: 0,
      starts: [0, 200, 4000, 4900],
      metrics: [{ value: '1' }, { value: '2', tone: 'bad' }, { value: '1', tone: 'bad' }],
    },
    {
      name: 'Cùng thứ tự',
      title: 'Ai cũng khóa ghế 10 trước, ghế 11 sau',
      text: [
        'Vẫn hai đơn đó, chỉ thêm `ORDER BY id` khi khóa. B phải xin ghế 10 trước nên chờ ngay từ đầu, tay chưa giữ gì.',
        'A lấy được cả hai ghế và xong việc. Vẫn có người chờ, nhưng không còn vòng chờ lẫn nhau.',
      ],
      nodes: { a: { note: 'có ghế 10 và 11' }, b: { note: 'chờ ghế 10' }, db: { note: 'khóa theo id' } },
      journeys: [[lock('a'), seen('a'), lock('a'), seen('a'), save('a'), seen('a')], [lock('b')], [refused('b')]],
      gap: 0,
      starts: [0, 200, 4700],
      metrics: [{ value: '1', tone: 'good' }, { value: '1' }, { value: '0', tone: 'good' }],
    },
    {
      name: 'Chốt chặn',
      title: 'Code quên khóa thì database vẫn từ chối',
      text: [
        'Một đoạn code mới lại đọc rồi ghi như bước 1. Lần này bảng có unique index: mỗi ghế chỉ được một dòng chưa hủy.',
        'Đơn thứ hai bị database từ chối ngay lúc ghi. Dùng cách nào ở trên cũng nên giữ chốt chặn này.',
      ],
      nodes: { a: { note: 'có vé ghế 10' }, b: { note: 'bị từ chối' }, db: { note: 'có unique index' } },
      journeys: [
        [ask('a'), seen('a'), save('a'), seen('a')],
        [ask('b'), seen('b'), save('b'), refused('b')],
      ],
      gap: 420,
      metrics: [{ value: '1', tone: 'good' }, { value: '0' }, { value: '1' }],
    },
  ],
};

export default simulation;
