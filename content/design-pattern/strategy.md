---
title: "Strategy"
description: "Tách mỗi thuật toán thành một object riêng để thay đổi qua lại mà không sửa nơi sử dụng."
hint: "thay đổi thuật toán"
group: "behavioral"
order: 1
stage: 1
---

## Vấn đề

Cửa hàng có nhiều cách tính phí giao hàng. Cách viết đầu tiên thường là:

```java
class ShippingCalculator {
    long fee(String type, int weightKg) {
        if (type.equals("STANDARD")) {
            return 15_000 + 2_000L * weightKg;
        } else if (type.equals("EXPRESS")) {
            // trọn gói 2 kg đầu, sau đó tính từng kg vượt
            return 40_000 + 10_000L * Math.max(0, weightKg - 2);
        }
        throw new IllegalArgumentException("Không hỗ trợ: " + type);
    }
}
```

```typescript
class ShippingCalculator {
  fee(type: string, weightKg: number): number {
    if (type === 'STANDARD') {
      return 15_000 + 2_000 * weightKg;
    } else if (type === 'EXPRESS') {
      // trọn gói 2 kg đầu, sau đó tính từng kg vượt
      return 40_000 + 10_000 * Math.max(0, weightKg - 2);
    }
    throw new Error(`Không hỗ trợ: ${type}`);
  }
}
```

```python
class ShippingCalculator:
    def fee(self, kind: str, weight_kg: int) -> int:
        if kind == "STANDARD":
            return 15_000 + 2_000 * weight_kg
        elif kind == "EXPRESS":
            # trọn gói 2 kg đầu, sau đó tính từng kg vượt
            return 40_000 + 10_000 * max(0, weight_kg - 2)
        raise ValueError(f"Không hỗ trợ: {kind}")
```

```php
<?php

class ShippingCalculator
{
    public function fee(string $type, int $weightKg): int
    {
        if ($type === 'STANDARD') {
            return 15_000 + 2_000 * $weightKg;
        } elseif ($type === 'EXPRESS') {
            // trọn gói 2 kg đầu, sau đó tính từng kg vượt
            return 40_000 + 10_000 * max(0, $weightKg - 2);
        }
        throw new InvalidArgumentException("Không hỗ trợ: $type");
    }
}
```

Mỗi cách giao mới lại phải sửa method này. Càng về sau, các nhánh càng dài, khó test riêng và dễ sửa nhầm lẫn nhau.

## Ý tưởng

Đưa mỗi nhánh thành một class cùng implement một interface. Nơi sử dụng giữ một tham chiếu tới interface đó và gọi nó, không cần biết đang dùng thuật toán nào.

## Các vai

- **Strategy** (interface chung): `ShippingStrategy`
- **Concrete Strategy** (từng thuật toán): `StandardShipping`, `ExpressShipping`
- **Context** (nơi sử dụng): `Checkout`

## Ví dụ

```java
// StrategyDemo.java
class StrategyDemo {
    public static void main(String[] args) {
        Checkout checkout = new Checkout(new StandardShipping());
        System.out.println("Thường: " + checkout.total(200_000, 3));

        checkout.setShipping(new ExpressShipping());
        System.out.println("Nhanh: " + checkout.total(200_000, 3));

        // Interface chỉ có một method nên dùng lambda được
        checkout.setShipping(weightKg -> 0);
        System.out.println("Miễn phí: " + checkout.total(200_000, 3));
    }
}

@FunctionalInterface
interface ShippingStrategy {
    long fee(int weightKg);
}

class StandardShipping implements ShippingStrategy {
    public long fee(int weightKg) { return 15_000 + 2_000L * weightKg; }
}

class ExpressShipping implements ShippingStrategy {
    // Trọn gói 2 kg đầu, sau đó tính từng kg vượt
    public long fee(int weightKg) { return 40_000 + 10_000L * Math.max(0, weightKg - 2); }
}

class Checkout {
    private ShippingStrategy shipping;

    Checkout(ShippingStrategy shipping) { this.shipping = shipping; }

    void setShipping(ShippingStrategy shipping) { this.shipping = shipping; }

    long total(long itemsPrice, int weightKg) {
        return itemsPrice + shipping.fee(weightKg);
    }
}
```

```text
Thường: 221000
Nhanh: 250000
Miễn phí: 200000
```

