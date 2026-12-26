---
title: "State"
description: "Object đổi hành vi khi trạng thái bên trong thay đổi, nhờ giao việc cho một object trạng thái."
hint: "hành vi đổi theo trạng thái"
group: "behavioral"
order: 9
stage: 2
---

## Vấn đề

Đơn hàng đi qua các trạng thái mới, đã thanh toán, đã giao. Mỗi thao tác hợp lệ hay không tùy vào trạng thái:

```java
class NaiveOrder {
    private String status = "NEW";

    void pay() {
        if (status.equals("NEW")) status = "PAID";
        else if (status.equals("PAID")) throw new IllegalStateException("Đã thanh toán");
        else throw new IllegalStateException("Không thể thanh toán");
    }

    void ship() {
        if (status.equals("PAID")) status = "SHIPPED";
        else throw new IllegalStateException("Không thể giao");
    }
}
```

```typescript
class NaiveOrder {
  #status: 'NEW' | 'PAID' | 'SHIPPED' = 'NEW';

  pay(): void {
    if (this.#status === 'NEW') this.#status = 'PAID';
    else if (this.#status === 'PAID') throw new Error('Đã thanh toán');
    else throw new Error('Không thể thanh toán');
  }

  ship(): void {
    if (this.#status === 'PAID') this.#status = 'SHIPPED';
    else throw new Error('Không thể giao');
  }
}
```

```python
class NaiveOrder:
    def __init__(self) -> None:
        self._status = "NEW"

    def pay(self) -> None:
        if self._status == "NEW":
            self._status = "PAID"
        elif self._status == "PAID":
            raise ValueError("Đã thanh toán")
        else:
            raise ValueError("Không thể thanh toán")

    def ship(self) -> None:
        if self._status == "PAID":
            self._status = "SHIPPED"
        else:
            raise ValueError("Không thể giao")
```

```php
<?php
class NaiveOrder
{
    private string $status = 'NEW';

    public function pay(): void
    {
        if ($this->status === 'NEW') {
            $this->status = 'PAID';
        } elseif ($this->status === 'PAID') {
            throw new LogicException('Đã thanh toán');
        } else {
            throw new LogicException('Không thể thanh toán');
        }
    }

    public function ship(): void
    {
        if ($this->status === 'PAID') {
            $this->status = 'SHIPPED';
        } else {
            throw new LogicException('Không thể giao');
        }
    }
}
```

Luật của một trạng thái nằm rải ở mọi method. Muốn biết đơn đã thanh toán làm được gì, bạn phải đọc hết class.

Thêm trạng thái cũng dễ sót. Ví dụ đơn "trả góp" vừa được trả tiền tiếp, vừa được giao, nên phải sửa cả `pay()` và `ship()`. Quên một chỗ thì không có gì cảnh báo, và nhánh `else` sẽ từ chối một thao tác đáng lẽ hợp lệ.

## Ý tưởng

Mỗi trạng thái là một class, biết mình cho phép thao tác nào và chuyển sang trạng thái nào. Đơn hàng chỉ giữ trạng thái hiện tại và chuyển lời gọi cho nó.

## Các vai

- **Context:** `Order`, giữ trạng thái hiện tại.
- **State:** `OrderState`, khai báo các thao tác. Mặc định là từ chối.
- **Concrete State:** `NewState`, `PaidState`, `ShippedState`.

## Ví dụ

```java
// StateDemo.java
class StateDemo {
    public static void main(String[] args) {
        Order order = new Order();
        tryRun(order::ship); // chưa thanh toán nên bị từ chối
        tryRun(order::pay);
        tryRun(order::ship);
        tryRun(order::pay);
    }

    static void tryRun(Runnable action) {
        try {
            action.run();
        } catch (IllegalStateException e) {
            System.out.println("Lỗi: " + e.getMessage());
        }
    }
}

class Order {
    private OrderState state = new NewState();

    void pay() { state.pay(this); }

    void ship() { state.ship(this); }

    void changeState(OrderState next) {
        System.out.println(state.name() + " -> " + next.name());
        state = next;
    }
}

interface OrderState {
    String name();

    default void pay(Order order) {
        throw new IllegalStateException("Không thể thanh toán khi đơn " + name());
    }

    default void ship(Order order) {
        throw new IllegalStateException("Không thể giao khi đơn " + name());
    }
}

class NewState implements OrderState {
    public String name() { return "MỚI"; }

    @Override
    public void pay(Order order) { order.changeState(new PaidState()); }
}

class PaidState implements OrderState {
    public String name() { return "ĐÃ THANH TOÁN"; }

    @Override
    public void ship(Order order) { order.changeState(new ShippedState()); }
}

class ShippedState implements OrderState {
    public String name() { return "ĐÃ GIAO"; }
}
```

