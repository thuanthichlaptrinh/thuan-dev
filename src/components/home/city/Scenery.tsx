import type { ReactNode } from 'react';
import { type Box, faces, groundText, path, type Point, project, sortBoxes } from './iso';

export function Solid({ box, className = '' }: { box: Box; className?: string }) {
  const { top, left, right } = faces(box);
  return (
    <g className={`${className} ${box.accent ? 'iso-accent' : ''}`}>
      <path className="iso-left" d={left} />
      <path className="iso-right" d={right} />
      <path className="iso-top" d={top} />
    </g>
  );
}

const box = (x: number, y: number, z: number, w: number, d: number, h: number): Box => ({ x, y, z, w, d, h });

export function Plate({ x, y, w, d, label, at, open }: { x: number; y: number; w: number; d: number; label: string; at: Point; open?: boolean }) {
  return (
    <g>
      <Solid box={box(x, y, -0.16, w, d, 0.16)} className="iso-plate" />
      <text transform={groundText(at)} className={`iso-label ${open ? 'iso-label-open' : ''}`}>
        {label}
      </text>
    </g>
  );
}

function Island({ x, y, label, open, children }: { x: number; y: number; label: string; open?: boolean; children: ReactNode }) {
  const [tx, ty] = project([x, y, 0]);
  return (
    <g transform={`translate(${tx} ${ty})`}>
      <Plate x={0} y={0} w={2.8} d={2.8} label={label} at={[0.18, 2.62, 0]} open={open} />
      <g className={open ? 'iso-model' : ''}>{children}</g>
    </g>
  );
}

/** Cửa sổ trình duyệt và điện thoại, mặt trước nằm trên mặt phẳng y = y2. */
function WebAndApp() {
  const screen = (y: number, x1: number, z1: number, x2: number, z2: number) => path([x1, y, z1], [x2, y, z1], [x2, y, z2], [x1, y, z2]);
  return (
    <>
      <Solid box={box(0.35, 0.75, 0, 2.05, 0.16, 1.4)} />
      <path className="iso-line-fill" d={screen(0.91, 0.35, 1.2, 2.4, 1.4)} />
      <path className="iso-line-fill" d={screen(0.91, 0.52, 0.66, 1.3, 1.04)} />
      <path className="iso-line-fill" d={screen(0.91, 1.48, 0.94, 2.22, 1.04)} />
      <path className="iso-line-fill" d={screen(0.91, 1.48, 0.74, 2, 0.84)} />
      <path className="iso-line-fill" d={screen(0.91, 0.52, 0.18, 2.22, 0.5)} />
      <Solid box={box(1.75, 1.6, 0, 0.56, 0.12, 0.98)} />
      <path className="iso-line-fill" d={screen(1.72, 1.83, 0.3, 2.23, 0.86)} />
      <path className="iso-line-fill" d={screen(1.72, 1.96, 0.1, 2.1, 0.2)} />
    </>
  );
}

export function Cylinder({ x, y, r, h }: { x: number; y: number; r: number; h: number }) {
  const [cx, bottom] = project([x, y, 0]);
  const [, top] = project([x, y, h]);
  // Hình tròn trên mặt đất chiếu thành elip tỉ lệ √3 : 1
  const rx = r * 57 * 1.2247;
  const ry = rx / Math.sqrt(3);
  const ring = (at: number) => `M${cx - rx} ${at}A${rx} ${ry} 0 0 0 ${cx + rx} ${at}`;
  return (
    <g className="iso-accent">
      <path className="iso-left" d={`${ring(bottom)}V${top}H${cx - rx}Z`} />
      <ellipse className="iso-top" cx={cx} cy={top} rx={rx} ry={ry} />
      {[1 / 3, 2 / 3].map((t) => (
        <path key={t} className="iso-line" d={ring(bottom + (top - bottom) * t)} />
      ))}
    </g>
  );
}

/** Hai tủ máy chủ và một database. */
function SystemDesign() {
  const racks: Box[] = [box(0.35, 0.35, 0, 0.8, 0.8, 1.5), { ...box(1.55, 0.35, 0, 0.8, 0.8, 1.15), accent: true }];
  return (
    <>
      <path className="iso-line" d={`M${project([1.35, 1.85, 0]).join(' ')}L${project([1.95, 1.85, 0]).join(' ')}L${project([1.95, 1.15, 0]).join(' ')}`} />
      {sortBoxes(racks).map((rack) => (
        <g key={rack.x}>
          <Solid box={rack} />
          {Array.from({ length: Math.floor(rack.h / 0.28) }, (_, i) => 0.16 + i * 0.28).map((z) => (
            <path key={z} className="iso-line-fill" d={path([rack.x + 0.1, 1.15, z], [rack.x + 0.7, 1.15, z], [rack.x + 0.7, 1.15, z + 0.1], [rack.x + 0.1, 1.15, z + 0.1])} />
          ))}
        </g>
      ))}
      <Cylinder x={1.35} y={1.85} r={0.34} h={0.62} />
    </>
  );
}

const LAYERS: Point[][] = [
  [0.55, 1.2, 1.85].map((y): Point => [0.45, y, 0.55]),
  [0.35, 0.9, 1.45, 2].map((y): Point => [1.35, y, 0.9]),
  [0.85, 1.5].map((y): Point => [2.25, y, 0.55]),
];

/** Mạng nơ-ron ba lớp. */
function AiEngineer() {
  const nodes = LAYERS.flat();
  return (
    <>
      {nodes.map(([x, y, z]) => (
        <path key={`${x}-${y}`} className="iso-line" d={`M${project([x, y, 0]).join(' ')}L${project([x, y, z]).join(' ')}`} />
      ))}
      {LAYERS.slice(0, -1).flatMap((layer, i) =>
        layer.flatMap((from) =>
          (LAYERS[i + 1] ?? []).map((to) => (
            <path key={`${from}-${to}`} className="iso-line iso-line-soft" d={`M${project(from).join(' ')}L${project(to).join(' ')}`} />
          )),
        ),
      )}
      {nodes.map((node) => {
        const [cx, cy] = project(node);
        return <circle key={`${node}`} className="iso-node" cx={cx} cy={cy} r={8} />;
      })}
    </>
  );
}

/** Khu System Design, đứng sau cùng nên vẽ trước. */
export function SystemIsland() {
  return (
    <Island x={-3.4} y={-3.4} label="System Design" open>
      <SystemDesign />
    </Island>
  );
}

/** Hai khu chưa có bài và các đường nối. */
export function Scenery() {
  return (
    <g aria-hidden>
      <path className="iso-road" d={path([-0.6, -2.2, -0.08], [1.2, -2.2, -0.08], [1.2, -1.8, -0.08], [-0.6, -1.8, -0.08])} />
      <path className="iso-road" d={path([-2.2, -0.6, -0.08], [-1.8, -0.6, -0.08], [-1.8, 1.2, -0.08], [-2.2, 1.2, -0.08])} />
      <Island x={1.2} y={-3.4} label="AI Engineer">
        <AiEngineer />
      </Island>
      <Island x={-3.4} y={1.2} label="Web và App">
        <WebAndApp />
      </Island>
      <path className="iso-road" d={path([2.4, -0.6, -0.08], [2.8, -0.6, -0.08], [2.8, -0.15, -0.08], [2.4, -0.15, -0.08])} />
      <path className="iso-road" d={path([-0.6, 2.4, -0.08], [-0.15, 2.4, -0.08], [-0.15, 2.8, -0.08], [-0.6, 2.8, -0.08])} />
    </g>
  );
}
