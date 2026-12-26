import type { Diagram, DiagramEdge, DiagramNode, Side } from '@/lib/diagrams';

const WIDTH = 688;
const NODE_HEIGHT = 84;
const ROW_GAP = 64;
const MARGIN = 3;
/** Khoảng cách của đường vòng bên dưới node và của đường tự trỏ. */
const LOOP = 26;
const LABEL_GAP = 7;

type Point = [number, number];

export interface PlacedNode extends DiagramNode {
  x: number;
  y: number;
}

export interface PlacedEdge extends DiagramEdge {
  key: string;
  path: string;
  /** Đầu mũi tên và hướng đi vào node, tính bằng độ. */
  tip: Point;
  angle: number;
  labelAt?: { x: number; y: number; anchor: 'start' | 'middle' };
}

export interface Layout {
  width: number;
  height: number;
  nodeWidth: number;
  nodeHeight: number;
  nodes: PlacedNode[];
  edges: PlacedEdge[];
}

const isVertical = (side: Side) => side === 'top' || side === 'bottom';

interface GraphNode {
  id: string;
  col: number;
  row: number;
}

interface GraphEdge {
  from: string;
  to: string;
  label?: string;
  fromSide?: Side;
  toSide?: Side;
  fromAt?: number;
  toAt?: number;
  labelBelow?: boolean;
}

interface GraphOptions<E> {
  cols: number;
  nodeWidth: number;
  nodeHeight: number;
  rowGap: number;
  /** Đường nối ngang gập ở đâu giữa hai ô, từ 0 đến 1. */
  bend?: number;
  /** Khoảng chừa cho đầu mũi tên. */
  tipLength: (edge: E) => number;
}

export type PlacedOn<N> = N & { x: number; y: number };
export type RoutedEdge<E> = E & Pick<PlacedEdge, 'key' | 'path' | 'tip' | 'angle' | 'labelAt'> & { points: Point[] };

export function layoutDiagram({ cols, nodes, edges }: Diagram): Layout {
  const widest = Math.max(
    ...nodes.map((n) => Math.max(n.label.length * 7.9, (n.member?.length ?? 0) * 7.3, n.role.length * 6.9)),
  );
  const nodeWidth = cols === 4 ? 162 : Math.min(196, Math.max(150, Math.ceil(widest) + 22));
  return layoutGraph(nodes, edges, {
    cols,
    nodeWidth,
    nodeHeight: NODE_HEIGHT,
    rowGap: ROW_GAP,
    tipLength: ({ kind }) => (kind === 'implements' || kind === 'extends' ? 11 : 1),
  });
}

