interface Props {
  points: (readonly [number, number])[];
  /** Tính bằng mili giây: bắt đầu lúc nào trong vòng, đi trong bao lâu, cả vòng dài bao nhiêu. */
  start: number;
  travel: number;
  cycle: number;
}

/** Chấm chạy theo mũi tên. Là phần tử HTML nằm trên sơ đồ; DiagramMotion.tsx tạo chuyển động từ các thuộc tính này. */
export function MovingDot({ points, start, travel, cycle }: Props) {
  return (
    <span aria-hidden className="diagram-dot" data-points={points.map((point) => point.join()).join(' ')} data-start={start} data-travel={travel} data-cycle={cycle} />
  );
}
