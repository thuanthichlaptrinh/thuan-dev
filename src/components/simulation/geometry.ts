import { project } from '../home/city/iso.ts';
import type { NodeShape, NodeState, Simulation, SimulationNode, SimulationStep } from './types.ts';

export const WIDTH = 660;
const MAX_HEIGHT = 410;
const SIDE = 34;
const ABOVE = 40;
const BELOW = 34;
export const LEG_MS = 720;
const REST_MS = 900;

/** Nửa cạnh đế và chiều cao của mỗi loại khối. */
export const SIZE: Record<NodeShape, { half: number; height: number }> = {
  users: { half: 1.05, height: 0.14 },
  client: { half: 0.7, height: 0.32 },
  server: { half: 0.75, height: 1.15 },
  balancer: { half: 0.7, height: 0.6 },
  gate: { half: 0.7, height: 0.6 },
  cache: { half: 0.75, height: 0.55 },
  database: { half: 0.72, height: 1 },
  queue: { half: 0.8, height: 0.5 },
  worker: { half: 0.65, height: 0.8 },
  storage: { half: 0.75, height: 0.8 },
  cdn: { half: 0.7, height: 0.6 },
  external: { half: 0.7, height: 0.8 },
  lock: { half: 0.6, height: 0.7 },
};
const SMALL = 0.74;

type Point = [number, number];
interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const factorOf = (node: SimulationNode) => (node.small ? SMALL : 1);
const halfOf = (node: SimulationNode) => SIZE[node.shape].half * factorOf(node);
/** Đỉnh nhìn thấy của khối. Người đứng trên đế cao hơn đế. */
const topOf = (node: SimulationNode) => (node.shape === 'users' ? 0.62 : SIZE[node.shape].height) * factorOf(node);

export interface Scene {
  height: number;
  scale: number;
  place: (x: number, y: number, z?: number) => Point;
}

/** Canh cho mọi khối của mô phỏng nằm gọn trong khung, giữ nguyên qua các bước. */
export function createScene(simulation: Simulation): Scene {
  const boxes = simulation.nodes.map((node) => {
    const [x, y] = node.at;
    const half = halfOf(node);
    const [left] = project([x - half, y + half, 0]);
    const [right] = project([x + half, y - half, 0]);
    const [, top] = project([x - half, y - half, topOf(node)]);
    const [, bottom] = project([x + half, y + half, 0]);
    return { left, right, top, bottom };
  });
  // Đường nối gấp khúc có thể đi ra ngoài các khối, nên cũng phải nằm trong khung
  for (const step of simulation.steps) {
    for (const [from, to] of new Set(step.journeys.flat())) {
      for (const [x, y] of groundRouteOf(simulation, step, from, to)) {
        const [sx, sy] = project([x, y, 0]);
        boxes.push({ left: sx, right: sx, top: sy, bottom: sy });
      }
    }
  }
  const left = Math.min(...boxes.map((box) => box.left));
  const right = Math.max(...boxes.map((box) => box.right));
  const top = Math.min(...boxes.map((box) => box.top));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  const scale = Math.min(1, (WIDTH - 2 * SIDE) / (right - left), (MAX_HEIGHT - ABOVE - BELOW) / (bottom - top));
  const originX = WIDTH / 2 - ((left + right) / 2) * scale;
  const originY = ABOVE - top * scale;
  return {
    scale,
    height: Math.round(ABOVE + BELOW + (bottom - top) * scale),
    place: (x, y, z = 0) => {
      const [sx, sy] = project([x, y, z]);
      return [sx * scale + originX, sy * scale + originY];
    },
  };
}

/** Khoảng cách từ tâm khối tới chỗ đường nối ló ra. Đi ra phía sau thì bị thân khối che thêm một đoạn. */
function edgeOf(node: SimulationNode, direction: number): number {
  const half = halfOf(node);
  const hidden = node.shape === 'users' ? 0 : Math.min(topOf(node), half + 0.05);
  return direction * (half + 0.16 + (direction < 0 ? hidden : 0));
}

type Corner = readonly [number, number];

function groundRoute(from: SimulationNode, to: SimulationNode, others: SimulationNode[]): Corner[] {
  const [ax, ay] = from.at;
  const [bx, by] = to.at;
  const [sx, sy] = [Math.sign(bx - ax), Math.sign(by - ay)];
  const start = { x: [ax + edgeOf(from, sx), ay] as const, y: [ax, ay + edgeOf(from, sy)] as const };
  const end = { x: [bx + edgeOf(to, -sx), by] as const, y: [bx, by + edgeOf(to, -sy)] as const };
  if (sy === 0) return [start.x, end.x];
  if (sx === 0) return [start.y, end.y];
  const options: Corner[][] = [[start.x, [bx, ay], end.y], [start.y, [ax, by], end.x]];
  return options.find((route) => blockers(route, others).length === 0) ?? options[0]!;
}

