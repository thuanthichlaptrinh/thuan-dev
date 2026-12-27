import { useSyncExternalStore } from 'react';

const KEY = 'motion';
const EVENT = 'motion-changed';

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function isOn() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setMotion(on: boolean) {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'off');
  } catch {
    return; // Trình duyệt chặn lưu trữ
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Cho một chấm đi dọc mũi tên. Chỉ đổi transform và opacity để card đồ họa tự xử lý, không phải vẽ lại sơ đồ. */
export function animateDot(dot: HTMLElement): Animation[] {
  const { points: text = '', start, travel, cycle } = dot.dataset;
  const points = text.split(' ').map((point) => point.split(',').map(Number) as [number, number]);
  const share = Number(travel) / Number(cycle);
  const lengths = points.map(([x, y], i) => (i === 0 ? 0 : Math.hypot(x - points[i - 1]![0], y - points[i - 1]![1])));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;

  let gone = 0;
  const path = points.map(([x, y], i) => {
    gone += lengths[i]!;
    return { transform: `translate(${x}px, ${y}px)`, offset: (gone / total) * share };
  });
  const [endX, endY] = points.at(-1)!;
  const timing = { duration: Number(cycle), delay: Number(start), iterations: Infinity };
  return [
    dot.animate([...path, { transform: `translate(${endX}px, ${endY}px)`, offset: 1 }], timing),
    dot.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: share * 0.1 },
        { opacity: 1, offset: share * 0.9 },
        { opacity: 0, offset: share },
        { opacity: 0, offset: 1 },
      ],
      timing,
    ),
  ];
}

/** Người đọc có đang cho sơ đồ chuyển động hay không. Dùng chung cho mọi sơ đồ và mô phỏng. */
export const useMotion = () => useSyncExternalStore(subscribe, isOn, () => true);

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
