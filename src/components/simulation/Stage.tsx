'use client';

import { Cloud, Cog, DoorOpen, Globe, HardDrive, Layers, Lock, type LucideIcon, Monitor, Server, Split, Zap } from 'lucide-react';
import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animateDot, prefersStill, useMotion } from '@/components/diagram/motion';
import { faces, path, project } from '@/components/home/city/iso';
import { Cylinder } from '@/components/home/city/Scenery';
import { createScene, factorOf, labelPoints, LEG_MS, routeBetween, type Scene, schedule, SIZE, WIDTH } from './geometry';
import type { NodeShape, Simulation, SimulationStep } from './types';

/** Màu của mỗi loại khối, theo data-group trong globals.css. */
const GROUP: Record<NodeShape, string> = {
  users: 'guide',
  client: 'guide',
  server: 'foundation',
  balancer: 'case',
  gate: 'case',
  cache: 'scaling',
  database: 'data',
  queue: 'scaling',
  worker: 'foundation',
  storage: 'data',
  cdn: 'case',
  external: 'case',
  lock: 'scaling',
};

const ICONS: Partial<Record<NodeShape, LucideIcon>> = {
  client: Monitor,
  server: Server,
  balancer: Split,
  gate: DoorOpen,
  cache: Zap,
  queue: Layers,
  worker: Cog,
  storage: HardDrive,
  cdn: Globe,
  external: Cloud,
  lock: Lock,
};

const PEOPLE = [-0.62, 0, 0.62].flatMap((y) => [-0.62, 0, 0.62].map((x) => [x, y] as const)).sort((a, b) => a[0] + a[1] - b[0] - b[1]);

function Shape({ shape }: { shape: NodeShape }) {
  const { half, height } = SIZE[shape];
  if (shape === 'database') return <Cylinder x={0} y={0} r={half} h={height} />;

  const { top, left, right } = faces({ x: -half, y: -half, z: 0, w: half * 2, d: half * 2, h: height });
  const Icon = ICONS[shape];
  const [iconX, iconY] = project([0, 0, height]);
  return (
    <>
      <g className={shape === 'users' ? undefined : 'iso-accent'}>
        <path className="iso-left" d={left} />
        <path className="iso-right" d={right} />
        <path className="iso-top" d={top} />
      </g>
      {shape === 'server' &&
        [0.22, 0.52, 0.82].map((z) => (
          <path key={z} className="sim-slot" d={path([-0.55, half, z], [0.55, half, z], [0.55, half, z + 0.13], [-0.55, half, z + 0.13])} />
        ))}
      {Icon && (
        // Biểu tượng nằm trên mặt trên của khối
        <g transform={`matrix(0.866 0.5 -0.866 0.5 ${iconX} ${iconY})`} className="sim-icon">
          <Icon x={-17} y={-17} width={34} height={34} strokeWidth={2} />
        </g>
      )}
      {shape === 'users' &&
        PEOPLE.map(([x, y], i) => {
          const [cx, cy] = project([x, y, height]);
          return (
            <g key={i} className="sim-person" data-tint={i % 3}>
              <path d={`M${cx - 6.5} ${cy}V${cy - 13}a6.5 6.5 0 0 1 13 0V${cy}a6.5 3.6 0 0 1 -13 0Z`} />
              <circle cx={cx} cy={cy - 25} r={5.5} />
            </g>
          );
        })}
    </>
  );
}

function Floor({ place }: Scene) {
  const lines = Array.from({ length: 25 }, (_, i) => i - 12);
  const line = (a: [number, number], b: [number, number]) => `M${a.join(' ')}L${b.join(' ')}`;
  return (
    <g className="sim-floor">
      {lines.map((n) => (
        <path key={n} d={`${line(place(n, -12), place(n, 12))}${line(place(-12, n), place(12, n))}`} />
      ))}
    </g>
  );
}

export function Stage({ simulation, step, stepIndex }: { simulation: Simulation; step: SimulationStep; stepIndex: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const on = useMotion();

  const scene = useMemo(() => createScene(simulation), [simulation]);
  // Khối gần người xem vẽ sau để che khối phía xa
  const ordered = useMemo(() => [...simulation.nodes].sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1]), [simulation]);
  const { legs, cycle } = schedule(step);
  const links = [...new Map(legs.map(({ from, to }) => [[from, to].sort().join(), [from, to] as const])).values()];

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const update = () => setZoom(element.clientWidth / WIDTH);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !on || prefersStill()) return;
    let animations: Animation[] = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) animations.forEach((animation) => animation.pause());
      else if (animations.length > 0) animations.forEach((animation) => animation.play());
      else animations = [...element.querySelectorAll<HTMLElement>('.diagram-dot')].flatMap(animateDot);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [on, stepIndex]);

  const percent = ([x, y]: [number, number]) => {
    const left = (x / WIDTH) * 100;
    // Trên màn hình hẹp, nhãn gần mép lùi vào trong thay vì canh giữa khối
    const inward = Math.max(0, 24 - left) * -2.2 + Math.max(0, left - 76) * 2.2;
    return { left: `${left}%`, top: `${(y / scene.height) * 100}%`, '--shift': `${Math.max(-95, Math.min(-5, -50 - inward))}%` } as CSSProperties;
  };

  return (
    <div ref={frame} className="sim-stage" style={{ aspectRatio: `${WIDTH} / ${scene.height}` }} aria-hidden>
      <svg viewBox={`0 0 ${WIDTH} ${scene.height}`} className="iso">
        <Floor {...scene} />
        {links.map(([from, to]) => (
          <path key={`${from}-${to}`} className="sim-link" d={`M${routeBetween(simulation, scene, step, from, to).map((point) => point.join(' ')).join('L')}`} />
        ))}
        {ordered.map((node) => {
          const state = step.nodes[node.id];
          const [x, y] = scene.place(...node.at);
          return (
            <g
              key={node.id}
              className="sim-node iso-item"
              data-hidden={!state || undefined}
              data-state={state?.off ? 'off' : 'idle'}
              data-group={state?.bad ? 'reliability' : GROUP[node.shape]}
            >
              <g transform={`translate(${x} ${y}) scale(${scene.scale * factorOf(node)})`}>
                <Shape shape={node.shape} />
              </g>
            </g>
          );
        })}
      </svg>
      <div ref={canvas} className="sim-canvas" style={{ width: WIDTH, height: scene.height, scale: zoom }}>
        {legs.map(({ key, from, to, kind, start }) => (
          <span
            key={`${stepIndex}-${key}`}
            className="diagram-dot sim-dot"
            data-kind={kind}
            data-points={routeBetween(simulation, scene, step, from, to).map((point) => point.join()).join(' ')}
            data-start={start}
            data-travel={LEG_MS}
            data-cycle={cycle}
          />
        ))}
      </div>
      {ordered.map((node) => {
        const state = step.nodes[node.id];
        if (!state) return null;
        const { name, note } = labelPoints(scene, node);
        return (
          <div key={node.id}>
            {(state.note || state.load !== undefined) && (
              <span className="sim-note" data-bad={state.bad || undefined} style={percent(note)}>
                {state.note}
                {state.load !== undefined && (
                  <>
                    <span className="sim-load">
                      <span style={{ width: `${state.load}%` }} />
                    </span>
                    CPU {state.load}%
                  </>
                )}
              </span>
            )}
            <span className="sim-name" data-off={state.off || undefined} style={percent(name)}>
              {node.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
