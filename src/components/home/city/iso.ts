/** Kích thước một ô trên màn hình, tính theo đơn vị của viewBox. */
const UNIT = 57;
const COS30 = Math.sqrt(3) / 2;

export type Point = readonly [x: number, y: number, z: number];

/** Khối hộp: góc sau (x, y, z), rộng theo x, sâu theo y, cao theo z. */
export interface Box {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  accent?: boolean;
}

/** Phép chiếu isometric. x đi xuống bên phải, y đi xuống bên trái, z đi lên. */
export function project([x, y, z]: Point): [number, number] {
  return [round((x - y) * COS30 * UNIT), round(((x + y) / 2 - z) * UNIT)];
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

export function path(...points: Point[]): string {
  return `M${points.map((point) => project(point).join(' ')).join('L')}Z`;
}

/** Ba mặt nhìn thấy được của khối hộp. */
export function faces({ x, y, z, w, d, h }: Box) {
  const [x2, y2, z2] = [x + w, y + d, z + h];
  return {
    top: path([x, y, z2], [x2, y, z2], [x2, y2, z2], [x, y2, z2]),
    left: path([x, y2, z], [x2, y2, z], [x2, y2, z2], [x, y2, z2]),
    right: path([x2, y, z], [x2, y2, z], [x2, y2, z2], [x2, y, z2]),
  };
}

/** Ma trận để đặt chữ nằm trên mặt đất, chạy dọc trục x. */
export function groundText(at: Point): string {
  const [tx, ty] = project(at);
  return `matrix(${round3(COS30)} 0.5 ${round3(-COS30)} 0.5 ${tx} ${ty})`;
}

function round3(value: number) {
  return Math.round(value * 1000) / 1000;
}

const EPSILON = 1e-6;

/** `a` nằm hẳn phía sau `b` nên phải vẽ trước. */
function isBehind(a: Box, b: Box) {
  return a.x + a.w <= b.x + EPSILON || a.y + a.d <= b.y + EPSILON || a.z + a.h <= b.z + EPSILON;
}

/** Xếp các khối không giao nhau theo thứ tự vẽ từ sau ra trước. */
export function sortBoxes(boxes: Box[]): Box[] {
  const rest = [...boxes];
  const sorted: Box[] = [];
  while (rest.length > 0) {
    const index = rest.findIndex((box) => rest.every((other) => other === box || isBehind(box, other) || !isBehind(other, box)));
    sorted.push(...rest.splice(Math.max(index, 0), 1));
  }
  return sorted;
}