```text
Lỗi: Không thể giao khi đơn MỚI
MỚI -> ĐÃ THANH TOÁN
ĐÃ THANH TOÁN -> ĐÃ GIAO
Lỗi: Không thể thanh toán khi đơn ĐÃ GIAO
```

```typescript
// state-demo.ts

class InvalidActionError extends Error {}

// Interface của TypeScript không chứa được code mặc định, nên dùng abstract class
abstract class OrderState {
  abstract readonly name: string;

  pay(order: Order): void {
    throw new InvalidActionError(`Không thể thanh toán khi đơn ${this.name}`);
  }

  ship(order: Order): void {
    throw new InvalidActionError(`Không thể giao khi đơn ${this.name}`);
  }
}

class NewState extends OrderState {
  readonly name = 'MỚI';

  override pay(order: Order): void {
    order.changeState(new PaidState());
  }
}

class PaidState extends OrderState {
  readonly name = 'ĐÃ THANH TOÁN';

  override ship(order: Order): void {
    order.changeState(new ShippedState());
  }
}

class ShippedState extends OrderState {
  readonly name = 'ĐÃ GIAO';
}

class Order {
  #state: OrderState = new NewState();

  pay(): void {
    this.#state.pay(this);
  }

  ship(): void {
    this.#state.ship(this);
  }

  changeState(next: OrderState): void {
    console.log(`${this.#state.name} -> ${next.name}`);
    this.#state = next;
  }
}

function tryRun(action: () => void): void {
  try {
    action();
  } catch (error) {
    if (!(error instanceof InvalidActionError)) throw error;
    console.log(`Lỗi: ${error.message}`);
  }
}

const order = new Order();
tryRun(() => order.ship()); // chưa thanh toán nên bị từ chối
tryRun(() => order.pay());
tryRun(() => order.ship());
tryRun(() => order.pay());
```

```text
Lỗi: Không thể giao khi đơn MỚI
MỚI -> ĐÃ THANH TOÁN
ĐÃ THANH TOÁN -> ĐÃ GIAO
Lỗi: Không thể thanh toán khi đơn ĐÃ GIAO
```

```python
# state_demo.py
from __future__ import annotations

from abc import ABC
from typing import Callable


class InvalidActionError(Exception):
    pass


class OrderState(ABC):
    name: str

    def pay(self, order: Order) -> None:
        raise InvalidActionError(f"Không thể thanh toán khi đơn {self.name}")

    def ship(self, order: Order) -> None:
        raise InvalidActionError(f"Không thể giao khi đơn {self.name}")


class NewState(OrderState):
    name = "MỚI"

    def pay(self, order: Order) -> None:
        order.change_state(PaidState())


class PaidState(OrderState):
    name = "ĐÃ THANH TOÁN"

    def ship(self, order: Order) -> None:
        order.change_state(ShippedState())


class ShippedState(OrderState):
    name = "ĐÃ GIAO"


class Order:
    def __init__(self) -> None:
        self._state: OrderState = NewState()

    def pay(self) -> None:
        self._state.pay(self)

    def ship(self) -> None:
        self._state.ship(self)

    def change_state(self, next_state: OrderState) -> None:
        print(f"{self._state.name} -> {next_state.name}")
        self._state = next_state


def try_run(action: Callable[[], None]) -> None:
    try:
        action()
    except InvalidActionError as error:
        print(f"Lỗi: {error}")


if __name__ == "__main__":
    order = Order()
    try_run(order.ship)  # chưa thanh toán nên bị từ chối
    try_run(order.pay)
    try_run(order.ship)
    try_run(order.pay)
```

```text
Lỗi: Không thể giao khi đơn MỚI
MỚI -> ĐÃ THANH TOÁN
ĐÃ THANH TOÁN -> ĐÃ GIAO
Lỗi: Không thể thanh toán khi đơn ĐÃ GIAO
```

```php
<?php
// state-demo.php
declare(strict_types=1);

final class InvalidActionException extends LogicException
{
}

// Interface của PHP không chứa được code mặc định, nên dùng abstract class
abstract class OrderState
{
    abstract public function name(): string;

    public function pay(Order $order): void
    {
        throw new InvalidActionException("Không thể thanh toán khi đơn {$this->name()}");
    }

    public function ship(Order $order): void
    {
        throw new InvalidActionException("Không thể giao khi đơn {$this->name()}");
    }
}

