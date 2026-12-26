import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

/** Ngoài Java, phần chạy chính nằm thẳng trong file chứ không thuộc class nào. */
const scriptClient = (file: string): Diagram => ({
  cols: 3,
  nodes: [
    node('interface', 'Copyable', 'Prototype', 1, 0, { member: 'copy()' }),
    node('class', file, 'Client', 0, 1),
    node('class', 'Report', 'Concrete Prototype', 1, 1, { member: 'copy()' }),
  ],
  edges: [
    edge('implements', 'Report', 'Copyable'),
    edge('uses', file, 'Report', { label: 'gọi copy()' }),
    edge('creates', 'Report', 'Report', { label: 'tạo bản sao', fromSide: 'right', toSide: 'right' }),
  ],
  caption: 'Report tự tạo bản sao của chính nó, nên bên gọi không phải biết nó có những trường nào.',
});

const variants: Partial<Record<Language, Diagram>> = {
  typescript: scriptClient('prototype-demo.ts'),
  python: scriptClient('prototype_demo.py'),
  php: scriptClient('prototype-demo.php'),
};

export default variants;
