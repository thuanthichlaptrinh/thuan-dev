import type { ReactNode } from 'react';

/** Bốn tông của một viên gạch, đổi theo data-group và theme. */
export const G = 'var(--g)';
export const D = 'var(--g-deep)';
export const S = 'var(--g-soft)';
export const W = 'var(--surface)';

/** Lặp một hình quanh tâm viên gạch. `render` nhận chỉ số để đổi màu từng bản. */
export function Spin({ n, from = 0, render }: { n: number; from?: number; render: (i: number) => ReactNode }) {
  return Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${from + (360 / n) * i} 48 48)`}>
      {render(i)}
    </g>
  ));
}

/** Hoa văn góc: mọi viên dùng cùng bán kính nên bốn viên cạnh nhau ghép thành một vòng tròn. */
export function Corners({ outer, inner }: { outer: string; inner: string }) {
  return (
    <Spin
      n={4}
      render={() => (
        <>
          <path d="M0 0H17A17 17 0 0 1 0 17Z" fill={outer} />
          <path d="M0 0H8A8 8 0 0 1 0 8Z" fill={inner} />
        </>
      )}
    />
  );
}

export function Diamond({ x = 48, y = 48, r, fill }: { x?: number; y?: number; r: number; fill: string }) {
  return <path d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} fill={fill} />;
}

export function Square({ x = 48, y = 48, r, fill }: { x?: number; y?: number; r: number; fill: string }) {
  return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={fill} />;
}

export function Disc({ x = 48, y = 48, r, fill }: { x?: number; y?: number; r: number; fill: string }) {
  return <circle cx={x} cy={y} r={r} fill={fill} />;
}

/** Sao tám cánh: hai hình vuông lệch nhau 45 độ. */
export function Star({ x = 48, y = 48, r, fill }: { x?: number; y?: number; r: number; fill: string }) {
  return (
    <>
      <Diamond x={x} y={y} r={r} fill={fill} />
      <Square x={x} y={y} r={r * Math.SQRT1_2} fill={fill} />
    </>
  );
}

/** Nửa thoi ở giữa mỗi cạnh, ghép với viên bên cạnh thành một hình thoi. */
export function EdgeDiamonds({ r, fill, sides = 4 }: { r: number; fill: string; sides?: 2 | 4 }) {
  return <Spin n={sides} render={() => <path d={`M${48 - r} 0H${48 + r}L48 ${r}Z`} fill={fill} />} />;
}
