import { layoutSequence } from './sequence.ts';

const TIP = 'M-8 -4.5L-1 0L-8 4.5';

export function SequenceDiagram({ source }: { source: string }) {
  const { width, height, participants, boxWidth, steps, caption } = layoutSequence(source);
  const nameAt = (x: number) => participants.find((person) => person.x === x)?.label;

  return (
    <figure className="diagram">
      <div className="diagram-scroll" tabIndex={0} role="group" aria-label={`Sơ đồ trình tự: ${caption}`}>
        <svg className="diagram-svg" viewBox={`0 0 ${width} ${height}`} aria-hidden>
          {participants.map(({ id, label, x }) => (
            <g key={id} className="flow-node">
              <line className="sequence-life" x1={x} x2={x} y1={38} y2={height - 2} />
              <rect x={x - boxWidth / 2} y={2} width={boxWidth} height={34} rx="8" />
              <text className="flow-name" x={x} y={24} textAnchor="middle">
                {label}
              </text>
            </g>
          ))}
          {steps.map((step, i) => {
            if (step.type === 'note') {
              return (
                <g key={i} className="sequence-note" data-tone={step.tone}>
                  <rect x={step.left} y={step.y} width={step.width} height={step.height} rx="6" />
                  {step.lines.map((line, n) => (
                    <text key={n} x={step.left + step.width / 2} y={step.y + 20 + n * 18} textAnchor="middle">
                      {line}
                    </text>
                  ))}
                </g>
              );
            }
            const { from, to, label, reply, self, y } = step;
            const lineKind = reply ? 'creates' : 'uses';
            if (self) {
              return (
                <g key={i}>
                  <path className="diagram-line" data-kind={lineKind} d={`M${from} ${y - 16}H${from + 30}V${y}H${from + 2}`} />
                  <path className="diagram-tip-open" d={TIP} transform={`translate(${from} ${y}) rotate(180)`} />
                  <text className="flow-label" x={from + 38} y={y - 4}>
                    {label}
                  </text>
                </g>
              );
            }
            return (
              <g key={i}>
                <path className="diagram-line" data-kind={lineKind} d={`M${from} ${y}H${to}`} />
                <path className="diagram-tip-open" d={TIP} transform={`translate(${to} ${y}) rotate(${to > from ? 0 : 180})`} />
                <text className="flow-label" x={(from + to) / 2} y={y - 8} textAnchor="middle">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <ol className="diagram-sr">
        {steps.map((step, i) => (
          <li key={i}>
            {step.type === 'note' ? step.lines.join(' ') : `${nameAt(step.from)} tới ${nameAt(step.to)}: ${step.label}`}
          </li>
        ))}
      </ol>
      <figcaption className="diagram-foot">
        <p className="diagram-caption">{caption}</p>
      </figcaption>
    </figure>
  );
}
