import { layoutGraph, type PlacedOn, type RoutedEdge } from './layout.ts';

export const FLOW_KINDS = ['client', 'balancer', 'service', 'worker', 'database', 'cache', 'queue', 'storage', 'cdn', 'external'] as const;
export type FlowKind = (typeof FLOW_KINDS)[number];

type Side = 'top' | 'right' | 'bottom' | 'left';

export interface FlowNode {
  id: string;
  label: string;
  kind: FlowKind;
  note?: string;
  /** Phần chính của bài, tô màu nhóm. */
  main: boolean;
  col: number;
  row: number;
}

export interface FlowEdge {
  from: string;
  to: string;
  /** `sync` chờ trả lời, `async` gửi rồi đi tiếp, `both` hai chiều. */
  kind: 'sync' | 'async' | 'both';
  label?: string;
  fromSide?: Side;
  toSide?: Side;
}

export interface FlowLayout {
  width: number;
  height: number;
  nodeWidth: number;
  nodeHeight: number;
  nodes: PlacedOn<FlowNode>[];
  edges: RoutedEdge<FlowEdge>[];
  /** Mỗi mũi tên cách đầu luồng bao nhiêu bước, để chấm chạy nối tiếp nhau. */
  depths: number[];
  caption: string;
  /** Chỗ khó đọc: chữ tràn, mũi tên đi xuyên qua ô. */
  warnings: string[];
}

const NODE = /^(\w+)(\*)?: (.+?) \((\w+)\) @ ([\d.]+),\s*([\d.]+)(?:\s*\|\s*(.+))?$/;
const EDGE = /^(\w+)(?:\.(top|right|bottom|left))? (->|-->|<->) (\w+)(?:\.(top|right|bottom|left))?(?:: (.+))?$/;
const KIND_OF_ARROW = { '->': 'sync', '-->': 'async', '<->': 'both' } as const;

const NODE_HEIGHT = 76;
const ROW_GAP = 58;
const WIDTH_BY_COLS: Record<number, number> = { 1: 190, 2: 190, 3: 150, 4: 126, 5: 104 };

/** Bề rộng gần đúng của chữ, tính bằng px. */
export const textWidth = (text: string, size: number) => text.length * size * 0.56;

/** Đọc khối ```flow trong Markdown. Cú pháp mô tả ở docs/viet-bai.md. */
export function layoutFlow(source: string): FlowLayout {
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  let caption = '';

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('caption: ')) {
      caption = line.slice('caption: '.length);
      continue;
    }
    const edge = line.match(EDGE);
    if (edge) {
      const [, from = '', fromSide, arrow, to = '', toSide, label] = edge;
      edges.push({
        from,
        to,
        kind: KIND_OF_ARROW[arrow as keyof typeof KIND_OF_ARROW],
        ...(label ? { label } : {}),
        ...(fromSide ? { fromSide: fromSide as Side } : {}),
        ...(toSide ? { toSide: toSide as Side } : {}),
      });
      continue;
    }
    const node = line.match(NODE);
    if (!node) throw new Error(`Sơ đồ flow: không hiểu dòng "${line}"`);
    const [, id = '', main, label = '', kind = '', col, row, note] = node;
    if (!FLOW_KINDS.includes(kind as FlowKind)) throw new Error(`Sơ đồ flow: không có loại "${kind}", dùng một trong ${FLOW_KINDS.join(', ')}`);
    nodes.push({ id, label, kind: kind as FlowKind, main: Boolean(main), col: Number(col), row: Number(row), ...(note ? { note } : {}) });
  }

  // Hàng đầu tiên luôn nằm sát mép trên
  const firstRow = Math.min(...nodes.map((n) => n.row));
  for (const node of nodes) node.row -= firstRow;

  if (nodes.length < 2) throw new Error('Sơ đồ flow: cần ít nhất hai ô');
  if (!caption) throw new Error('Sơ đồ flow: thiếu dòng "caption: ..."');
  const cols = Math.ceil(Math.max(...nodes.map((n) => n.col)) - Math.min(...nodes.map((n) => n.col))) + 1;
  const nodeWidth = WIDTH_BY_COLS[cols];
  if (!nodeWidth) throw new Error(`Sơ đồ flow: tối đa 5 cột, đang có ${cols}`);

  const layout = layoutGraph(nodes, edges, { cols, nodeWidth, nodeHeight: NODE_HEIGHT, rowGap: ROW_GAP, bend: 0.2, tipLength: () => 1 });
  return { ...layout, depths: edgeDepths(nodes, edges), caption, warnings: findWarnings(layout, nodeWidth) };
}

function edgeDepths(nodes: FlowNode[], edges: FlowEdge[]): number[] {
  const targets = new Set(edges.map((edge) => edge.to));
  const starts = nodes.filter((node) => !targets.has(node.id));
  const depth = new Map((starts.length > 0 ? starts : nodes.slice(0, 1)).map((node) => [node.id, 0]));
  const queue = [...depth.keys()];
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    for (const edge of edges) {
      if (edge.from !== id || depth.has(edge.to)) continue;
      depth.set(edge.to, depth.get(id)! + 1);
      queue.push(edge.to);
    }
  }
  return edges.map((edge) => depth.get(edge.from) ?? 0);
}

function findWarnings({ nodes, edges }: Pick<FlowLayout, 'nodes' | 'edges'>, nodeWidth: number): string[] {
  const warnings: string[] = [];
  for (const node of nodes) {
    if (textWidth(node.label, 13) > nodeWidth - 12) warnings.push(`tên ô quá dài: "${node.label}"`);
    if (node.note && textWidth(node.note, 12) > nodeWidth - 10) warnings.push(`ghi chú quá dài: "${node.note}"`);
  }
  nodes.forEach((a, i) => {
    for (const b of nodes.slice(i + 1)) {
      if (Math.abs(a.x - b.x) < nodeWidth && Math.abs(a.y - b.y) < NODE_HEIGHT) warnings.push(`hai ô đè nhau: ${a.id}, ${b.id}`);
    }
  });
  for (const edge of edges) {
    edge.points.slice(1).forEach((end, i) => {
      const start = edge.points[i]!;
      const [left, right] = [Math.min(start[0], end[0]), Math.max(start[0], end[0])];
      const [top, bottom] = [Math.min(start[1], end[1]), Math.max(start[1], end[1])];
      for (const node of nodes) {
        if (node.id === edge.from || node.id === edge.to) continue;
        if (right > node.x && left < node.x + nodeWidth && bottom > node.y && top < node.y + NODE_HEIGHT) {
          warnings.push(`mũi tên ${edge.from} tới ${edge.to} đi xuyên qua ô ${node.id}`);
        }
      }
    });
    if (edge.label && edge.labelAt) {
      const half = textWidth(edge.label, 12) / 2;
      const { x, y } = edge.labelAt;
      for (const node of nodes) {
        if (x + half > node.x + 2 && x - half < node.x + nodeWidth - 2 && y > node.y && y - 10 < node.y + NODE_HEIGHT) {
          warnings.push(`chữ "${edge.label}" đè lên ô ${node.id}`);
        }
      }
    }
  }
  return [...new Set(warnings)];
}