final class NewState extends OrderState
{
    public function name(): string
    {
        return 'MỚI';
    }

    public function pay(Order $order): void
    {
        $order->changeState(new PaidState());
    }
}

final class PaidState extends OrderState
{
    public function name(): string
    {
        return 'ĐÃ THANH TOÁN';
    }

    public function ship(Order $order): void
    {
        $order->changeState(new ShippedState());
    }
}

final class ShippedState extends OrderState
{
    public function name(): string
    {
        return 'ĐÃ GIAO';
    }
}

final class Order
{
    private OrderState $state;

    public function __construct()
    {
        $this->state = new NewState();
    }

    public function pay(): void
    {
        $this->state->pay($this);
    }

    public function ship(): void
    {
        $this->state->ship($this);
    }

    public function changeState(OrderState $next): void
    {
        echo "{$this->state->name()} -> {$next->name()}\n";
        $this->state = $next;
    }
}

function tryRun(callable $action): void
{
    try {
        $action();
    } catch (InvalidActionException $e) {
        echo "Lỗi: {$e->getMessage()}\n";
    }
}

$order = new Order();
tryRun($order->ship(...)); // chưa thanh toán nên bị từ chối
tryRun($order->pay(...));
tryRun($order->ship(...));
tryRun($order->pay(...));
```

```text
Lỗi: Không thể giao khi đơn MỚI
MỚI -> ĐÃ THANH TOÁN
ĐÃ THANH TOÁN -> ĐÃ GIAO
Lỗi: Không thể thanh toán khi đơn ĐÃ GIAO
```

**So với Strategy:** cấu trúc gần như giống hệt, khác ở mục đích.

| | Strategy | State |
|---|---|---|
| Ai chọn | Thường là bên gọi | Thường là chính các trạng thái, hoặc context |
| Các lựa chọn có biết nhau không | Không | Có thể, vì trạng thái này chuyển sang trạng thái kia |
| Trả lời câu hỏi | Làm việc này *bằng cách nào*? | *Đang ở đâu* thì được làm gì? |

## Khi nào dùng

- Hành vi phụ thuộc nhiều vào trạng thái, và cùng một chuỗi `if/else` lặp lại ở nhiều method.
- Mỗi trạng thái có logic riêng đáng kể.

## Khi nào không nên dùng

- Ít trạng thái, logic đơn giản. Một danh sách trạng thái cố định (enum hoặc union type) kèm bảng các bước chuyển hợp lệ thường là đủ.
- Trạng thái chỉ để hiển thị, không làm đổi hành vi.

## Trong thực tế

:::java

- Spring Statemachine là thư viện để mô tả trạng thái và các bước chuyển.
- `Thread.State` của JDK chỉ là một `enum` cho biết trạng thái, **không** phải State pattern.

:::

:::typescript

- XState là thư viện để mô tả trạng thái và các bước chuyển, dùng được cả ở frontend lẫn backend.
- `WebSocket.readyState` chỉ là một con số cho biết trạng thái, **không** phải State pattern.

:::

:::python

- `transitions` là thư viện để mô tả trạng thái và các bước chuyển.
- `TextChoices` của Django, hay dùng cho trường `status`, chỉ là danh sách giá trị, **không** phải State pattern.

:::

:::php

- Symfony Workflow là component để mô tả trạng thái và các bước chuyển.
- `spatie/laravel-model-states` cho mỗi trạng thái của model Eloquent là một class riêng, đúng kiểu State pattern.
- Một `enum` dùng cho cột `status` chỉ là danh sách giá trị, **không** phải State pattern.

:::

## Bài tập

1. Thêm trạng thái `CancelledState`: hủy được khi đơn mới hoặc đã thanh toán, không hủy được khi đã giao. Bạn phải sửa những class nào?

:::java

2. Viết lại bằng `enum OrderStatus` có method `canMoveTo(OrderStatus next)`. Bản nào dễ đọc hơn trong trường hợp này?

:::

:::typescript

2. Viết lại bằng union type `OrderStatus` và một object ghi các bước chuyển hợp lệ của từng trạng thái. Bản nào dễ đọc hơn trong trường hợp này?

:::

:::python

2. Viết lại bằng `class OrderStatus(Enum)` có method `can_move_to(next_status)`. Bản nào dễ đọc hơn trong trường hợp này?

:::

:::php

2. Viết lại bằng `enum OrderStatus` có method `canMoveTo(self $next)`. Bản nào dễ đọc hơn trong trường hợp này?

:::
