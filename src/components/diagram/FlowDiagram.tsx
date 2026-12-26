import { Cloud, Cog, Database, Globe, HardDrive, Layers, type LucideIcon, Monitor, Server, Split, Zap } from 'lucide-react';
import { DiagramMotion } from './DiagramMotion';
import { MovingDot } from './MovingDot';
import { type FlowKind, layoutFlow } from './flow.ts';

const ICONS: Record<FlowKind, LucideIcon> = {
  client: Monitor,
  balancer: Split,
  service: Server,
  worker: Cog,
  database: Database,
  cache: Zap,
  queue: Layers,
  storage: HardDrive,
  cdn: Globe,
  external: Cloud,
};

const ARROW = { sync: 'gọi và chờ trả lời', async: 'gửi rồi đi tiếp', both: 'hai chiều' } as const;
const TIP = 'M-8 -4.5L-1 0L-8 4.5';

export function FlowDiagram({ source }: { source: string }) {
  const { width, height, nodeWidth, nodeHeight, nodes, edges, depths, caption } = layoutFlow(source);
  const labelOf = new Map(nodes.map(({ id, label }) => [id, label]));
  const kinds = (['sync', 'async', 'both'] as const).filter((kind) => edges.some((edge) => edge.kind === kind));

  return (
    <figure className="diagram">
      <div className="diagram-scroll" tabIndex={0} role="group" aria-label={`Sơ đồ: ${caption}`}>
        <div className="diagram-canvas">
          <svg className="diagram-svg" viewBox={`0 0 ${width} ${height}`} aria-hidden>
            {edges.map((edge) => {
              const [start, next] = edge.points as [[number, number], [number, number]];
              const back = (Math.atan2(start[1] - next[1], start[0] - next[0]) * 180) / Math.PI;
              return (
                <g key={edge.key}>
                  <path className="diagram-line" data-kind={edge.kind === 'async' ? 'creates' : 'uses'} d={edge.path} />
                  <path className="diagram-tip-open" d={TIP} transform={`translate(${edge.tip[0]} ${edge.tip[1]}) rotate(${edge.angle})`} />
                  {edge.kind === 'both' && <path className="diagram-tip-open" d={TIP} transform={`translate(${start[0]} ${start[1]}) rotate(${back})`} />}
                </g>
              );
            })}
            {nodes.map((node) => {
              const Icon = ICONS[node.kind];
              const top = node.note ? 9 : 16;
              return (
                <g key={node.id} className="flow-node" data-main={node.main || undefined} transform={`translate(${node.x} ${node.y})`}>
                  <rect width={nodeWidth} height={nodeHeight} rx="8" />
                  <Icon x={nodeWidth / 2 - 9} y={top} width={18} height={18} strokeWidth={1.75} />
                  <text className="flow-name" x={nodeWidth / 2} y={top + 35} textAnchor="middle">
                    {node.label}
                  </text>
                  {node.note && (
                    <text className="flow-note" x={nodeWidth / 2} y={top + 53} textAnchor="middle">
                      {node.note}
                    </text>
                  )}
                </g>
              );
            })}
            {edges.map(
              (edge) =>
                edge.labelAt && (
                  <text key={edge.key} className="flow-label" x={edge.labelAt.x} y={edge.labelAt.y} textAnchor={edge.labelAt.anchor}>
                    {edge.label}
                  </text>
                ),
            )}
          </svg>
          {edges.map((edge, index) => {
            const { points, kind } = edge;
            const both = kind === 'both';
            return (
              <MovingDot
                key={edge.key}
                points={both ? [...points, ...[...points].reverse().slice(1)] : points}
                start={depths[index]! * 800}
                travel={both ? 2400 : 1200}
                cycle={4800}
              />
            );
          })}
        </div>
      </div>
      <ul className="diagram-sr">
        {edges.map((edge) => (
          <li key={edge.key}>
            {labelOf.get(edge.from)} tới {labelOf.get(edge.to)}: {edge.label ?? ARROW[edge.kind]}
          </li>
        ))}
      </ul>
      <figcaption className="diagram-foot">
        <div className="diagram-foot-row">
          <p className="diagram-caption">{caption}</p>
          <DiagramMotion />
        </div>
        {kinds.length > 1 && (
          <ul className="diagram-legend" aria-hidden>
            {kinds.map((kind) => (
              <li key={kind}>
                <svg width="34" height="12" viewBox="0 0 34 12">
                  <path className="diagram-line" data-kind={kind === 'async' ? 'creates' : 'uses'} d="M1 6H32" />
                  <path className="diagram-tip-open" d="M25 1.5L33 6L25 10.5" />
                  {kind === 'both' && <path className="diagram-tip-open" d="M9 1.5L1 6L9 10.5" />}
                </svg>
                {ARROW[kind]}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}