function blockers(route: Corner[], others: SimulationNode[]): SimulationNode[] {
  return others.filter((node) => {
    const half = halfOf(node) + 0.05;
    const [x, y] = node.at;
    return route.slice(1).some((end, i) => {
      const start = route[i]!;
      return Math.max(start[0], end[0]) > x - half && Math.min(start[0], end[0]) < x + half && Math.max(start[1], end[1]) > y - half && Math.min(start[1], end[1]) < y + half;
    });
  });
}

const othersOf = (simulation: Simulation, step: SimulationStep, from: string, to: string) => simulation.nodes.filter(({ id }) => id !== from && id !== to && step.nodes[id]);

function groundRouteOf(simulation: Simulation, step: SimulationStep, from: string, to: string): Corner[] {
  const find = (id: string) => simulation.nodes.find((node) => node.id === id);
  // Luôn tính theo một chiều để đường đi và đường về trùng nhau
  const [a, b] = from > to ? [find(to), find(from)] : [find(from), find(to)];
  if (!a || !b) return [];
  const route = groundRoute(a, b, othersOf(simulation, step, a.id, b.id));
  return from > to ? route.reverse() : route;
}

/** Đường nối trên màn hình giữa hai khối, vòng tránh các khối khác nếu được. */
export function routeBetween(simulation: Simulation, scene: Scene, step: SimulationStep, from: string, to: string): Point[] {
  return groundRouteOf(simulation, step, from, to).map(([x, y]) => scene.place(x, y));
}

export function schedule({ journeys, gap, starts }: SimulationStep) {
  const legs = journeys.flatMap((journey, j) => journey.map(([from, to, kind], i) => ({ key: `${j}-${i}`, from, to, kind, start: (starts?.[j] ?? j * gap) + i * LEG_MS })));
  return { legs, cycle: Math.max(0, ...legs.map(({ start }) => start)) + LEG_MS + REST_MS };
}

/** Vị trí tên khối (phía dưới) và ghi chú (phía trên). */
export function labelPoints(scene: Scene, node: SimulationNode): { name: Point; note: Point } {
  const [x, y] = node.at;
  const half = halfOf(node);
  return { name: scene.place(x + half, y + half), note: scene.place(x - half, y - half, topOf(node)) };
}

const noteText = ({ note = '', load }: NodeState) => note + (load === undefined ? '' : ' '.repeat(7) + `CPU ${load}%`);

