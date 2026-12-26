'use client';

import { useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import type { Stereotypes } from '@/lib/localize-diagram';
import type { Layout, PlacedEdge, PlacedNode } from './layout';

interface Props {
  layout: Layout;
  label: string;
  stereotypes: Stereotypes;
}

export function DiagramView({ layout, label, stereotypes }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const { width, height, nodeWidth, nodeHeight, nodes, edges } = layout;

  const touches = (e: PlacedEdge) => e.from === active || e.to === active;
  const lit = new Set(active ? [active, ...edges.filter(touches).flatMap((e) => [e.from, e.to])] : []);
  const stateOf = (on: boolean) => (active === null ? undefined : on ? 'lit' : 'dim');
  // Đường được làm nổi vẽ sau cùng để không bị đường mờ đè lên.
  const drawn = active ? [...edges].sort((a, b) => Number(touches(a)) - Number(touches(b))) : edges;

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    if (event.key === 'Escape') setActive(null);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActive((current) => (current === id ? null : id));
    }
  };

  return (
    <div className="diagram-scroll">
      <svg className="diagram-svg" viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label}>
        {drawn.map((e) => (
          <g key={e.key} className="diagram-edge" data-state={stateOf(touches(e))} aria-hidden="true">
            <path className="diagram-line" data-kind={e.kind} d={e.path} />
            <g transform={`translate(${e.tip[0]} ${e.tip[1]}) rotate(${e.angle})`}>
              {e.kind === 'implements' || e.kind === 'extends' ? (
                <path className="diagram-tip-hollow" d="M-1 0L-12 -6V6Z" />
              ) : (
                <path className="diagram-tip-open" d="M-9 -5L-1 0L-9 5" />
              )}
            </g>
            {e.labelAt && (
              <text className="diagram-label" x={e.labelAt.x} y={e.labelAt.y} textAnchor={e.labelAt.anchor}>
                {e.label}
              </text>
            )}
          </g>
        ))}

        {nodes.map((n) => (
          <g
            key={n.id}
            className="diagram-node"
            data-kind={n.kind}
            data-state={stateOf(lit.has(n.id))}
            data-active={active === n.id || undefined}
            transform={`translate(${n.x} ${n.y})`}
            tabIndex={0}
            role="button"
            aria-pressed={active === n.id}
            aria-label={`${n.label}, vai ${n.role}${n.kind === 'class' ? '' : `, ${n.kind}`}`}
            onPointerEnter={(event: PointerEvent) => event.pointerType === 'mouse' && setActive(n.id)}
            onPointerLeave={(event: PointerEvent) => event.pointerType === 'mouse' && setActive(null)}
            onPointerUp={(event: PointerEvent) =>
              event.pointerType !== 'mouse' && setActive((current) => (current === n.id ? null : n.id))
            }
            onFocus={(event) => event.currentTarget.matches(':focus-visible') && setActive(n.id)}
            onBlur={() => setActive(null)}
            onKeyDown={(event) => onKeyDown(event, n.id)}
          >
            <rect width={nodeWidth} height={nodeHeight} rx="8" />
            <NodeText node={n} stereotype={stereotypes[n.kind]} center={nodeWidth / 2} height={nodeHeight} />
          </g>
        ))}
      </svg>
    </div>
  );
}

function NodeText({ node, stereotype, center, height }: { node: PlacedNode; stereotype: string; center: number; height: number }) {
  const lines = [
    { className: 'diagram-role', text: node.role },
    { className: 'diagram-stereotype', text: stereotype },
    { className: 'diagram-name', text: node.label },
    { className: 'diagram-member', text: node.member },
  ].filter((line) => line.text);
  const step = 18;
  const first = (height - (lines.length - 1) * step) / 2 + 4.5;

  return lines.map((line, i) => (
    <text key={line.className} className={line.className} x={center} y={first + i * step} textAnchor="middle">
      {line.text}
    </text>
  ));
}
