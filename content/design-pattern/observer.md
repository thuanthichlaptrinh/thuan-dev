---
title: "Observer"
description: "Khi một object có sự kiện, mọi object đã đăng ký đều được báo mà bên phát không cần biết họ là ai."
hint: "báo cho nhiều nơi khi có sự kiện"
group: "behavioral"
order: 2
stage: 1
---

## Vấn đề

Sau khi đặt hàng thành công, hệ thống phải gửi email và cộng điểm thưởng. Nếu `OrderService` gọi thẳng từng nơi, mỗi yêu cầu mới (gửi SMS, ghi thống kê) lại phải sửa nó:

```java
class OrderService {
    private final EmailSender email = new EmailSender();
    private final LoyaltyPoints points = new LoyaltyPoints();

    void placeOrder(String orderId) {
        System.out.println("Đã đặt " + orderId);
        email.sendConfirmation(orderId);
        points.add(orderId);
        // rồi gửi SMS, ghi thống kê...
    }
}

class EmailSender {
    void sendConfirmation(String orderId) { System.out.println("Email: " + orderId); }
}

class LoyaltyPoints {
    void add(String orderId) { System.out.println("Cộng điểm: " + orderId); }
}
```

```typescript
class OrderService {
  readonly #email = new EmailSender();
  readonly #points = new LoyaltyPoints();

  placeOrder(orderId: string): void {
    console.log(`Đã đặt ${orderId}`);
    this.#email.sendConfirmation(orderId);
    this.#points.add(orderId);
    // rồi gửi SMS, ghi thống kê...
  }
}

class EmailSender {
  sendConfirmation(orderId: string): void {
    console.log(`Email: ${orderId}`);
  }
}

class LoyaltyPoints {
  add(orderId: string): void {
    console.log(`Cộng điểm: ${orderId}`);
  }
}
```

```python
class OrderService:
    def __init__(self) -> None:
        self._email = EmailSender()
        self._points = LoyaltyPoints()

    def place_order(self, order_id: str) -> None:
        print(f"Đã đặt {order_id}")
        self._email.send_confirmation(order_id)
        self._points.add(order_id)
        # rồi gửi SMS, ghi thống kê...


class EmailSender:
    def send_confirmation(self, order_id: str) -> None:
        print(f"Email: {order_id}")


class LoyaltyPoints:
    def add(self, order_id: str) -> None:
        print(f"Cộng điểm: {order_id}")
```

```php
<?php

class OrderService
{
    private EmailSender $email;
    private LoyaltyPoints $points;

    public function __construct()
    {
        $this->email = new EmailSender();
        $this->points = new LoyaltyPoints();
    }

    public function placeOrder(string $orderId): void
    {
        echo "Đã đặt $orderId\n";
        $this->email->sendConfirmation($orderId);
        $this->points->add($orderId);
        // rồi gửi SMS, ghi thống kê...
    }
}

class EmailSender
{
    public function sendConfirmation(string $orderId): void
    {
        echo "Email: $orderId\n";
    }
}

class LoyaltyPoints
{
    public function add(string $orderId): void
    {
        echo "Cộng điểm: $orderId\n";
    }
}
```

## Ý tưởng

Bên phát giữ một danh sách người nghe. Ai quan tâm thì tự đăng ký. Khi có sự kiện, bên phát duyệt danh sách và báo cho từng người.

## Các vai

- **Subject** (bên phát): `OrderPublisher`
- **Observer** (interface người nghe): `OrderListener`
- **Concrete Observer:** `EmailListener`, `LoyaltyListener`
- **Event** (dữ liệu gửi đi): `OrderPlaced`

## Ví dụ

```java
// ObserverDemo.java
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

class ObserverDemo {
    public static void main(String[] args) {
        OrderPublisher publisher = new OrderPublisher();
        OrderListener email = new EmailListener();

        publisher.subscribe(email);
        publisher.subscribe(new LoyaltyListener());
        publisher.placeOrder("DH01", 200_000);

        publisher.unsubscribe(email);
        publisher.placeOrder("DH02", 500_000);
    }
}

record OrderPlaced(String orderId, long total) {}

interface OrderListener {
    void onOrderPlaced(OrderPlaced event);
}

class OrderPublisher {
    // An toàn khi có người đăng ký hoặc hủy trong lúc đang duyệt
    private final List<OrderListener> listeners = new CopyOnWriteArrayList<>();

    void subscribe(OrderListener listener) { listeners.add(listener); }

    void unsubscribe(OrderListener listener) { listeners.remove(listener); }

    void placeOrder(String orderId, long total) {
        System.out.println("Đã đặt đơn " + orderId);
        OrderPlaced event = new OrderPlaced(orderId, total);
        for (OrderListener listener : listeners) {
            listener.onOrderPlaced(event);
        }
    }
}

class EmailListener implements OrderListener {
    public void onOrderPlaced(OrderPlaced event) {
        System.out.println("  Email xác nhận " + event.orderId());
    }
}

class LoyaltyListener implements OrderListener {
    public void onOrderPlaced(OrderPlaced event) {
        System.out.println("  Cộng " + event.total() / 10_000 + " điểm");
    }
}
```

