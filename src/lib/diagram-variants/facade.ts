import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

/** Bên gọi là chính file ví dụ, không có class riêng như Java. */
const calledFrom = (file: string): Diagram => ({
  cols: 3,
  nodes: [
    node('class', file, 'Client', 1, 0),
    node('class', 'CheckoutFacade', 'Facade', 1, 1, { member: 'placeOrder()' }),
    node('class', 'InventoryService', 'Subsystem', 0, 2, { member: 'reserve()' }),
    node('class', 'PaymentService', 'Subsystem', 1, 2, { member: 'charge()' }),
    node('class', 'ShippingService', 'Subsystem', 2, 2, { member: 'createShipment()' }),
  ],
  edges: [
    edge('uses', file, 'CheckoutFacade'),
    edge('uses', 'CheckoutFacade', 'InventoryService'),
    edge('uses', 'CheckoutFacade', 'PaymentService'),
    edge('uses', 'CheckoutFacade', 'ShippingService'),
  ],
  caption: 'Bên gọi chỉ cần một lời gọi placeOrder(), thứ tự làm việc với ba service nằm gọn trong CheckoutFacade.',
});

const variants: Partial<Record<Language, Diagram>> = {
  typescript: calledFrom('facade-demo.ts'),
  python: calledFrom('facade_demo.py'),
  php: calledFrom('facade-demo.php'),
};

export default variants;
