'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'tasks';
const EVENT = 'tasks-changed';

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

/** Checkbox trong lộ trình. Trạng thái lưu trên trình duyệt của người học. */
export function TaskCheckbox({ task }: { task: string }) {
  const checked = useSyncExternalStore(
    subscribe,
    () => read().includes(task),
    () => false,
  );

  function toggle() {
    const rest = read().filter((item) => item !== task);
    try {
      localStorage.setItem(KEY, JSON.stringify(checked ? rest : [...rest, task]));
    } catch {
      return; // Trình duyệt chặn lưu trữ
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return <input type="checkbox" checked={checked} onChange={toggle} aria-label={task} />;
}
