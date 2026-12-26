import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

// Interface không chứa được cách làm mặc định nên OrderState là abstract class
const withAbstractState: Diagram = {
  cols: 3,
  nodes: [
    node('class', 'Order', 'Context', 0, 0, { member: 'pay(), ship()' }),
    node('abstract', 'OrderState', 'State', 1, 0, { member: 'pay(), ship()' }),
    node('class', 'NewState', 'Concrete State', 0, 1, { member: 'pay()' }),
    node('class', 'PaidState', 'Concrete State', 1, 1, { member: 'ship()' }),
    node('class', 'ShippedState', 'Concrete State', 2, 1),
  ],
  edges: [
    edge('uses', 'Order', 'OrderState', { label: 'giao việc' }),
    edge('creates', 'Order', 'NewState', { fromAt: 0.2, toAt: 0.2 }),
    edge('extends', 'NewState', 'OrderState', { fromAt: 0.6 }),
    edge('extends', 'PaidState', 'OrderState'),
    edge('extends', 'ShippedState', 'OrderState'),
    edge('creates', 'NewState', 'PaidState', { label: 'khi pay()' }),
    edge('creates', 'PaidState', 'ShippedState', { label: 'khi ship()' }),
  ],
  caption: 'Mỗi trạng thái tự tạo trạng thái kế tiếp, nên Order không cần chuỗi if/else theo trạng thái.',
};

const variants: Partial<Record<Language, Diagram>> = {
  typescript: withAbstractState,
  python: withAbstractState,
  php: withAbstractState,
};

export default variants;
