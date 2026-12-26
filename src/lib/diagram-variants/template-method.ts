import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

// TypeScript không có `final` cho method
const variants: Partial<Record<Language, Diagram>> = {
  typescript: {
    cols: 3,
    nodes: [
      node('abstract', 'DataImporter', 'Abstract Class', 1, 0, { member: 'run()' }),
      node('class', 'CsvImporter', 'Concrete Class', 0.5, 1, { member: 'parse(), isValid()' }),
      node('class', 'LineImporter', 'Concrete Class', 1.5, 1, { member: 'parse()' }),
    ],
    edges: [
      edge('extends', 'CsvImporter', 'DataImporter'),
      edge('extends', 'LineImporter', 'DataImporter'),
    ],
    caption: 'Thứ tự các bước nằm trong run() của DataImporter, class con chỉ điền parse() và có thể ghi đè isValid().',
  },
};

export default variants;
