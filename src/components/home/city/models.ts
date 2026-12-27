import type { TopicId } from '@/lib/types';
import { type Box, sortBoxes } from './iso';
import { BACKEND_SPECS } from './backend-models';
import { DATABASE_SPECS } from './database-models';
import { SYSTEM_SPECS } from './system-models';

export type Spec = [x: number, y: number, z: number, w: number, d: number, h: number, accent?: 1];

/**
 * Mô hình của từng bài, ghép từ các khối hộp trên đế 10 × 10.
 * Số 1 ở cuối đánh dấu phần quan trọng nhất của pattern, được tô màu theo nhóm.
 */
const PATTERN_SPECS: Record<string, Spec[]> = {
  // Bốn chân đỡ một mặt sàn
  'nen-tang': [[0, 0, 0, 3, 3, 2.4], [7, 0, 0, 3, 3, 2.4], [0, 7, 0, 3, 3, 2.4], [7, 7, 0, 3, 3, 2.4], [0, 0, 2.4, 10, 10, 1.6, 1]],
  // Ba hộp cắm vừa cùng một đế, một hộp đang được chọn
  strategy: [[0, 0, 0, 10, 10, 1.4], [1, 1, 1.4, 2, 8, 2.4], [4, 1, 1.4, 2, 8, 6, 1], [7, 1, 1.4, 2, 8, 2.4]],
  // Một nơi phát, bốn nơi nghe
  observer: [[3.4, 3.4, 0, 3.2, 3.2, 8, 1], [0, 0, 0, 2.2, 2.2, 2.2], [7.8, 0, 0, 2.2, 2.2, 2.2], [0, 7.8, 0, 2.2, 2.2, 2.2], [7.8, 7.8, 0, 2.2, 2.2, 2.2]],
  // Máy và sản phẩm đi ra trên băng chuyền
  'factory-method': [[0, 0, 0, 5.5, 10, 6], [5.5, 3, 0, 4.5, 4, 1.2], [7, 3.8, 1.2, 2.4, 2.4, 2.4, 1]],
  // Tường đang xây dở theo từng hàng
  builder: [[0, 1, 0, 10, 4, 2.6], [0, 1, 2.6, 7, 4, 2.6], [0, 1, 5.2, 4, 4, 2.6, 1], [6.5, 7, 0, 2.6, 2.6, 1.8]],
  // Lõi nằm trong hai lớp vỏ
  decorator: [[0, 0, 0, 10, 1.2, 7.6], [0, 1.2, 0, 1.2, 8.8, 7.6], [2.6, 2.6, 0, 7.4, 1.2, 5], [2.6, 3.8, 0, 1.2, 6.2, 5], [5.4, 5.4, 0, 3.8, 3.8, 3.8, 1]],
  // Hai bên lệch nhau, miếng nối ở giữa
  adapter: [[0, 2, 0, 3.4, 6, 7], [3.4, 3.2, 0, 3.2, 3.6, 4.6, 1], [6.6, 2, 0, 3.4, 6, 2.4]],
  singleton: [[1, 1, 0, 8, 8, 1.2], [3.2, 3.2, 1.2, 3.6, 3.6, 7.6, 1]],
  // Khung cố định, phần ruột thay được
  'template-method': [[0, 2.8, 0, 2, 4.4, 6], [8, 2.8, 0, 2, 4.4, 6], [0, 2.8, 6, 10, 4.4, 1.6], [3, 3.4, 0, 4, 3.4, 4, 1]],
  // Bốn bậc nối vòng, một bậc là trạng thái hiện tại
  state: [[0, 0, 0, 4.6, 4.6, 7], [5.4, 0, 0, 4.6, 4.6, 5], [5.4, 5.4, 0, 4.6, 4.6, 3, 1], [0, 5.4, 0, 4.6, 4.6, 1.2]],
  // Các lệnh xếp hàng chờ chạy
  command: [[0, 1, 0, 1.5, 8, 5.4], [2.8, 1, 0, 1.5, 8, 5.4], [5.6, 1, 0, 1.5, 8, 5.4], [8.4, 1, 0, 1.5, 8, 5.4, 1]],
  // Một mặt tiền gọn che nhiều khối lộn xộn
  facade: [[0, 0, 0, 3, 3, 7], [3.8, 0.4, 0, 2.4, 3, 9], [7, 0, 0, 3, 3, 6], [1, 4, 0, 3, 2.4, 6.4], [5.4, 4, 0, 3.4, 2.4, 7.4], [0, 8, 0, 10, 1.6, 4.4, 1]],
  // Tấm chắn đứng trước object thật
  proxy: [[0, 1.5, 0, 6, 7, 6], [8, 1, 0, 1.6, 8, 4.4, 1]],
  // Khối lớn chứa khối nhỏ cùng hình
  composite: [[0, 0, 0, 6, 6, 5.4], [6.4, 0, 0, 3, 3, 2.7], [0, 6.4, 0, 3, 3, 2.7], [0, 0, 5.4, 3, 3, 2.7, 1], [6.4, 6.4, 0, 1.6, 1.6, 1.4]],
  // Ba mắt xích thấp dần
  'chain-of-responsibility': [[0, 3.4, 0, 2.6, 3.2, 6.4], [2.6, 4.4, 1, 1.1, 1.2, 1.2], [3.7, 3.4, 0, 2.6, 3.2, 4.6, 1], [6.3, 4.4, 1, 1.1, 1.2, 1.2], [7.4, 3.4, 0, 2.6, 3.2, 2.8]],
  // Con trỏ đứng ở một ô trong dãy
  iterator: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): Spec => {
    const [x, y] = [(i % 3) * 3.7, Math.floor(i / 3) * 3.7];
    return i === 4 ? [x, y, 0, 2.6, 2.6, 5, 1] : [x, y, 0, 2.6, 2.6, 1.2];
  }),
  // Hai bộ cùng hình, khác tông
  'abstract-factory': [[0, 0, 0, 4.2, 4.2, 5.4], [0, 5.8, 0, 4.2, 4.2, 2], [5.8, 0, 0, 4.2, 4.2, 5.4, 1], [5.8, 5.8, 0, 4.2, 4.2, 2, 1]],
  // Hai bờ và một nhịp nối
  bridge: [[0, 2, 0, 2.6, 6, 4], [7.4, 2, 0, 2.6, 6, 4], [0, 2, 4, 10, 6, 1.4, 1]],
  // Mọi nhánh đều đi qua tâm
  mediator: [[4, 0, 0, 2, 2.2, 3], [0, 4, 0, 2.2, 2, 3], [4.5, 2.2, 0, 1, 1.2, 1], [2.2, 4.5, 0, 1.2, 1, 1], [3.4, 3.4, 0, 3.2, 3.2, 5.4, 1], [6.6, 4.5, 0, 1.2, 1, 1], [4.5, 6.6, 0, 1, 1.2, 1], [7.8, 4, 0, 2.2, 2, 3], [4, 7.8, 0, 2, 2.2, 3]],
  // Các bản chụp xếp chồng
  memento: [[1, 1, 0, 8, 8, 1.3], [1, 1, 2.3, 8, 8, 1.3], [1, 1, 4.6, 8, 8, 1.3, 1]],
  // Bản gốc và bản sao
  prototype: [[0, 0, 0, 4.6, 4.6, 3], [1.1, 1.1, 3, 2.4, 2.4, 2.4], [5.4, 5.4, 0, 4.6, 4.6, 3, 1], [6.5, 6.5, 3, 2.4, 2.4, 2.4, 1]],
  // Rất nhiều bản nhẹ, chung một mẫu
  flyweight: Array.from({ length: 16 }, (_, i): Spec => {
    const [x, y] = [(i % 4) * 2.75, Math.floor(i / 4) * 2.75];
    return i === 0 ? [x, y, 0, 1.75, 1.75, 5.4, 1] : [x, y, 0, 1.75, 1.75, 1.75];
  }),
  // Khách lần lượt ghé từng nhà
  visitor: [[0, 0.5, 0, 2.6, 3, 3], [3.7, 0.5, 0, 2.6, 3, 5.4], [7.4, 0.5, 0, 2.6, 3, 2], [0, 5.4, 0, 10, 2.6, 0.8], [4.1, 5.9, 0.8, 1.7, 1.7, 3.6, 1]],
  // Cây biểu thức: gốc, hai nhánh, bốn lá
  interpreter: [[3.6, 0, 0, 2.8, 2.8, 7.4, 1], [1, 3.8, 0, 2.4, 2.4, 4.4], [6.6, 3.8, 0, 2.4, 2.4, 4.4], [0, 7.8, 0, 1.8, 1.8, 1.8], [2.7, 7.8, 0, 1.8, 1.8, 1.8], [5.5, 7.8, 0, 1.8, 1.8, 1.8], [8.2, 7.8, 0, 1.8, 1.8, 1.8]],
  // Các loại khối gom về một đế
  'tong-hop': [[0, 0, 0, 10, 10, 1.4], [1, 1, 1.4, 3.5, 3.5, 4.4, 1], [5.5, 1, 1.4, 3.5, 3.5, 2.6, 1], [1, 5.5, 1.4, 3.5, 3.5, 1.4], [5.5, 5.5, 1.4, 3.5, 3.5, 0.8]],
};

const SCALE = 0.07;
const MARGIN = 0.15;

function build(specs: Record<string, Spec[]>): Record<string, Box[]> {
  return Object.fromEntries(
    Object.entries(specs).map(([slug, boxes]) => [
      slug,
      sortBoxes(
        boxes.map(([x, y, z, w, d, h, accent]) => ({
          x: MARGIN + x * SCALE,
          y: MARGIN + y * SCALE,
          z: z * SCALE,
          w: w * SCALE,
          d: d * SCALE,
          h: h * SCALE,
          accent: accent === 1,
        })),
      ),
    ]),
  );
}

const MODELS: Record<TopicId, Record<string, Box[]>> = {
  'design-pattern': build(PATTERN_SPECS),
  'system-design': build(SYSTEM_SPECS),
  backend: build(BACKEND_SPECS),
  'co-so-du-lieu': build(DATABASE_SPECS),
};

/** Mô hình của một bài. Bài chưa có mô hình riêng dùng chung một mẫu. */
export function modelOf({ topic, slug }: { topic: TopicId; slug: string }): Box[] {
  return MODELS[topic][slug] ?? MODELS['design-pattern']['tong-hop'] ?? [];
}
