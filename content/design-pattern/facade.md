---
title: "Facade"
description: "Cung cấp một cửa vào đơn giản cho một nhóm class phức tạp bên trong."
hint: "một cửa vào đơn giản"
group: "structural"
order: 11
stage: 2
---

## Vấn đề

Để đặt một đơn hàng, controller phải kiểm tra kho, tính tiền, thanh toán, tạo vận đơn, đúng thứ tự. App mobile và trang quản trị cũng cần làm y như vậy. Mỗi nơi tự ghép các bước, và mọi nơi đều phụ thuộc vào cả bốn class.

## Ý tưởng

Tạo một class đứng trước, có method `placeOrder()` lo việc điều phối. Bên gọi chỉ biết class này. Các class bên trong vẫn dùng trực tiếp được khi thật sự cần.

## Các vai

- **Facade:** `CheckoutFacade`.
- **Subsystem:** `InventoryService`, `PaymentService`, `ShippingService`. Chúng không biết facade tồn tại.
- **Client:** đoạn code gọi `placeOrder`.

## Ví dụ

```java
// FacadeDemo.java
import java.util.HashMap;
import java.util.Map;

class FacadeDemo {
    public static void main(String[] args) {
        CheckoutFacade checkout = new CheckoutFacade(
                new InventoryService(), new PaymentService(), new ShippingService());

        System.out.println(checkout.placeOrder("Bàn phím", 500_000));
        System.out.println(checkout.placeOrder("Bàn phím", 500_000));
    }
}

class CheckoutFacade {
    private final InventoryService inventory;
    private final PaymentService payment;
    private final ShippingService shipping;

    CheckoutFacade(InventoryService inventory, PaymentService payment, ShippingService shipping) {
        this.inventory = inventory;
        this.payment = payment;
        this.shipping = shipping;
    }

    String placeOrder(String product, long price) {
        if (!inventory.reserve(product)) {
            return "Thất bại: hết hàng";
        }
        payment.charge(price);
        return "Thành công, mã vận đơn " + shipping.createShipment(product);
    }
}

class InventoryService {
    private final Map<String, Integer> stock = new HashMap<>(Map.of("Bàn phím", 1));

    boolean reserve(String product) {
        int quantity = stock.getOrDefault(product, 0);
        if (quantity == 0) return false;
        stock.put(product, quantity - 1);
        return true;
    }
}

class PaymentService {
    void charge(long amount) { System.out.println("Thu " + amount + " đồng"); }
}

class ShippingService {
    private int nextId = 1;

    String createShipment(String product) { return "VD-" + nextId++; }
}
```

```text
Thu 500000 đồng
Thành công, mã vận đơn VD-1
Thất bại: hết hàng
```

```typescript
// facade-demo.ts

class InventoryService {
  readonly #stock = new Map([['Bàn phím', 1]]);

  reserve(product: string): boolean {
    const quantity = this.#stock.get(product) ?? 0;
    if (quantity === 0) return false;
    this.#stock.set(product, quantity - 1);
    return true;
  }
}

class PaymentService {
  charge(amount: number): void {
    console.log(`Thu ${amount} đồng`);
  }
}

class ShippingService {
  #nextId = 1;

  createShipment(product: string): string {
    return `VD-${this.#nextId++}`;
  }
}

class CheckoutFacade {
  readonly #inventory: InventoryService;
  readonly #payment: PaymentService;
  readonly #shipping: ShippingService;

  constructor(inventory: InventoryService, payment: PaymentService, shipping: ShippingService) {
    this.#inventory = inventory;
    this.#payment = payment;
    this.#shipping = shipping;
  }

  placeOrder(product: string, price: number): string {
    if (!this.#inventory.reserve(product)) {
      return 'Thất bại: hết hàng';
    }
    this.#payment.charge(price);
    return `Thành công, mã vận đơn ${this.#shipping.createShipment(product)}`;
  }
}

const checkout = new CheckoutFacade(new InventoryService(), new PaymentService(), new ShippingService());

console.log(checkout.placeOrder('Bàn phím', 500_000));
console.log(checkout.placeOrder('Bàn phím', 500_000));
```

```text
Thu 500000 đồng
Thành công, mã vận đơn VD-1
Thất bại: hết hàng
```

```python
# facade_demo.py
from itertools import count


class InventoryService:
    def __init__(self) -> None:
        self._stock = {"Bàn phím": 1}

    def reserve(self, product: str) -> bool:
        quantity = self._stock.get(product, 0)
        if quantity == 0:
            return False
        self._stock[product] = quantity - 1
        return True


class PaymentService:
    def charge(self, amount: int) -> None:
        print(f"Thu {amount} đồng")


class ShippingService:
    def __init__(self) -> None:
        self._ids = count(1)

    def create_shipment(self, product: str) -> str:
        return f"VD-{next(self._ids)}"