```text
Đã đặt đơn DH01
  Email xác nhận DH01
  Cộng 20 điểm
Đã đặt đơn DH02
  Cộng 50 điểm
```

```typescript
// observer-demo.ts
interface OrderPlaced {
  readonly orderId: string;
  readonly total: number;
}

interface OrderListener {
  onOrderPlaced(event: OrderPlaced): void;
}

class OrderPublisher {
  // Set tự bỏ qua khi cùng một listener đăng ký hai lần
  readonly #listeners = new Set<OrderListener>();

  subscribe(listener: OrderListener): void {
    this.#listeners.add(listener);
  }

  unsubscribe(listener: OrderListener): void {
    this.#listeners.delete(listener);
  }

  placeOrder(orderId: string, total: number): void {
    console.log(`Đã đặt đơn ${orderId}`);
    const event: OrderPlaced = { orderId, total };
    // Duyệt trên bản sao, phòng khi có người đăng ký hoặc hủy giữa chừng
    for (const listener of [...this.#listeners]) {
      listener.onOrderPlaced(event);
    }
  }
}

class EmailListener implements OrderListener {
  onOrderPlaced(event: OrderPlaced): void {
    console.log(`  Email xác nhận ${event.orderId}`);
  }
}

class LoyaltyListener implements OrderListener {
  onOrderPlaced(event: OrderPlaced): void {
    console.log(`  Cộng ${Math.floor(event.total / 10_000)} điểm`);
  }
}

const publisher = new OrderPublisher();
const email = new EmailListener();

publisher.subscribe(email);
publisher.subscribe(new LoyaltyListener());
publisher.placeOrder('DH01', 200_000);

publisher.unsubscribe(email);
publisher.placeOrder('DH02', 500_000);
```

```text
Đã đặt đơn DH01
  Email xác nhận DH01
  Cộng 20 điểm
Đã đặt đơn DH02
  Cộng 50 điểm
```

```python
# observer_demo.py
from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class OrderPlaced:
    order_id: str
    total: int


class OrderListener(Protocol):
    def on_order_placed(self, event: OrderPlaced) -> None: ...


class OrderPublisher:
    def __init__(self) -> None:
        self._listeners: list[OrderListener] = []

    def subscribe(self, listener: OrderListener) -> None:
        self._listeners.append(listener)

    def unsubscribe(self, listener: OrderListener) -> None:
        self._listeners.remove(listener)

    def place_order(self, order_id: str, total: int) -> None:
        print(f"Đã đặt đơn {order_id}")
        event = OrderPlaced(order_id, total)
        # Duyệt trên bản sao, phòng khi có người đăng ký hoặc hủy giữa chừng
        for listener in list(self._listeners):
            listener.on_order_placed(event)


class EmailListener:
    def on_order_placed(self, event: OrderPlaced) -> None:
        print(f"  Email xác nhận {event.order_id}")


class LoyaltyListener:
    def on_order_placed(self, event: OrderPlaced) -> None:
        print(f"  Cộng {event.total // 10_000} điểm")


if __name__ == "__main__":
    publisher = OrderPublisher()
    email = EmailListener()

    publisher.subscribe(email)
    publisher.subscribe(LoyaltyListener())
    publisher.place_order("DH01", 200_000)

    publisher.unsubscribe(email)
    publisher.place_order("DH02", 500_000)
```

```text
Đã đặt đơn DH01
  Email xác nhận DH01
  Cộng 20 điểm
Đã đặt đơn DH02
  Cộng 50 điểm
```

```php
<?php
// observer-demo.php
declare(strict_types=1);

final readonly class OrderPlaced
{
    public function __construct(public string $orderId, public int $total)
    {
    }
}

interface OrderListener
{
    public function onOrderPlaced(OrderPlaced $event): void;
}

class OrderPublisher
{
    /** @var array<int, OrderListener> */
    private array $listeners = [];

    public function subscribe(OrderListener $listener): void
    {
        $this->listeners[spl_object_id($listener)] = $listener;
    }

    public function unsubscribe(OrderListener $listener): void
    {
        unset($this->listeners[spl_object_id($listener)]);
    }

    public function placeOrder(string $orderId, int $total): void
    {
        echo "Đã đặt đơn $orderId\n";
        $event = new OrderPlaced($orderId, $total);
        // foreach duyệt trên bản sao của mảng, nên đăng ký hoặc hủy giữa chừng vẫn an toàn
        foreach ($this->listeners as $listener) {
            $listener->onOrderPlaced($event);
        }
    }
}

class EmailListener implements OrderListener
{
    public function onOrderPlaced(OrderPlaced $event): void
    {
        echo "  Email xác nhận {$event->orderId}\n";
    }
}

class LoyaltyListener implements OrderListener
{
    public function onOrderPlaced(OrderPlaced $event): void
    {
        echo '  Cộng ', intdiv($event->total, 10_000), " điểm\n";
    }
}

$publisher = new OrderPublisher();
$email = new EmailListener();

$publisher->subscribe($email);
$publisher->subscribe(new LoyaltyListener());
$publisher->placeOrder('DH01', 200_000);

$publisher->unsubscribe($email);
$publisher->placeOrder('DH02', 500_000);
```