```typescript
// strategy-demo.ts
interface ShippingStrategy {
  fee(weightKg: number): number;
}

class StandardShipping implements ShippingStrategy {
  fee(weightKg: number): number {
    return 15_000 + 2_000 * weightKg;
  }
}

class ExpressShipping implements ShippingStrategy {
  // Trọn gói 2 kg đầu, sau đó tính từng kg vượt
  fee(weightKg: number): number {
    return 40_000 + 10_000 * Math.max(0, weightKg - 2);
  }
}

class Checkout {
  #shipping: ShippingStrategy;

  constructor(shipping: ShippingStrategy) {
    this.#shipping = shipping;
  }

  setShipping(shipping: ShippingStrategy): void {
    this.#shipping = shipping;
  }

  total(itemsPrice: number, weightKg: number): number {
    return itemsPrice + this.#shipping.fee(weightKg);
  }
}

const checkout = new Checkout(new StandardShipping());
console.log(`Thường: ${checkout.total(200_000, 3)}`);

checkout.setShipping(new ExpressShipping());
console.log(`Nhanh: ${checkout.total(200_000, 3)}`);

// Object nào có method fee() đúng kiểu cũng dùng được, không cần class
checkout.setShipping({ fee: () => 0 });
console.log(`Miễn phí: ${checkout.total(200_000, 3)}`);
```

```text
Thường: 221000
Nhanh: 250000
Miễn phí: 200000
```

```python
# strategy_demo.py
from typing import Protocol


class ShippingStrategy(Protocol):
    def fee(self, weight_kg: int) -> int: ...


# Có method fee() đúng kiểu là đủ, không phải kế thừa ShippingStrategy
class StandardShipping:
    def fee(self, weight_kg: int) -> int:
        return 15_000 + 2_000 * weight_kg


class ExpressShipping:
    # Trọn gói 2 kg đầu, sau đó tính từng kg vượt
    def fee(self, weight_kg: int) -> int:
        return 40_000 + 10_000 * max(0, weight_kg - 2)


class FreeShipping:
    def fee(self, weight_kg: int) -> int:
        return 0


class Checkout:
    def __init__(self, shipping: ShippingStrategy) -> None:
        self.shipping = shipping  # gán lại được, không cần setter

    def total(self, items_price: int, weight_kg: int) -> int:
        return items_price + self.shipping.fee(weight_kg)


if __name__ == "__main__":
    checkout = Checkout(StandardShipping())
    print(f"Thường: {checkout.total(200_000, 3)}")

    checkout.shipping = ExpressShipping()
    print(f"Nhanh: {checkout.total(200_000, 3)}")

    checkout.shipping = FreeShipping()
    print(f"Miễn phí: {checkout.total(200_000, 3)}")
```

```text
Thường: 221000
Nhanh: 250000
Miễn phí: 200000
```

```php
<?php
// strategy-demo.php
declare(strict_types=1);

interface ShippingStrategy
{
    public function fee(int $weightKg): int;
}

class StandardShipping implements ShippingStrategy
{
    public function fee(int $weightKg): int
    {
        return 15_000 + 2_000 * $weightKg;
    }
}

class ExpressShipping implements ShippingStrategy
{
    // Trọn gói 2 kg đầu, sau đó tính từng kg vượt
    public function fee(int $weightKg): int
    {
        return 40_000 + 10_000 * max(0, $weightKg - 2);
    }
}

class Checkout
{
    public function __construct(private ShippingStrategy $shipping)
    {
    }

    public function setShipping(ShippingStrategy $shipping): void
    {
        $this->shipping = $shipping;
    }

    public function total(int $itemsPrice, int $weightKg): int
    {
        return $itemsPrice + $this->shipping->fee($weightKg);
    }
}

$checkout = new Checkout(new StandardShipping());
echo "Thường: {$checkout->total(200_000, 3)}\n";

$checkout->setShipping(new ExpressShipping());
echo "Nhanh: {$checkout->total(200_000, 3)}\n";

// Chỉ dùng một lần thì viết class ẩn danh ngay tại chỗ
$checkout->setShipping(new class implements ShippingStrategy {
    public function fee(int $weightKg): int
    {
        return 0;
    }
});
echo "Miễn phí: {$checkout->total(200_000, 3)}\n";
```

```text
Thường: 221000
Nhanh: 250000
Miễn phí: 200000
```

`Checkout` không đổi dòng nào khi có thêm cách giao mới. Thuật toán ngắn thì viết thành một hàm là đủ. Thuật toán dài hoặc có cấu hình riêng thì nên viết thành class có tên.