/** Các lỗi về nội dung và bố cục, dùng trong scripts/check-content.ts. */
export function checkSimulation(simulation: Simulation): string[] {
  const problems = new Set<string>();
  const { nodes, steps, metricLabels, legend } = simulation;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  if (nodes.length > 9) problems.add(`tối đa 9 khối, đang có ${nodes.length}`);
  if (steps.length < 3 || steps.length > 8) problems.add(`cần 3 đến 8 bước, đang có ${steps.length}`);
  if (metricLabels.length < 2 || metricLabels.length > 4) problems.add('cần 2 đến 4 chỉ số');
  for (const label of metricLabels) if (label.length > 20) problems.add(`tên chỉ số quá dài: "${label}"`);
  for (const id of byId.keys()) if (!steps.some((step) => step.nodes[id])) problems.add(`khối ${id} không hiện ở bước nào`);

  const scene = createScene(simulation);
  if (scene.scale < 0.55) problems.add(`các khối cách nhau quá xa, phải thu nhỏ còn ${scene.scale.toFixed(2)} (nên từ 0.55)`);
  nodes.forEach((a, i) => {
    for (const b of nodes.slice(i + 1)) {
      const reach = halfOf(a) + halfOf(b) + 0.2;
      const together = steps.some((step) => step.nodes[a.id] && step.nodes[b.id]);
      if (together && Math.abs(a.at[0] - b.at[0]) < reach && Math.abs(a.at[1] - b.at[1]) < reach) problems.add(`khối ${a.id} và ${b.id} chạm nhau`);
    }
  });

  steps.forEach((step, index) => {
    const at = `bước ${index + 1} "${step.name}"`;
    if (step.name.length > 14) problems.add(`${at}: tên dài quá 14 ký tự`);
    if (step.title.length > 62) problems.add(`${at}: tiêu đề dài quá 62 ký tự`);
    if (step.metrics.length !== metricLabels.length) problems.add(`${at}: số chỉ số không khớp metricLabels`);
    for (const { value } of step.metrics) if (value.length > 16) problems.add(`${at}: chỉ số quá dài "${value}"`);
    if (step.text.length > 2 || step.text.join('').length > 330) problems.add(`${at}: phần chữ nên tối đa 2 đoạn, 330 ký tự (đang ${step.text.join('').length})`);
    if (step.starts && step.starts.length !== step.journeys.length) problems.add(`${at}: starts và journeys khác số lượng`);
    for (const id of Object.keys(step.nodes)) if (!byId.has(id)) problems.add(`${at}: không có khối ${id}`);

    const { legs, cycle } = schedule(step);
    if (legs.length === 0) problems.add(`${at}: chưa có chấm nào chạy`);
    if (legs.length > 36) problems.add(`${at}: ${legs.length} chấm là quá nhiều, tối đa 36`);
    if (cycle > 14_000) problems.add(`${at}: một vòng dài ${(cycle / 1000).toFixed(1)} giây, nên dưới 14 giây`);
    for (const { from, to, kind } of legs) {
      if (!step.nodes[from] || !step.nodes[to]) {
        problems.add(`${at}: chấm đi qua khối không hiện (${from} tới ${to})`);
        continue;
      }
      if (!legend[kind]) problems.add(`legend thiếu loại ${kind}`);
      const route = groundRouteOf(simulation, step, from, to);
      for (const node of blockers(route, othersOf(simulation, step, from, to))) problems.add(`${at}: đường ${from} tới ${to} đi xuyên qua ${node.id}`);
      const points = routeBetween(simulation, scene, step, from, to);
      const length = points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i]![0], y - points[i]![1]), 0);
      if (length < 34) problems.add(`${at}: ${from} và ${to} quá gần, đường nối chỉ còn ${Math.round(length)} px`);
    }

    // Chữ đè lên nhau hoặc tràn khung
    const labels = nodes
      .filter(({ id }) => step.nodes[id])
      .flatMap((node) => {
        const { name, note } = labelPoints(scene, node);
        const text = noteText(step.nodes[node.id]!);
        if (step.nodes[node.id]!.note && step.nodes[node.id]!.note!.length > 20) problems.add(`${at}: ghi chú quá dài "${text}"`);
        const rect = ([x, y]: Point, width: number, top: number, bottom: number): Rect => ({ left: x - width / 2, right: x + width / 2, top: y + top, bottom: y + bottom });
        return [
          { owner: node.id, of: node.label, ...rect(name, node.label.length * 7.4 + 10, 5, 24) },
          ...(text ? [{ owner: node.id, of: `ghi chú của ${node.label}`, ...rect(note, text.length * 7 + 18, -30, -5) }] : []),
        ];
      });
    for (const node of nodes.filter(({ id }) => step.nodes[id])) {
      const [x, y] = node.at;
      const half = halfOf(node);
      const top = [scene.place(x - half, y - half, topOf(node)), scene.place(x + half, y - half, topOf(node)), scene.place(x + half, y + half, topOf(node)), scene.place(x - half, y + half, topOf(node))];
      const [center, wide, tall] = [(top[0]![0] + top[2]![0]) / 2, (top[1]![0] - top[3]![0]) / 2, (top[2]![1] - top[0]![1]) / 2];
      const middle = (top[0]![1] + top[2]![1]) / 2;
      for (const label of labels.filter(({ owner }) => owner !== node.id)) {
        const inside = [0.08, 0.3, 0.5, 0.7, 0.92].some((t) => [label.top + 3, label.bottom - 3].some((py) => Math.abs(label.left + (label.right - label.left) * t - center) / wide + Math.abs(py - middle) / tall < 0.92));
        if (inside) problems.add(`${at}: chữ "${label.of}" đè lên khối ${node.label}`);
      }
    }
    labels.forEach((a, i) => {
      if (a.left < 0 || a.right > WIDTH || a.top < 0 || a.bottom > scene.height) problems.add(`${at}: chữ "${a.of}" tràn khung`);
      for (const b of labels.slice(i + 1)) if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) problems.add(`${at}: chữ "${a.of}" đè lên "${b.of}"`);
    });
  });
  return [...problems];
}
