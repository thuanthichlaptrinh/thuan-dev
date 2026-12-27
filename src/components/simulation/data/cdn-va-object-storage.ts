import type { Leg, Simulation } from '../types.ts';

const fromApp: Leg[] = [['users', 'app', 'request'], ['app', 'users', 'response']];
const missing: Leg[] = [['users', 'app2', 'request'], ['app2', 'users', 'error']];
const fromStore: Leg[] = [['users', 'store', 'request'], ['store', 'users', 'response']];
const edgeHit: Leg[] = [['users', 'cdn', 'request'], ['cdn', 'users', 'response']];
const edgeOld: Leg[] = [['users', 'cdn', 'request'], ['cdn', 'users', 'other']];
const edgeMiss: Leg[] = [['users', 'cdn', 'request'], ['cdn', 'store', 'request'], ['store', 'cdn', 'response'], ['cdn', 'users', 'response']];
const upload: Leg[] = [['app', 'store', 'write']];
const times = (count: number, journey: Leg[]) => Array.from({ length: count }, () => journey);

/*
 * Mọi con số tính từ giả định ghi ở `assumption`:
 * 10.000 × 2 MB = 20.000 MB trong 60 giây, khoảng 333 MB/giây. Chia đôi cho hai instance: khoảng 167 MB/giây mỗi máy.
 * Có CDN thì kho chỉ gửi mỗi file một lần cho edge: 2 MB.
 */
