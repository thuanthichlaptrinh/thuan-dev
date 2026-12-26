export type NodeKind = 'interface' | 'abstract' | 'class' | 'record';
export type EdgeKind = 'implements' | 'extends' | 'uses' | 'creates';
export type Side = 'top' | 'right' | 'bottom' | 'left';

export interface DiagramNode {
  id: string;
  label: string;
  role: string;
  kind: NodeKind;
  /** Method đáng chú ý nhất, viết đúng như trong code của bài. */
  member?: string;
  /** Vị trí trên lưới, có thể là số lẻ để đặt giữa hai cột. */
  col: number;
  row: number;
}

export interface DiagramEdge {
  from: string;
  to: string;
  kind: EdgeKind;
  label?: string;
  /** Cạnh node mà đường nối đi ra và đi vào. Bỏ trống thì tự chọn theo vị trí. */
  fromSide?: Side;
  toSide?: Side;
  /** Điểm nối dọc theo cạnh, từ 0 đến 1. Mặc định ở giữa. */
  fromAt?: number;
  toAt?: number;
  labelBelow?: boolean;
}

export interface Diagram {
  /** Số cột của lưới, quyết định khoảng cách giữa các node. */
  cols: 3 | 4;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  caption: string;
}

type NodeOptions = { member?: string; id?: string };

export function node(
  kind: NodeKind,
  label: string,
  role: string,
  col: number,
  row: number,
  { member, id = label }: NodeOptions = {},
): DiagramNode {
  return { id, label, role, kind, col, row, ...(member ? { member } : {}) };
}

export function edge(
  kind: EdgeKind,
  from: string,
  to: string,
  options: Omit<DiagramEdge, 'kind' | 'from' | 'to'> = {},
): DiagramEdge {
  return { from, to, kind, ...options };
}

