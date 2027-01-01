import { type Box, faces, project } from './iso';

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