const simulation: Simulation = {
  title: 'Poster sự kiện đi đường nào',
  assumption: 'Số liệu giả định: poster 2 MB, 10.000 người mở trang trong một phút, mọi người xem ở gần cùng một edge của CDN.',
  nodes: [
    { id: 'users', label: 'Người xem', shape: 'users', at: [0, 3.6] },
    { id: 'app', label: 'Instance 1', shape: 'server', at: [0, 0] },
    { id: 'app2', label: 'Instance 2', shape: 'server', at: [-3.6, 3.6] },
    { id: 'store', label: 'Object storage', shape: 'storage', at: [3.7, 0] },
    { id: 'cdn', label: 'CDN', shape: 'cdn', at: [3.7, 3.6] },
  ],
  metricLabels: ['Ứng dụng gửi ảnh', 'Kho gửi ảnh', 'Người xem thấy'],
  legend: { request: 'xin ảnh', response: 'ảnh', error: 'không có file', write: 'tải ảnh lên', other: 'ảnh cũ' },
  steps: [
    {
      name: 'App gửi ảnh',
      title: 'Ứng dụng tự gửi từng byte của poster',
      text: [
        'Ảnh nằm trên ổ đĩa của máy ứng dụng. 10.000 người mở trang trong một phút là 20 GB phải gửi đi.',
        'Các kết nối gửi ảnh chiếm hết chỗ của request đặt vé, dù ảnh giống hệt nhau với mọi người.',
      ],
      nodes: { users: {}, app: { note: 'bận gửi ảnh', bad: true } },
      journeys: times(9, fromApp),
      gap: 230,
      metrics: [{ value: '333 MB/giây', tone: 'bad' }, { value: 'chưa có' }, { value: 'đủ ảnh' }],
    },
    {
      name: 'Thêm máy',
      title: 'Thêm instance thì ảnh lúc có lúc không',
      text: [
        'Instance 2 chia bớt được một nửa lượt xem, nhưng ổ đĩa của nó không có những ảnh đã tải lên instance 1.',
        'Ai rơi vào máy 2 thì thấy ô ảnh vỡ (chấm đỏ). File phải nằm ở chỗ dùng chung.',
      ],
      nodes: { users: {}, app: { note: 'giữ file ảnh' }, app2: { note: 'không có file', bad: true } },
      journeys: [fromApp, missing, fromApp, missing, fromApp, missing],
      gap: 420,
      metrics: [{ value: '167 MB/giây', tone: 'bad' }, { value: 'chưa có' }, { value: 'một nửa vỡ ảnh', tone: 'bad' }],
    },
    {
      name: 'Kho chung',
      title: 'Cất ảnh ở object storage',
      text: [
        'Ảnh nằm một chỗ, không thuộc về máy nào. Trình duyệt lấy thẳng từ kho, cả hai instance chỉ còn lo phần đặt vé.',
        'Còn một điểm chưa ổn: kho đặt ở một nơi, người ở xa phải chờ lâu, và kho vẫn gửi đủ 333 MB mỗi giây.',
      ],
      nodes: { users: {}, app: { note: 'chỉ lo đặt vé' }, app2: { note: 'chỉ lo đặt vé' }, store: { note: 'bản gốc' } },
      journeys: times(7, fromStore),
      gap: 320,
      metrics: [{ value: '0', tone: 'good' }, { value: '333 MB/giây' }, { value: 'đủ ảnh', tone: 'good' }],
    },
    {
      name: 'Lượt đầu',
      title: 'Đặt CDN ở giữa: lượt đầu vẫn phải xuống kho',
      text: [
        'Người xem hỏi máy chủ CDN gần mình nhất, gọi là edge. Edge chưa có ảnh nên đi lấy ở kho, rồi giữ lại một bản.',
        'Lượt này không nhanh hơn, nhưng chỉ xảy ra một lần ở mỗi edge.',
      ],
      nodes: { users: {}, app: {}, app2: {}, store: { note: 'bản gốc' }, cdn: { note: 'chưa có ảnh' } },
      journeys: [edgeMiss],
      gap: 0,
      metrics: [{ value: '0', tone: 'good' }, { value: '2 MB' }, { value: 'đủ ảnh', tone: 'good' }],
    },
    {
      name: 'Lượt sau',
      title: 'Từ lượt thứ hai, CDN lo hết',
      text: [
        'Ảnh đi quãng đường ngắn, từ edge gần người xem. Kho và ứng dụng gần như không biết có 10.000 người đang xem.',
        'File này giữ được bao lâu là do header `Cache-Control` quyết định.',
      ],
      nodes: { users: {}, app: {}, app2: {}, store: { note: 'gần như rảnh' }, cdn: { note: '333 MB/giây' } },
      journeys: times(9, edgeHit),
      gap: 230,
      metrics: [{ value: '0', tone: 'good' }, { value: '0', tone: 'good' }, { value: 'đủ ảnh', tone: 'good' }],
    },
    {
      name: 'Đổi poster',
      title: 'Thay ảnh nhưng giữ nguyên tên file',
      text: [
        'Ảnh mới đã nằm trong kho (chấm xanh dương), còn CDN vẫn phát bản nó đang giữ (chấm tím) cho tới khi hết hạn.',
        'Xóa được bản ở CDN, nhưng không xóa được bản đã nằm trong trình duyệt của người xem.',
      ],
      nodes: { users: {}, app: { note: 'tải ảnh mới' }, app2: {}, store: { note: 'poster mới' }, cdn: { note: 'poster cũ', bad: true } },
      journeys: [upload, ...times(6, edgeOld)],
      gap: 420,
      metrics: [{ value: '0', tone: 'good' }, { value: '0', tone: 'good' }, { value: 'ảnh cũ', tone: 'bad' }],
    },
    {
      name: 'Tên mới',
      title: 'Nội dung mới thì đặt tên file mới',
      text: [
        'Đưa mã băm của nội dung vào tên, ví dụ `poster-a1b2c3.webp`. Trang trỏ tới tên mới, CDN chưa từng thấy nên lấy bản mới về ngay.',
        'Không bao giờ sửa file thì không bao giờ có bản cũ, và mỗi file giữ được cả năm.',
      ],
      nodes: { users: {}, app: {}, app2: {}, store: { note: 'poster mới' }, cdn: { note: 'poster mới' } },
      journeys: [edgeMiss, ...times(6, edgeHit)],
      gap: 0,
      starts: [0, 3000, 3300, 3600, 3900, 4200, 4500],
      metrics: [{ value: '0', tone: 'good' }, { value: '2 MB', tone: 'good' }, { value: 'ảnh mới', tone: 'good' }],
    },
  ],
};

export default simulation;