/** Sơ đồ cấu trúc của từng bài, dùng đúng tên class trong phần "Ví dụ". */
export const DIAGRAMS: Record<string, Diagram> = {
  strategy: {
    cols: 3,
    nodes: [
      node('class', 'Checkout', 'Context', 0, 0, { member: 'total()' }),
      node('interface', 'ShippingStrategy', 'Strategy', 1.5, 0, { member: 'fee()' }),
      node('class', 'StandardShipping', 'Concrete Strategy', 1, 1, { member: 'fee()' }),
      node('class', 'ExpressShipping', 'Concrete Strategy', 2, 1, { member: 'fee()' }),
    ],
    edges: [
      edge('uses', 'Checkout', 'ShippingStrategy', { label: 'gọi fee()' }),
      edge('implements', 'StandardShipping', 'ShippingStrategy'),
      edge('implements', 'ExpressShipping', 'ShippingStrategy'),
    ],
    caption: 'Cách tính phí thay đổi ở hàng dưới, còn Checkout chỉ biết ShippingStrategy nên giữ nguyên.',
  },
  observer: {
    cols: 3,
    nodes: [
      node('class', 'OrderPublisher', 'Subject', 0, 0, { member: 'subscribe()' }),
      node('interface', 'OrderListener', 'Observer', 1.5, 0, { member: 'onOrderPlaced()' }),
      node('record', 'OrderPlaced', 'Event', 0, 1),
      node('class', 'EmailListener', 'Concrete Observer', 1, 1, { member: 'onOrderPlaced()' }),
      node('class', 'LoyaltyListener', 'Concrete Observer', 2, 1, { member: 'onOrderPlaced()' }),
    ],
    edges: [
      edge('uses', 'OrderPublisher', 'OrderListener', { label: 'báo cho mọi bên' }),
      edge('creates', 'OrderPublisher', 'OrderPlaced'),
      edge('implements', 'EmailListener', 'OrderListener'),
      edge('implements', 'LoyaltyListener', 'OrderListener'),
    ],
    caption: 'Thêm một nơi nhận tin là thêm một class ở hàng dưới, OrderPublisher không phải sửa.',
  },
  'factory-method': {
    cols: 4,
    nodes: [
      node('abstract', 'ReportExporter', 'Creator', 0.5, 0, { member: 'createDocument()' }),
      node('interface', 'Document', 'Product', 2.5, 0, { member: 'render()' }),
      node('class', 'PdfExporter', 'Concrete Creator', 0, 1, { member: 'createDocument()' }),
      node('class', 'CsvExporter', 'Concrete Creator', 1, 1, { member: 'createDocument()' }),
      node('class', 'CsvDocument', 'Concrete Product', 2, 1, { member: 'render()' }),
      node('class', 'PdfDocument', 'Concrete Product', 3, 1, { member: 'render()' }),
    ],
    edges: [
      edge('uses', 'ReportExporter', 'Document', { label: 'gọi render()' }),
      edge('extends', 'PdfExporter', 'ReportExporter'),
      edge('extends', 'CsvExporter', 'ReportExporter'),
      edge('implements', 'CsvDocument', 'Document'),
      edge('implements', 'PdfDocument', 'Document'),
      edge('creates', 'CsvExporter', 'CsvDocument', { fromSide: 'bottom', toSide: 'bottom' }),
      edge('creates', 'PdfExporter', 'PdfDocument', { fromSide: 'bottom', toSide: 'bottom' }),
    ],
    caption: 'Quy trình xuất báo cáo nằm ở ReportExporter, mỗi class con chỉ quyết định tạo loại Document nào.',
  },
  builder: {
    cols: 3,
    nodes: [
      node('class', 'EmailTemplates', 'Director', 0, 0, { member: 'welcome()' }),
      node('class', 'Email.Builder', 'Builder', 1, 0, { member: 'build()' }),
      node('class', 'Email', 'Product', 2, 0, { member: 'builder()' }),
    ],
    edges: [
      edge('uses', 'EmailTemplates', 'Email.Builder', { label: 'gọi từng bước' }),
      edge('creates', 'Email.Builder', 'Email', { label: 'build()', fromAt: 0.3, toAt: 0.3 }),
      edge('creates', 'Email', 'Email.Builder', {
        label: 'builder()',
        fromSide: 'left',
        toSide: 'right',
        fromAt: 0.7,
        toAt: 0.7,
        labelBelow: true,
      }),
    ],
    caption: 'Các giá trị tùy chọn gom dần trong Email.Builder, Email chỉ được tạo một lần khi gọi build().',
  },
  decorator: {
    cols: 3,
    nodes: [
      node('interface', 'MessageSender', 'Component', 0.75, 0, { member: 'send()' }),
      node('class', 'SmsSender', 'Concrete Component', 0, 1, { member: 'send()' }),
      node('abstract', 'SenderDecorator', 'Decorator', 1.5, 1),
      node('class', 'LoggingSender', 'Concrete Decorator', 1, 2, { member: 'send()' }),
      node('class', 'RetrySender', 'Concrete Decorator', 2, 2, { member: 'send()' }),
    ],
    edges: [
      edge('implements', 'SmsSender', 'MessageSender'),
      edge('implements', 'SenderDecorator', 'MessageSender', { fromAt: 0.35 }),
      edge('uses', 'SenderDecorator', 'MessageSender', {
        label: 'giữ inner',
        fromSide: 'top',
        toSide: 'right',
        fromAt: 0.8,
      }),
      edge('extends', 'LoggingSender', 'SenderDecorator'),
      edge('extends', 'RetrySender', 'SenderDecorator'),
    ],
    caption: 'Lớp vỏ vừa là MessageSender vừa giữ một MessageSender khác bên trong, nhờ vậy bọc được nhiều lớp.',
  },
  adapter: {
    cols: 3,
    nodes: [
      node('class', 'CheckoutService', 'Client', 0, 0, { member: 'checkout()' }),
      node('interface', 'PaymentGateway', 'Target', 1, 0, { member: 'pay()' }),
      node('class', 'FastPayAdapter', 'Adapter', 1, 1, { member: 'pay()' }),
      node('class', 'FastPaySdk', 'Adaptee', 2, 1, { member: 'makeTransaction()' }),
    ],
    edges: [
      edge('uses', 'CheckoutService', 'PaymentGateway', { label: 'gọi pay()' }),
      edge('implements', 'FastPayAdapter', 'PaymentGateway'),
      edge('uses', 'FastPayAdapter', 'FastPaySdk', { label: 'phiên dịch' }),
    ],
    caption: 'Chỉ FastPayAdapter biết tới FastPaySdk, đổi đối tác thì viết adapter khác và giữ nguyên CheckoutService.',
  },
  singleton: {
    cols: 3,
    nodes: [
      node('class', 'SingletonDemo', 'Nơi sử dụng', 0, 0.5),
      node('class', 'Counter', 'Singleton (enum)', 1, 0, { member: 'INSTANCE' }),
      node('class', 'AppConfig', 'Singleton', 1, 1, { member: 'getInstance()' }),
      node('class', 'AppConfig.Holder', 'Nơi giữ instance', 2, 1, { member: 'INSTANCE' }),
    ],
    edges: [
      edge('uses', 'SingletonDemo', 'Counter', { fromAt: 0.35 }),
      edge('uses', 'SingletonDemo', 'AppConfig', { fromAt: 0.65 }),
      edge('uses', 'AppConfig', 'AppConfig.Holder', { label: 'lấy INSTANCE', fromAt: 0.3, toAt: 0.3 }),
      edge('creates', 'AppConfig.Holder', 'AppConfig', {
        label: 'một lần',
        fromSide: 'left',
        toSide: 'right',
        fromAt: 0.7,
        toAt: 0.7,
        labelBelow: true,
      }),
    ],
    caption: 'Hai cách viết độc lập: Counter dùng enum, AppConfig nhờ Holder tạo instance trong lần gọi đầu tiên.',
  },
  'template-method': {
    cols: 3,
    nodes: [
      node('abstract', 'DataImporter', 'Abstract Class', 1, 0, { member: 'final run()' }),
      node('class', 'CsvImporter', 'Concrete Class', 0.5, 1, { member: 'parse(), isValid()' }),
      node('class', 'LineImporter', 'Concrete Class', 1.5, 1, { member: 'parse()' }),
    ],
    edges: [
      edge('extends', 'CsvImporter', 'DataImporter'),
      edge('extends', 'LineImporter', 'DataImporter'),
    ],
    caption: 'Thứ tự các bước khóa trong run() của DataImporter, class con chỉ điền parse() và có thể ghi đè isValid().',
  },
  state: {
    cols: 3,
    nodes: [
      node('class', 'Order', 'Context', 0, 0, { member: 'pay(), ship()' }),
      node('interface', 'OrderState', 'State', 1, 0, { member: 'pay(), ship()' }),
      node('class', 'NewState', 'Concrete State', 0, 1, { member: 'pay()' }),
      node('class', 'PaidState', 'Concrete State', 1, 1, { member: 'ship()' }),
      node('class', 'ShippedState', 'Concrete State', 2, 1),
    ],
    edges: [
      edge('uses', 'Order', 'OrderState', { label: 'giao việc' }),
      edge('creates', 'Order', 'NewState', { fromAt: 0.2, toAt: 0.2 }),
      edge('implements', 'NewState', 'OrderState', { fromAt: 0.6 }),
      edge('implements', 'PaidState', 'OrderState'),
      edge('implements', 'ShippedState', 'OrderState'),
      edge('creates', 'NewState', 'PaidState', { label: 'khi pay()' }),
      edge('creates', 'PaidState', 'ShippedState', { label: 'khi ship()' }),
    ],
    caption: 'Mỗi trạng thái tự tạo trạng thái kế tiếp, nên Order không cần chuỗi if/else theo trạng thái.',
  },
  command: {
    cols: 3,
    nodes: [
      node('class', 'CommandHistory', 'Invoker', 0, 0, { member: 'run(), undo()' }),
      node('interface', 'Command', 'Command', 1, 0, { member: 'execute(), undo()' }),
      node('class', 'AppendCommand', 'Concrete Command', 0.5, 1, { member: 'execute(), undo()' }),
      node('class', 'ClearCommand', 'Concrete Command', 1.5, 1, { member: 'execute(), undo()' }),
      node('class', 'TextEditor', 'Receiver', 1, 2, { member: 'append(), clear()' }),
    ],
    edges: [
      edge('uses', 'CommandHistory', 'Command', { label: 'chạy, ghi nhớ' }),
      edge('implements', 'AppendCommand', 'Command'),
      edge('implements', 'ClearCommand', 'Command'),
      edge('uses', 'AppendCommand', 'TextEditor'),
      edge('uses', 'ClearCommand', 'TextEditor'),
    ],
    caption: 'CommandHistory chỉ biết execute() và undo(), nên thêm hành động mới không ảnh hưởng tới phần hoàn tác.',
  },
  facade: {
    cols: 3,
    nodes: [
      node('class', 'FacadeDemo', 'Client', 1, 0),
      node('class', 'CheckoutFacade', 'Facade', 1, 1, { member: 'placeOrder()' }),
      node('class', 'InventoryService', 'Subsystem', 0, 2, { member: 'reserve()' }),
      node('class', 'PaymentService', 'Subsystem', 1, 2, { member: 'charge()' }),
      node('class', 'ShippingService', 'Subsystem', 2, 2, { member: 'createShipment()' }),
    ],
    edges: [
      edge('uses', 'FacadeDemo', 'CheckoutFacade'),
      edge('uses', 'CheckoutFacade', 'InventoryService'),
      edge('uses', 'CheckoutFacade', 'PaymentService'),
      edge('uses', 'CheckoutFacade', 'ShippingService'),
    ],
    caption: 'Bên gọi chỉ cần một lời gọi placeOrder(), thứ tự làm việc với ba service nằm gọn trong CheckoutFacade.',
  },
  proxy: {
    cols: 3,
    nodes: [
      node('interface', 'ProductService', 'Subject', 1, 0, { member: 'findName()' }),
      node('class', 'CachingProductProxy', 'Proxy', 0.25, 1, { member: 'findName()' }),
      node('class', 'DatabaseProductService', 'Real Subject', 1.75, 1, { member: 'findName()' }),
    ],
    edges: [
      edge('uses', 'CachingProductProxy', 'ProductService', {
        label: 'giữ target',
        fromSide: 'top',
        toSide: 'left',
        fromAt: 0.2,
      }),
      edge('implements', 'CachingProductProxy', 'ProductService', { fromAt: 0.65 }),
      edge('implements', 'DatabaseProductService', 'ProductService'),
    ],
    caption: 'Proxy và object thật có cùng interface, nên chèn thêm cache mà nơi đang gọi không nhận ra khác biệt.',
  },
  composite: {
    cols: 3,
    nodes: [
      node('interface', 'FileSystemItem', 'Component', 1, 0, { member: 'size()' }),
      node('class', 'FileItem', 'Leaf', 0.25, 1, { member: 'size()' }),
      node('class', 'Folder', 'Composite', 1.75, 1, { member: 'size(), add()' }),
    ],
    edges: [
      edge('implements', 'FileItem', 'FileSystemItem'),
      edge('implements', 'Folder', 'FileSystemItem', { fromAt: 0.35 }),
      edge('uses', 'Folder', 'FileSystemItem', {
        label: 'chứa nhiều',
        fromSide: 'top',
        toSide: 'right',
        fromAt: 0.8,
      }),
    ],
    caption: 'Folder chứa các FileSystemItem, mà bản thân nó cũng là một FileSystemItem, nên lồng được bao nhiêu tầng cũng được.',
  },
  'chain-of-responsibility': {
    cols: 3,
    nodes: [
      node('abstract', 'Handler', 'Handler', 1, 0, { member: 'handle(), passOn()' }),
      node('class', 'AuthHandler', 'Concrete Handler', 0, 1, { member: 'handle()' }),
      node('class', 'RateLimitHandler', 'Concrete Handler', 1, 1, { member: 'handle()' }),
      node('class', 'BusinessHandler', 'Concrete Handler', 2, 1, { member: 'handle()' }),
    ],
    edges: [
      edge('uses', 'Handler', 'Handler', { label: 'giữ next', fromSide: 'right', toSide: 'right' }),
      edge('extends', 'AuthHandler', 'Handler'),
      edge('extends', 'RateLimitHandler', 'Handler'),
      edge('extends', 'BusinessHandler', 'Handler'),
    ],
    caption: 'Mỗi Handler chỉ biết bộ xử lý kế tiếp qua next, nên thêm, bớt hay đổi thứ tự chỉ cần sửa ở chỗ ghép chuỗi.',
  },
  iterator: {
    cols: 3,
    nodes: [
      node('interface', 'Iterable', 'Aggregate', 0, 0, { member: 'iterator()' }),
      node('interface', 'Iterator', 'Iterator', 1, 0, { member: 'hasNext(), next()' }),
      node('class', 'PagedUsers', 'Concrete Aggregate', 0, 1, { member: 'iterator()' }),
      node('class', 'PageIterator', 'Concrete Iterator', 1, 1, { member: 'hasNext(), next()' }),
      node('class', 'UserApi', 'Nguồn dữ liệu', 2, 1, { member: 'fetchPage()' }),
    ],
    edges: [
      edge('implements', 'PagedUsers', 'Iterable'),
      edge('implements', 'PageIterator', 'Iterator'),
      edge('creates', 'PagedUsers', 'PageIterator', { label: 'iterator()' }),
      edge('uses', 'PageIterator', 'UserApi', { label: 'tải khi cần' }),
    ],
    caption: 'Chuyện số trang và trang cuối nằm trong PageIterator, nơi duyệt chỉ dùng vòng for-each bình thường.',
  },
  'abstract-factory': {
    cols: 4,
    nodes: [
      node('class', 'LoginScreen', 'Client', 0, 0, { member: 'render()' }),
      node('interface', 'UiFactory', 'Abstract Factory', 1.5, 0, { member: 'createButton()' }),
      node('class', 'LightFactory', 'Concrete Factory', 0.5, 1, { member: 'createButton()' }),
      node('class', 'DarkFactory', 'Concrete Factory', 2.5, 1, { member: 'createButton()' }),
      node('class', 'LightButton', 'Concrete Product', 0, 2),
      node('class', 'LightInput', 'Concrete Product', 1, 2),
      node('class', 'DarkInput', 'Concrete Product', 2, 2),
      node('class', 'DarkButton', 'Concrete Product', 3, 2),
      node('interface', 'Input', 'Abstract Product', 1.5, 3, { member: 'draw()' }),
      node('interface', 'Button', 'Abstract Product', 1.5, 4, { member: 'draw()' }),
    ],
    edges: [
      edge('uses', 'LoginScreen', 'UiFactory', { label: 'xin nút, ô' }),
      edge('implements', 'LightFactory', 'UiFactory'),
      edge('implements', 'DarkFactory', 'UiFactory'),
      edge('creates', 'LightFactory', 'LightButton'),
      edge('creates', 'LightFactory', 'LightInput'),
      edge('creates', 'DarkFactory', 'DarkInput'),
      edge('creates', 'DarkFactory', 'DarkButton'),
      edge('implements', 'LightInput', 'Input'),
      edge('implements', 'DarkInput', 'Input'),
      edge('implements', 'LightButton', 'Button', { fromSide: 'bottom', toSide: 'left' }),
      edge('implements', 'DarkButton', 'Button', { fromSide: 'bottom', toSide: 'right' }),
    ],
    caption: 'Mỗi factory tạo trọn một bộ sáng hoặc tối, nên LoginScreen không thể lẫn nút sáng với ô nhập tối.',
  },
  bridge: {
    cols: 4,
    nodes: [
      node('abstract', 'Notification', 'Abstraction', 0.5, 0, { member: 'notifyUser()' }),
      node('interface', 'Channel', 'Implementor', 2.5, 0, { member: 'send()' }),
      node('class', 'NormalNotification', 'Refined Abstraction', 0, 1, { member: 'notifyUser()' }),
      node('class', 'UrgentNotification', 'Refined Abstraction', 1, 1, { member: 'notifyUser()' }),
      node('class', 'EmailChannel', 'Concrete Implementor', 2, 1, { member: 'send()' }),
      node('class', 'SmsChannel', 'Concrete Implementor', 3, 1, { member: 'send()' }),
    ],
    edges: [
      edge('uses', 'Notification', 'Channel', { label: 'cây cầu: channel' }),
      edge('extends', 'NormalNotification', 'Notification'),
      edge('extends', 'UrgentNotification', 'Notification'),
      edge('implements', 'EmailChannel', 'Channel'),
      edge('implements', 'SmsChannel', 'Channel'),
    ],
    caption: 'Mức độ ở bên trái và kênh gửi ở bên phải tăng thêm độc lập, chỉ nối với nhau qua một tham chiếu channel.',
  },
  mediator: {
    cols: 3,
    nodes: [
      node('interface', 'FormMediator', 'Mediator', 1, 0, { member: 'changed()' }),
      node('class', 'CheckBox', 'Colleague', 0, 1, { member: 'setChecked()' }),
      node('class', 'RegisterForm', 'Concrete Mediator', 1, 1, { member: 'changed()' }),
      node('class', 'TextField', 'Colleague', 2, 1, { member: 'setText()' }),
      node('class', 'Button', 'Colleague', 1, 2),
    ],
    edges: [
      edge('uses', 'CheckBox', 'FormMediator', { label: 'báo changed()', fromSide: 'top', toSide: 'left' }),
      edge('uses', 'TextField', 'FormMediator', { label: 'báo changed()', fromSide: 'top', toSide: 'right' }),
      edge('implements', 'RegisterForm', 'FormMediator'),
      edge('uses', 'RegisterForm', 'CheckBox', { label: 'điều phối' }),
      edge('uses', 'RegisterForm', 'TextField', { label: 'điều phối' }),
      edge('uses', 'RegisterForm', 'Button'),
    ],
    caption: 'CheckBox, TextField và Button không nối trực tiếp với nhau, mọi quy tắc phối hợp nằm trong RegisterForm.',
  },
  memento: {
    cols: 3,
    nodes: [
      node('class', 'Editor', 'Originator', 0, 0, { member: 'save(), restore()' }),
      node('class', 'Editor.Snapshot', 'Memento', 1, 0),
      node('class', 'History', 'Caretaker', 2, 0, { member: 'push(), pop()' }),
    ],
    edges: [
      edge('creates', 'Editor', 'Editor.Snapshot', { label: 'save()', fromAt: 0.3, toAt: 0.3 }),
      edge('uses', 'Editor', 'Editor.Snapshot', { label: 'restore()', fromAt: 0.7, toAt: 0.7, labelBelow: true }),
      edge('uses', 'History', 'Editor.Snapshot', { label: 'cất giữ' }),
    ],
    caption: 'History giữ các bản chụp mà không đọc được bên trong, chỉ Editor biết cách tạo và khôi phục chúng.',
  },
  prototype: {
    cols: 3,
    nodes: [
      node('interface', 'Copyable', 'Prototype', 1, 0, { member: 'copy()' }),
      node('class', 'PrototypeDemo', 'Client', 0, 1),
      node('class', 'Report', 'Concrete Prototype', 1, 1, { member: 'copy()' }),
    ],
    edges: [
      edge('implements', 'Report', 'Copyable'),
      edge('uses', 'PrototypeDemo', 'Report', { label: 'gọi copy()' }),
      edge('creates', 'Report', 'Report', { label: 'tạo bản sao', fromSide: 'right', toSide: 'right' }),
    ],
    caption: 'Report tự tạo bản sao của chính nó, nên bên gọi không phải biết nó có những trường nào.',
  },
  flyweight: {
    cols: 3,
    nodes: [
      node('record', 'Tree', 'Context', 0, 0, { member: 'draw()' }),
      node('record', 'TreeType', 'Flyweight', 1, 0, { member: 'draw(x, y)' }),
      node('class', 'TreeTypeFactory', 'Flyweight Factory', 2, 0, { member: 'get()' }),
    ],
    edges: [
      edge('uses', 'Tree', 'TreeType', { label: 'dùng chung' }),
      edge('creates', 'TreeTypeFactory', 'TreeType', { label: 'mỗi loại 1 lần' }),
    ],
    caption: 'Trong ví dụ, 1000 Tree chỉ trỏ tới 2 TreeType, vì TreeTypeFactory trả lại object đã có thay vì tạo mới.',
  },
  visitor: {
    cols: 4,
    nodes: [
      node('interface', 'Node', 'Element', 0.5, 0, { member: 'accept()' }),
      node('interface', 'NodeVisitor', 'Visitor', 2.5, 0, { member: 'visitImage()' }),
      node('record', 'Paragraph', 'Concrete Element', 0, 1, { member: 'accept()' }),
      node('record', 'Image', 'Concrete Element', 1, 1, { member: 'accept()' }),
      node('class', 'HtmlExporter', 'Concrete Visitor', 2, 1, { member: 'visitImage()' }),
      node('class', 'WordCounter', 'Concrete Visitor', 3, 1, { member: 'visitImage()' }),
    ],
    edges: [
      edge('uses', 'Node', 'NodeVisitor', { label: 'accept(visitor)' }),
      edge('implements', 'Paragraph', 'Node'),
      edge('implements', 'Image', 'Node'),
      edge('implements', 'HtmlExporter', 'NodeVisitor'),
      edge('implements', 'WordCounter', 'NodeVisitor'),
    ],
    caption: 'Thêm thao tác là thêm một class bên phải, nhưng thêm một loại node bên trái thì phải sửa mọi visitor.',
  },
  interpreter: {
    cols: 4,
    nodes: [
      node('interface', 'Expression', 'Abstract Expression', 1.5, 0, { member: 'interpret()' }),
      node('record', 'And', 'Nonterminal', 0, 1, { member: 'interpret()' }),
      node('record', 'AtLeast', 'Terminal', 1, 1, { member: 'interpret()' }),
      node('record', 'IsTrue', 'Terminal', 2, 1, { member: 'interpret()' }),
      node('record', 'Or', 'Nonterminal', 3, 1, { member: 'interpret()' }),
    ],
    edges: [
      edge('uses', 'And', 'Expression', { label: 'left, right', fromSide: 'top', toSide: 'left', fromAt: 0.2 }),
      edge('implements', 'And', 'Expression', { fromAt: 0.6 }),
      edge('implements', 'AtLeast', 'Expression'),
      edge('implements', 'IsTrue', 'Expression'),
      edge('implements', 'Or', 'Expression', { fromAt: 0.4 }),
      edge('uses', 'Or', 'Expression', { label: 'left, right', fromSide: 'top', toSide: 'right', fromAt: 0.8 }),
    ],
    caption: 'And và Or chứa hai Expression khác, nên các quy tắc nhỏ ghép lại thành cây điều kiện tùy ý.',
  },
};
