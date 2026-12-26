import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

/** Ngoài Java, Snapshot là class riêng chứ không nằm trong Editor. */
const separateSnapshot = (caption: string): Diagram => ({
  cols: 3,
  nodes: [
    node('class', 'Editor', 'Originator', 0, 0, { member: 'save(), restore()' }),
    node('class', 'Snapshot', 'Memento', 1, 0),
    node('class', 'History', 'Caretaker', 2, 0, { member: 'push(), pop()' }),
  ],
  edges: [
    edge('creates', 'Editor', 'Snapshot', { label: 'save()', fromAt: 0.3, toAt: 0.3 }),
    edge('uses', 'Editor', 'Snapshot', { label: 'restore()', fromAt: 0.7, toAt: 0.7, labelBelow: true }),
    edge('uses', 'History', 'Snapshot', { label: 'cất giữ' }),
  ],
  caption,
});

const CONVENTION = 'History chỉ cất giữ các bản chụp mà không mở ra xem, việc tạo và khôi phục là của Editor.';

const variants: Partial<Record<Language, Diagram>> = {
  typescript: separateSnapshot(
    'History giữ các bản chụp mà không đọc được bên trong, chỉ Editor biết cách tạo và khôi phục chúng.',
  ),
  python: separateSnapshot(CONVENTION),
  php: separateSnapshot(CONVENTION),
};

export default variants;