```text
Đã đặt đơn DH01
  Email xác nhận DH01
  Cộng 20 điểm
Đã đặt đơn DH02
  Cộng 50 điểm
```

:::typescript

Khi người nghe chỉ có một method, code TypeScript thường đăng ký thẳng một hàm. `subscribe` trả về hàm để hủy, nơi đăng ký không phải giữ lại listener:

```typescript
type Listener = (event: OrderPlaced) => void;

const listeners = new Set<Listener>();

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
```

:::

:::python

Khi người nghe chỉ có một method, code Python thường đăng ký thẳng một hàm, không cần class:

```python
listeners: list[Callable[[OrderPlaced], None]] = []

listeners.append(lambda event: print(f"SMS: {event.order_id}"))

for notify in list(listeners):
    notify(event)
```

:::

:::php

Khi người nghe chỉ có một method, code PHP thường đăng ký thẳng một closure, không cần class:

```php
<?php

$listeners[] = fn (OrderPlaced $event) => print("SMS: {$event->orderId}\n");

foreach ($listeners as $notify) {
    $notify($event);
}
```

:::

Vài điểm dễ vấp:

- **Rò rỉ bộ nhớ:** bên phát giữ tham chiếu tới người nghe. Người nghe hết việc mà không `unsubscribe` thì không được thu gom khi bên phát còn sống.
- **Lỗi lan truyền:** ví dụ trên chạy đồng bộ. Một người nghe ném exception thì những người sau không được báo và `placeOrder` cũng hỏng theo. Code thật cần quyết định rõ cách xử lý lỗi.
- **Thứ tự:** đừng để người nghe này phụ thuộc vào việc người nghe kia đã chạy trước.

## Khi nào dùng

- Một thay đổi kéo theo nhiều phản ứng, và danh sách phản ứng còn thay đổi.
- Muốn thêm phản ứng mới mà không sửa nơi phát sinh sự kiện.

## Khi nào không nên dùng

- Các bước phải chạy theo thứ tự và phụ thuộc kết quả của nhau. Gọi thẳng rõ ràng hơn.
- Việc đó thất bại thì thao tác chính cũng phải thất bại. Ví dụ giữ hàng trong kho: hết hàng thì không được đặt đơn, nên hãy gọi thẳng kho và kiểm tra kết quả. Gửi email hay cộng điểm thì có thể làm lại sau.
- Chỉ có đúng một nơi nhận và không có dấu hiệu sẽ thêm.
- Luồng xử lý quan trọng cần đọc phát hiểu ngay. Sự kiện làm luồng khó lần theo hơn.

## Trong thực tế

:::java

- `java.beans.PropertyChangeListener` và các listener của Swing như `ActionListener`.
- `java.util.concurrent.Flow` (từ Java 9): chuẩn publish/subscribe có kiểm soát tốc độ nhận.
- Spring: `ApplicationEventPublisher` và `@EventListener`. Mặc định listener chạy đồng bộ, trong cùng luồng với bên phát.
- `java.util.Observer` và `Observable` bị deprecated từ Java 9. Hãy tự viết interface như ví dụ trên.

:::

:::typescript

- `EventEmitter` của Node.js: `emitter.on('order', listener)`. Listener chạy đồng bộ theo thứ tự đăng ký. Một listener ném lỗi thì những listener sau không được gọi.
- `addEventListener` trên trình duyệt. Truyền `signal` của một `AbortController` để hủy nhiều listener cùng lúc.
- RxJS: `Observable` là Observer mở rộng, có thêm toán tử lọc, gộp và báo khi luồng dữ liệu kết thúc.

:::

:::python

- Signal của Django, ví dụ `post_save`. `send()` để lỗi của một receiver lan ra ngoài, còn `send_robust()` bắt lỗi lại rồi báo tiếp cho các receiver khác.
- Django signal mặc định chỉ giữ tham chiếu yếu tới receiver, nên một hàm cục bộ có thể bị thu gom và lặng lẽ ngừng nhận tin.
- Signal của Flask, dùng thư viện `blinker`.

:::

:::php

- `SplSubject` và `SplObserver`: hai interface có sẵn cho pattern này. `update()` chỉ nhận chính subject, không nhận event, nên nhiều dự án tự viết interface như ví dụ trên.
- PSR-14 chuẩn hóa cách phát sự kiện. `EventDispatcher` của Symfony làm theo chuẩn này.
- Event của Laravel: `OrderPlaced::dispatch($order)`. Listener implement `ShouldQueue` thì chạy sau, trong hàng đợi.

:::

## Bài tập

1. Viết `Stock` báo cho người theo dõi khi giá cổ phiếu đổi. Chỉ báo khi giá thật sự khác giá cũ.
2. Sửa `OrderPublisher` để một listener ném lỗi không làm hỏng các listener còn lại.
