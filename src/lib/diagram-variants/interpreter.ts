import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

/** `and`, `or` là từ khóa của PHP nên hai class này mang tên khác. */
const php: Diagram = {
  cols: 4,
  nodes: [
    node('interface', 'Expression', 'Abstract Expression', 1.5, 0, { member: 'interpret()' }),
    node('record', 'AndExpression', 'Nonterminal', 0, 1, { member: 'interpret()' }),
    node('record', 'AtLeast', 'Terminal', 1, 1, { member: 'interpret()' }),
    node('record', 'IsTrue', 'Terminal', 2, 1, { member: 'interpret()' }),
    node('record', 'OrExpression', 'Nonterminal', 3, 1, { member: 'interpret()' }),
  ],
  edges: [
    edge('uses', 'AndExpression', 'Expression', { label: 'left, right', fromSide: 'top', toSide: 'left', fromAt: 0.2 }),
    edge('implements', 'AndExpression', 'Expression', { fromAt: 0.6 }),
    edge('implements', 'AtLeast', 'Expression'),
    edge('implements', 'IsTrue', 'Expression'),
    edge('implements', 'OrExpression', 'Expression', { fromAt: 0.4 }),
    edge('uses', 'OrExpression', 'Expression', { label: 'left, right', fromSide: 'top', toSide: 'right', fromAt: 0.8 }),
  ],
  caption: 'AndExpression và OrExpression chứa hai Expression khác, nên các quy tắc nhỏ ghép lại thành cây điều kiện tùy ý.',
};

const variants: Partial<Record<Language, Diagram>> = { php };

export default variants;
