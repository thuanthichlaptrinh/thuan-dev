import type { Leg, Simulation } from '../types.ts';

const sellAlone = (client: string, site: string): Leg[] => [[client, site, 'request'], [site, client, 'response']];
const refuse = (client: string, site: string): Leg[] => [[client, site, 'request'], [site, client, 'error']];
/** Ghi ở một nơi, đợi nơi kia xác nhận rồi mới trả lời khách. */
const sellSync = (client: string, site: string, peer: string): Leg[] => [[client, site, 'request'], [site, peer, 'write'], [peer, site, 'response'], [site, client, 'response']];

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * chỉ ghi tại chỗ mất 5 ms; đợi thêm một thành phố xác nhận mất 5 + 30 = 35 ms.
 */
const simulation: Simulation = {
  title: 'Hai thành phố cùng bán ghế số 10',
  assumption: 'Số liệu giả định: ghi tại chỗ mất 5 ms, một lượt đi về giữa hai thành phố mất 30 ms. Chỉ có một ghế số 10.',
  nodes: [
    { id: 'an', label: 'Khách Hà Nội', shape: 'client', at: [-1.9, 3.4], small: true },
    { id: 'hn', label: 'Hà Nội', shape: 'database', at: [-1.9, 0] },
    { id: 'hcm', label: 'TP.HCM', shape: 'database', at: [1.9, 0] },
    { id: 'binh', label: 'Khách TP.HCM', shape: 'client', at: [1.9, 3.4], small: true },
    { id: 'dn', label: 'Đà Nẵng', shape: 'database', at: [-1.9, -3.6] },
  ],
  metricLabels: ['Đơn cho ghế 10', 'Khách mua được', 'Chờ mỗi lượt ghi'],
  legend: { request: 'mua ghế 10', response: 'đồng ý', write: 'chép sang nơi kia', error: 'thất bại', other: 'xem mô tả sự kiện' },
  steps: [
    {
      name: 'Bình thường',
      title: 'Mạng tốt: ghi ở một nơi, đợi nơi kia xác nhận',
      text: [
        'Khách Hà Nội mua ghế 10. Hà Nội chép sang TP.HCM (chấm xanh dương), được xác nhận rồi mới trả lời. Khách TP.HCM tới sau thấy ngay ghế đã bán.',
        'Cái giá là mỗi lượt ghi phải đợi thêm một vòng đi về 30 ms.',
      ],
      nodes: { an: {}, hn: { note: 'đã bán' }, hcm: { note: 'đã bán' }, binh: {} },
      journeys: [sellSync('an', 'hn', 'hcm'), refuse('binh', 'hcm')],
      gap: 0,
      starts: [0, 3100],
      metrics: [{ value: '1', tone: 'good' }, { value: '1' }, { value: '35 ms' }],
    },
    {
      name: 'Cáp đứt',
      title: 'Hai nơi vẫn chạy, nhưng không hỏi được nhau',
      text: [
        'Hai khách cùng bấm mua. Mỗi nơi nhìn bản sao của mình và thấy ghế còn trống. Lời hỏi sang nơi kia (chấm đỏ) không bao giờ có trả lời.',
        'Không bên nào biết bên kia đã chết hay chỉ mất liên lạc. Phải chọn: bán hay từ chối?',
      ],
      nodes: { an: {}, hn: { note: 'thấy còn trống' }, hcm: { note: 'thấy còn trống' }, binh: {} },
      journeys: [[['an', 'hn', 'request'], ['hn', 'hcm', 'error']], [['binh', 'hcm', 'request'], ['hcm', 'hn', 'error']]],
      gap: 0,
      starts: [0, 1300],
      metrics: [{ value: 'chưa quyết' }, { value: 'đang chờ', tone: 'bad' }, { value: 'không có hạn', tone: 'bad' }],
    },
    {
      name: 'Chọn A',
      title: 'Ưu tiên trả lời: cả hai nơi cùng bán',
      text: [
        'Mỗi nơi tự quyết định, không hỏi ai. Khách nào cũng được trả lời nhanh và ai cũng vui.',
        'Nhưng giờ có hai đơn cho cùng một ghế, và chưa ai biết điều đó.',
      ],
      nodes: { an: {}, hn: { note: 'bán cho An', bad: true }, hcm: { note: 'bán cho Bình', bad: true }, binh: {} },
      journeys: [sellAlone('an', 'hn'), sellAlone('binh', 'hcm')],
      gap: 0,
      metrics: [{ value: '2', tone: 'bad' }, { value: '2' }, { value: '5 ms', tone: 'good' }],
    },
    {
      name: 'Nối lại',
      title: 'Cáp nối lại, phải hủy một đơn và xin lỗi',
      text: [
        'Hai nơi trao đổi dữ liệu và phát hiện trùng. Hai lượt thích thì cộng lại được, hai đơn cho một ghế thì không gộp được.',
        'Chọn availability nghĩa là phải thiết kế sẵn việc dọn dẹp này.',
      ],
      nodes: { an: {}, hn: { note: 'giữ đơn của An' }, hcm: { note: 'hủy đơn của Bình', bad: true }, binh: {} },
      journeys: [[['hn', 'hcm', 'write'], ['hcm', 'binh', 'error']], [['hcm', 'hn', 'write']]],
      gap: 0,
      starts: [0, 900],
      metrics: [{ value: '2, hủy 1', tone: 'bad' }, { value: '1, 1 bị hủy', tone: 'bad' }, { value: '5 ms' }],
    },
    {
      name: 'Chọn C',
      title: 'Ưu tiên không sai: hai nơi thì cả hai phải từ chối',
      text: [
        'Muốn chắc chắn không trùng thì chỉ được bán khi đa số các nơi đồng ý. Có hai nơi thì đa số là hai, nên đứt cáp là không ai bán được.',
        'Không sai đơn nào, nhưng cả hệ thống ngừng bán vì một sợi cáp.',
      ],
      nodes: { an: {}, hn: { note: '1 trên 2 nơi', bad: true }, hcm: { note: '1 trên 2 nơi', bad: true }, binh: {} },
      journeys: [refuse('an', 'hn'), refuse('binh', 'hcm')],
      gap: 700,
      metrics: [{ value: '0', tone: 'good' }, { value: '0', tone: 'bad' }, { value: 'không ghi được', tone: 'bad' }],
    },
    {
      name: 'Nơi thứ ba',
      title: 'Ba nơi: phía có đa số vẫn bán được',
      text: [
        'TP.HCM bị cắt khỏi hai nơi còn lại. Hà Nội và Đà Nẵng vẫn thấy nhau, đủ 2 trên 3, nên tiếp tục bán. TP.HCM biết mình là thiểu số và từ chối.',
        'Cắt kiểu nào cũng chỉ có nhiều nhất một phía đủ đa số, nên không bao giờ bán trùng.',
      ],
      nodes: { an: {}, hn: { note: '2 trên 3 nơi' }, dn: {}, hcm: { note: '1 trên 3 nơi', bad: true }, binh: {} },
      journeys: [sellSync('an', 'hn', 'dn'), refuse('binh', 'hcm')],
      gap: 900,
      metrics: [{ value: '1', tone: 'good' }, { value: '1' }, { value: '35 ms' }],
    },
    {
      name: 'Tùy dữ liệu',
      title: 'Chọn theo từng loại dữ liệu, không cho cả hệ thống',
      text: [
        'Vẫn đang đứt cáp. TP.HCM từ chối bán ghế, nhưng vẫn cho xem mô tả sự kiện (chấm tím) từ bản sao của mình.',
        'Mô tả cũ vài phút vẫn hơn trang lỗi. Bán trùng ghế thì không sửa được. Hai việc, hai lựa chọn khác nhau.',
      ],
      nodes: { an: {}, hn: { note: '2 trên 3 nơi' }, dn: {}, hcm: { note: 'chỉ cho xem' }, binh: {} },
      journeys: [sellSync('an', 'hn', 'dn'), refuse('binh', 'hcm'), [['binh', 'hcm', 'other'], ['hcm', 'binh', 'other']]],
      gap: 0,
      starts: [0, 300, 2100],
      metrics: [{ value: '1', tone: 'good' }, { value: '1, vẫn xem được', tone: 'good' }, { value: '35 ms' }],
    },
  ],
};

export default simulation;
