import { SimulationPlayer } from './SimulationPlayer';
import type { Simulation } from './types';

/** Khối ```simulation trong Markdown. Chỉ dữ liệu của mô phỏng này được gửi xuống trình duyệt. */
export async function SimulationBlock({ source }: { source: string }) {
  const { default: simulation } = (await import(`./data/${source.trim()}.ts`)) as { default: Simulation };
  return <SimulationPlayer simulation={simulation} />;
}