:::typescript

Khi strategy chỉ có một method, code TypeScript thường bỏ hẳn interface và class, truyền thẳng hàm:

```typescript
type ShippingStrategy = (weightKg: number) => number;

const standard: ShippingStrategy = (weightKg) => 15_000 + 2_000 * weightKg;
const free: ShippingStrategy = () => 0;
```

:::

:::python

Khi strategy chỉ có một method, code Python thường bỏ hẳn class và truyền thẳng hàm. `Checkout` khi đó gọi `self.shipping(weight_kg)`:

```python
from typing import Callable

ShippingStrategy = Callable[[int], int]


def standard(weight_kg: int) -> int:
    return 15_000 + 2_000 * weight_kg


checkout = Checkout(standard)
checkout.shipping = lambda weight_kg: 0
```

:::

:::php

Khi strategy chỉ có một method, bạn cũng có thể nhận một `Closure` thay cho interface. Đổi lại, PHP không kiểm tra được tham số và kiểu trả về của closure:

```php
<?php

$standard = fn (int $weightKg): int => 15_000 + 2_000 * $weightKg;
$free = fn (int $weightKg): int => 0;
```

:::

Ở đây hai cách giao có **cách tính khác nhau**, nên tách class là đáng. Nếu mọi cách giao đều là "phí cơ bản + giá mỗi kg" và chỉ khác con số, một object `ShippingRate` chỉ chứa hai con số đó là đủ.

## Khi nào dùng

- Có nhiều cách làm cùng một việc và cần chọn lúc chạy.
- Chuỗi `if/else` hoặc `switch` chọn thuật toán cứ dài ra theo thời gian.
- Muốn test từng thuật toán độc lập.

## Khi nào không nên dùng

- Chỉ có hai nhánh ngắn và gần như không bao giờ thêm. Một câu `if` dễ đọc hơn.
- Các "thuật toán" chỉ khác nhau một con số. Khi đó truyền tham số là đủ.

Strategy không làm việc chọn lựa biến mất. Vẫn phải có một nơi quyết định dùng strategy nào, thường là một bảng tra theo mã hoặc một factory.

## Trong thực tế

:::java

- `java.util.Comparator`: cùng một `list.sort(...)`, truyền comparator khác thì thứ tự khác.
- `java.util.concurrent.RejectedExecutionHandler`: cách `ThreadPoolExecutor` xử lý khi không nhận thêm được việc.
- Spring Security có `PasswordEncoder`, với nhiều cách mã hóa mật khẩu khác nhau.

:::

:::typescript

- `Array.prototype.sort(compareFn)`: cùng một mảng, truyền hàm so sánh khác thì thứ tự khác.
- Passport.js gọi thẳng mỗi cách đăng nhập là một strategy: `LocalStrategy` cho mật khẩu, `JwtStrategy` cho token.

:::

:::python

- `sorted(items, key=...)`: cùng một danh sách, truyền hàm `key` khác thì thứ tự khác.
- Django có `PASSWORD_HASHERS`: danh sách các class mã hóa mật khẩu, đổi thuật toán bằng cấu hình.

:::

:::php

- `usort($items, $compare)`: cùng một mảng, truyền hàm so sánh khác thì thứ tự khác.
- Symfony có `PasswordHasherInterface`, với nhiều cách mã hóa mật khẩu khác nhau.
- Laravel cho chọn thuật toán của `Hash` (bcrypt, argon) bằng cấu hình.

:::

## Bài tập

1. Viết hệ thống giảm giá gồm: giảm theo phần trăm, giảm số tiền cố định, không giảm. Bảo đảm tổng tiền không bao giờ âm.

:::java

2. Dùng `Map<String, ShippingStrategy>` để chọn cách giao theo mã do người dùng nhập. Xử lý trường hợp mã không tồn tại.

:::

:::typescript

2. Dùng `Map<string, ShippingStrategy>` để chọn cách giao theo mã do người dùng nhập. Xử lý trường hợp mã không tồn tại.

:::

:::python

2. Dùng `dict[str, ShippingStrategy]` để chọn cách giao theo mã do người dùng nhập. Xử lý trường hợp mã không tồn tại.

:::

:::php

2. Dùng một mảng `mã => ShippingStrategy` để chọn cách giao theo mã do người dùng nhập. Xử lý trường hợp mã không tồn tại.

:::
