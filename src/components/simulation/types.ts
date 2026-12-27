/** Màu của chấm: vàng, xanh lục, đỏ, xanh dương, tím. Nghĩa cụ thể của từng màu ghi ở `legend`. */
export type PacketKind = 'request' | 'response' | 'error' | 'write' | 'other';

export type NodeShape =
  | 'users'
  | 'client'
  | 'server'
  | 'balancer'
  | 'gate'
  | 'cache'
  | 'database'
  | 'queue'
  | 'worker'
  | 'storage'
  | 'cdn'
  | 'external'
  | 'lock';

export interface SimulationNode {
  id: string;
  label: string;
  shape: NodeShape;
  /** Tâm của khối trên mặt đất, tính bằng ô. x đi xuống bên phải, y đi xuống bên trái. Khung hình tự co cho vừa. */
  at: readonly [x: number, y: number];
  /** Khối nhỏ, dùng khi có từ 5 khối trở lên. */
  small?: boolean;
}

/** Một chặng: chấm đi từ khối này sang khối kia. */
export type Leg = readonly [from: string, to: string, kind: PacketKind];

export interface NodeState {
  /** Ghi chú nhỏ phía trên khối, ví dụ "tên cũ". Tối đa khoảng 18 ký tự. */
  note?: string;
  /** Mức tải tính theo phần trăm, hiện thành thanh "CPU 95%". */
  load?: number;
  /** Khối đang có vấn đề, tô đỏ. */
  bad?: boolean;
  /** Khối đã chết hoặc bị tắt, mờ đi và mất màu. */
  off?: boolean;
}

export interface Metric {
  value: string;
  tone?: 'good' | 'bad';
}

export interface SimulationStep {
  /** Tên ngắn trên thanh các bước, tối đa 14 ký tự. */
  name: string;
  title: string;
  /** Một hoặc hai đoạn. Chữ trong dấu backtick hiện thành code. */
  text: string[];
  /** Chỉ những khối có tên ở đây mới hiện trong bước này. */
  nodes: Record<string, NodeState>;
  /** Mỗi hành trình là một request đi qua nhiều chặng liên tiếp, mỗi chặng 720 ms. Cả bước lặp lại liên tục. */
  journeys: Leg[][];
  /** Khoảng cách giữa hai hành trình liền nhau, mili giây. 0 là cùng lúc. */
  gap: number;
  /** Muốn đặt giờ riêng cho từng hành trình thì ghi ở đây thay cho `gap`. */
  starts?: number[];
  metrics: Metric[];
}

export interface Simulation {
  title: string;
  /** Các giả định đứng sau những con số, luôn hiện cho người đọc. */
  assumption: string;
  nodes: SimulationNode[];
  /** 2 đến 4 chỉ số, cùng thứ tự với `metrics` của mỗi bước. */
  metricLabels: string[];
  legend: Partial<Record<PacketKind, string>>;
  steps: SimulationStep[];
}