class CheckoutFacade:
    def __init__(
        self, inventory: InventoryService, payment: PaymentService, shipping: ShippingService
    ) -> None:
        self._inventory = inventory
        self._payment = payment
        self._shipping = shipping

    def place_order(self, product: str, price: int) -> str:
        if not self._inventory.reserve(product):
            return "Thất bại: hết hàng"
        self._payment.charge(price)
        return f"Thành công, mã vận đơn {self._shipping.create_shipment(product)}"


if __name__ == "__main__":
    checkout = CheckoutFacade(InventoryService(), PaymentService(), ShippingService())

    print(checkout.place_order("Bàn phím", 500_000))
    print(checkout.place_order("Bàn phím", 500_000))
```

```text
Thu 500000 đồng
Thành công, mã vận đơn VD-1
Thất bại: hết hàng
```

```php
<?php
// facade-demo.php
declare(strict_types=1);

final class InventoryService
{
    /** @var array<string, int> */
    private array $stock = ['Bàn phím' => 1];

    public function reserve(string $product): bool
    {
        $quantity = $this->stock[$product] ?? 0;
        if ($quantity === 0) {
            return false;
        }
        $this->stock[$product] = $quantity - 1;
        return true;
    }
}

final class PaymentService
{
    public function charge(int $amount): void
    {
        echo "Thu {$amount} đồng\n";
    }
}

final class ShippingService
{
    private int $nextId = 1;

    public function createShipment(string $product): string
    {
        return 'VD-' . $this->nextId++;
    }
}

final class CheckoutFacade
{
    public function __construct(
        private readonly InventoryService $inventory,
        private readonly PaymentService $payment,
        private readonly ShippingService $shipping,
    ) {
    }

    public function placeOrder(string $product, int $price): string
    {
        if (!$this->inventory->reserve($product)) {
            return 'Thất bại: hết hàng';
        }
        $this->payment->charge($price);
        return "Thành công, mã vận đơn {$this->shipping->createShipment($product)}";
    }
}

$checkout = new CheckoutFacade(new InventoryService(), new PaymentService(), new ShippingService());

echo $checkout->placeOrder('Bàn phím', 500_000), "\n";
echo $checkout->placeOrder('Bàn phím', 500_000), "\n";
```

```text
Thu 500000 đồng
Thành công, mã vận đơn VD-1
Thất bại: hết hàng
```

:::typescript

Facade không bắt buộc là class. Một module chỉ `export` hàm `placeOrder` và giữ kín các phần còn lại cũng là facade.

:::

:::python

Facade không bắt buộc là class. Một module có hàm `place_order` gọi các phần bên trong cũng là facade.

:::

:::php

**Đừng nhầm với Facade của Laravel.** `Cache::get()` hay `Route::get()` là cú pháp tĩnh để gọi một object nằm trong container. Mục đích chính là gọi cho ngắn, không phải gom nhiều bước của nhiều class như ở đây.

:::

## Khi nào dùng

- Nhiều nơi phải lặp lại cùng một chuỗi lời gọi tới nhiều class.
- Muốn che một thư viện phức tạp, hoặc tạo ranh giới giữa các module.

## Khi nào không nên dùng

- Facade chỉ chuyển tiếp từng method một, không đơn giản hóa được gì.
- Facade phình ra thành class làm mọi việc. Hãy tách theo từng nghiệp vụ, và để logic chi tiết ở các class bên trong.

## Trong thực tế

:::java

- SLF4J: tên đầy đủ là *Simple Logging Facade for Java*, che các thư viện log phía sau.
- Trong ứng dụng Spring, một class `@Service` điều phối nhiều service và repository thường đóng vai trò facade.

:::

:::typescript

- `axios`: một cách gọi chung, bên dưới dùng `XMLHttpRequest` trên trình duyệt và module `http` trên Node.
- Trong ứng dụng NestJS, một service điều phối nhiều service và repository thường đóng vai trò facade.

:::

:::python

- `requests.get()`: một lời gọi lo cả việc tạo session, gửi request và đọc response.
- `subprocess.run()`: che phần tạo `Popen`, chờ tiến trình xong và gom kết quả.

:::

:::php

- `Client` của Guzzle: một cách gửi request đơn giản, che phần làm việc với cURL và các middleware bên dưới.
- Trong ứng dụng Laravel hoặc Symfony, một class service điều phối nhiều service và repository thường đóng vai trò facade.

:::

## Bài tập

1. Viết `VideoConverterFacade` với một method `convert(file, format)`, bên trong gồm đọc file, giải mã, nén, ghi file (in ra console là được).
2. Sửa `charge()` để ném exception khi số tiền vượt 1.000.000. Lúc đó hàng đã giữ sẽ ra sao? Thêm method `release(product)` vào `InventoryService`, rồi sửa `placeOrder()` để trả hàng lại kho khi thanh toán lỗi.
