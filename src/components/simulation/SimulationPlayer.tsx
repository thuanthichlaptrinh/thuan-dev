'use client';

import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { InlineCode } from '@/components/InlineCode';
import { setMotion, useMotion } from '@/components/diagram/motion';
import { Stage } from './Stage';
import type { PacketKind, Simulation } from './types';

/** Mô phỏng đi theo từng bước. Đặt trong bài bằng khối ```simulation. */
export function SimulationPlayer({ simulation }: { simulation: Simulation }) {
  const [index, setIndex] = useState(0);
  const on = useMotion();

  const { title, assumption, steps, metricLabels, legend } = simulation;
  const step = steps[index]!;
  const next = steps[index + 1];
  const used = new Set(step.journeys.flat().map(([, , kind]) => kind));

  return (
    <section className="sim" aria-label={`Mô phỏng: ${title}`}>
      <header className="sim-head">
        <p>{title}</p>
        <button type="button" className="diagram-motion" onClick={() => setMotion(!on)}>
          {on ? <Pause aria-hidden size={13} /> : <Play aria-hidden size={13} />}
          {on ? 'Dừng' : 'Chạy'}
        </button>
      </header>

      <dl className="sim-metrics" style={{ '--count': metricLabels.length } as CSSProperties}>
        {step.metrics.map(({ value, tone }, i) => (
          <div key={metricLabels[i]} data-tone={tone}>
            <dt>{metricLabels[i]}</dt>
            {/* key đổi theo giá trị để số vừa đổi được làm nổi trong chốc lát */}
            <dd key={value}>{value}</dd>
          </div>
        ))}
      </dl>

      <Stage simulation={simulation} step={step} stepIndex={index} />

      <ul className="sim-legend" aria-hidden>
        {(Object.entries(legend) as [PacketKind, string][]).map(([kind, label]) => (
          <li key={kind} data-off={!used.has(kind) || undefined}>
            <span className="sim-dot" data-kind={kind} />
            {label}
          </li>
        ))}
      </ul>

      <ol className="sim-steps">
        {steps.map(({ name: stepName }, i) => (
          <li key={stepName} data-done={i < index || undefined}>
            <button type="button" aria-current={i === index ? 'step' : undefined} aria-label={`Bước ${i + 1}: ${stepName}`} onClick={() => setIndex(i)}>
              <span>{i + 1}</span>
              <span className="sim-step-name">{stepName}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="sim-body">
        <div aria-live="polite" className="sim-text">
          <p className="sim-title">
            <span>
              Bước {index + 1}/{steps.length}
            </span>
            {step.title}
          </p>
          {step.text.map((paragraph) => (
            <p key={paragraph}>
              <InlineCode text={paragraph} />
            </p>
          ))}
        </div>
        <div className="sim-actions">
          <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ArrowLeft aria-hidden size={16} />
            Lùi lại
          </button>
          {next ? (
            <button type="button" className="sim-next" onClick={() => setIndex(index + 1)}>
              Tiếp: {next.name}
              <ArrowRight aria-hidden size={16} />
            </button>
          ) : (
            <button type="button" className="sim-next" onClick={() => setIndex(0)}>
              <RotateCcw aria-hidden size={16} />
              Xem lại từ đầu
            </button>
          )}
        </div>
      </div>
      <p className="sim-assumption">{assumption}</p>
    </section>
  );
}