/** Đặt node lên lưới và tìm đường cho các mũi tên. Dùng chung cho sơ đồ class và sơ đồ kiến trúc. */
export function layoutGraph<N extends GraphNode, E extends GraphEdge>(nodes: N[], edges: E[], options: GraphOptions<E>) {
  const { cols, nodeWidth, nodeHeight, rowGap, tipLength, bend = 0.5 } = options;
  const pitch = (WIDTH - 2 * MARGIN - nodeWidth) / Math.max(1, cols - 1);

  const minCol = Math.min(...nodes.map((n) => n.col));
  const maxCol = Math.max(...nodes.map((n) => n.col));
  const left = (WIDTH - ((maxCol - minCol) * pitch + nodeWidth)) / 2;

  const placed = nodes.map((n): PlacedOn<N> => ({
    ...n,
    x: left + (n.col - minCol) * pitch,
    y: MARGIN + n.row * (nodeHeight + rowGap),
  }));
  const byId = new Map(placed.map((n) => [n.id, n]));

  let bottom = Math.max(...placed.map((n) => n.y + nodeHeight));
  // Các đường vòng lồng nhau: đường ngắn vòng sát hơn, đường dài vòng xa hơn.
  let loops = 0;

  const anchor = (n: PlacedOn<N>, side: Side, at: number): Point => {
    if (side === 'top') return [n.x + nodeWidth * at, n.y];
    if (side === 'bottom') return [n.x + nodeWidth * at, n.y + nodeHeight];
    if (side === 'left') return [n.x, n.y + nodeHeight * at];
    return [n.x + nodeWidth, n.y + nodeHeight * at];
  };

  const placedEdges = edges.map((e, index): RoutedEdge<E> => {
    const from = byId.get(e.from);
    const to = byId.get(e.to);
    if (!from || !to) throw new Error(`Sơ đồ có đường nối tới node không tồn tại: ${e.from} -> ${e.to}`);

    const self = from === to;
    // Khác cột và chênh nhau chưa tới một hàng thì nối ngang, còn lại nối dọc.
    const sideways = Math.abs(from.row - to.row) < 1;
    const fromSide = e.fromSide ?? (sideways ? (from.col < to.col ? 'right' : 'left') : from.row < to.row ? 'bottom' : 'top');
    const toSide = e.toSide ?? (sideways ? (from.col < to.col ? 'left' : 'right') : from.row < to.row ? 'top' : 'bottom');
    const start = anchor(from, fromSide, e.fromAt ?? (self ? 0.3 : 0.5));
    const end = anchor(to, toSide, e.toAt ?? (self ? 0.7 : 0.5));

    let points: Point[];
    if (isVertical(fromSide) && isVertical(toSide)) {
      let y = (start[1] + end[1]) / 2;
      if (fromSide === toSide) {
        loops += 1;
        y = Math.max(start[1], end[1]) + LOOP * loops;
        bottom = Math.max(bottom, y);
      }
      points = [start, [start[0], y], [end[0], y], end];
    } else if (!isVertical(fromSide) && !isVertical(toSide)) {
      const x = self ? start[0] + LOOP + 6 : start[0] + (end[0] - start[0]) * bend;
      points = [start, [x, start[1]], [x, end[1]], end];
    } else {
      points = isVertical(fromSide) ? [start, [start[0], end[1]], end] : [start, [end[0], start[1]], end];
    }
    points = withoutCollinear(points);

    const before = points[points.length - 2]!;
    const angle = (Math.atan2(end[1] - before[1], end[0] - before[0]) * 180) / Math.PI;

    return {
      ...e,
      key: `${e.from}-${e.to}-${index}`,
      path: toPath(points, tipLength(e)),
      points,
      tip: end,
      angle,
      ...(e.label ? { labelAt: self ? besideLoop(points) : onLongestRun(points, e.labelBelow) } : {}),
    };
  });

  return {
    width: WIDTH,
    height: Math.ceil(bottom + MARGIN),
    nodeWidth,
    nodeHeight,
    nodes: placed,
    edges: placedEdges,
  };
}

/** Bỏ các điểm nằm giữa một đoạn thẳng, để nhãn được đặt giữa cả đoạn. */
function withoutCollinear(points: Point[]): Point[] {
  return points.filter((p, i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    if (!before || !after) return true;
    return !(before[0] === p[0] && p[0] === after[0]) && !(before[1] === p[1] && p[1] === after[1]);
  });
}

/** Nối các điểm, bo nhẹ góc và chừa chỗ cho đầu mũi tên ở cuối. */
function toPath(points: Point[], trim: number): string {
  const line = points.map((p) => [...p] as Point);
  const last = line[line.length - 1]!;
  const prev = line[line.length - 2]!;
  const length = Math.hypot(last[0] - prev[0], last[1] - prev[1]);
  last[0] -= ((last[0] - prev[0]) / length) * trim;
  last[1] -= ((last[1] - prev[1]) / length) * trim;

  const parts = [`M${fmt(line[0]!)}`];
  for (let i = 1; i < line.length - 1; i++) {
    const [a, corner, b] = [line[i - 1]!, line[i]!, line[i + 1]!];
    const r = Math.min(6, distance(a, corner) / 2, distance(corner, b) / 2);
    parts.push(`L${fmt(towards(corner, a, r))}`, `Q${fmt(corner)} ${fmt(towards(corner, b, r))}`);
  }
  parts.push(`L${fmt(last)}`);
  return parts.join('');
}

function onLongestRun(points: Point[], below = false): PlacedEdge['labelAt'] {
  const runs = points
    .slice(1)
    .map((p, i) => [points[i]!, p] as const)
    .filter(([a, b]) => a[1] === b[1])
    .sort(([a, b], [c, d]) => distance(c, d) - distance(a, b));
  const [a, b] = runs[0] ?? [points[0]!, points[1]!];
  return { x: (a[0] + b[0]) / 2, y: a[1] + (below ? 17 : -LABEL_GAP), anchor: 'middle' };
}

function besideLoop(points: Point[]): PlacedEdge['labelAt'] {
  const [, a, b] = points;
  return { x: a![0] + LABEL_GAP, y: (a![1] + b![1]) / 2 + 4, anchor: 'start' };
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function towards(from: Point, to: Point, length: number): Point {
  const total = distance(from, to) || 1;
  return [from[0] + ((to[0] - from[0]) / total) * length, from[1] + ((to[1] - from[1]) / total) * length];
}

const round = (n: number) => Math.round(n * 10) / 10;
const fmt = ([x, y]: Point) => `${round(x)} ${round(y)}`;
