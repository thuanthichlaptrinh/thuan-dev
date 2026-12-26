import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

const variants: Partial<Record<Language, Diagram>> = {
  typescript: {
    cols: 3,
    nodes: [
      node('class', 'singleton-demo.ts', 'Nơi sử dụng', 0, 0.5),
      node('class', 'Counter', 'Singleton (cấp module)', 1.5, 0, { member: 'increment()' }),
      node('class', 'AppConfig', 'Singleton', 1.5, 1, { member: 'getInstance()' }),
    ],
    edges: [
      edge('uses', 'singleton-demo.ts', 'Counter', { fromAt: 0.35 }),
      edge('uses', 'singleton-demo.ts', 'AppConfig', { fromAt: 0.65 }),
    ],
    caption: 'Hai cách viết độc lập: Counter được tạo sẵn ở cấp module, AppConfig tự tạo và giữ instance trong lần gọi đầu tiên.',
  },
  python: {
    cols: 3,
    nodes: [
      node('class', 'singleton_demo.py', 'Nơi sử dụng', 0, 0.5),
      node('class', 'Counter', 'Singleton (cấp module)', 1, 0, { member: 'increment()' }),
      node('class', 'get_config', 'Hàm có cache', 1, 1),
      node('class', 'AppConfig', 'Singleton', 2, 1),
    ],
    edges: [
      edge('uses', 'singleton_demo.py', 'Counter', { fromAt: 0.35 }),
      edge('uses', 'singleton_demo.py', 'get_config', { fromAt: 0.65 }),
      edge('creates', 'get_config', 'AppConfig', { label: 'một lần' }),
    ],
    caption: 'Hai cách viết độc lập: Counter được tạo sẵn ở cấp module, AppConfig được get_config() tạo một lần rồi lấy lại từ cache.',
  },
  php: {
    cols: 3,
    nodes: [
      node('class', 'singleton-demo.php', 'Nơi sử dụng', 0, 0.5),
      node('class', 'counter', 'Hàm giữ instance', 1, 0),
      node('class', 'Counter', 'Singleton', 2, 0, { member: 'increment()' }),
      node('class', 'AppConfig', 'Singleton', 1, 1, { member: 'getInstance()' }),
    ],
    edges: [
      edge('uses', 'singleton-demo.php', 'counter', { fromAt: 0.35 }),
      edge('creates', 'counter', 'Counter', { label: 'một lần' }),
      edge('uses', 'singleton-demo.php', 'AppConfig', { fromAt: 0.65 }),
    ],
    caption: 'Hai cách viết độc lập: hàm counter() giữ instance trong biến static, AppConfig tự tạo và giữ instance của mình.',
  },
};

export default variants;
