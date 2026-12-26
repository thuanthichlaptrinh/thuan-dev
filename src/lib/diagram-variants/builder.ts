import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

/** Ba ngôn ngữ này để builder thành class riêng, không lồng trong Email như Java. */
const separateBuilder: Diagram = {
  cols: 3,
  nodes: [
    node('class', 'EmailTemplates', 'Director', 0, 0, { member: 'welcome()' }),
    node('class', 'EmailBuilder', 'Builder', 1, 0, { member: 'build()' }),
    node('record', 'Email', 'Product', 2, 0),
  ],
  edges: [
    edge('uses', 'EmailTemplates', 'EmailBuilder', { label: 'gọi từng bước' }),
    edge('creates', 'EmailBuilder', 'Email', { label: 'build()' }),
  ],
  caption: 'Các giá trị tùy chọn gom dần trong EmailBuilder, Email chỉ được tạo một lần khi gọi build().',
};

const variants: Partial<Record<Language, Diagram>> = {
  typescript: separateBuilder,
  python: separateBuilder,
  php: separateBuilder,
};

export default variants;
