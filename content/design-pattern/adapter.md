---
title: "Adapter"
description: "Chuyển interface của một class có sẵn thành interface mà code của bạn đang cần."
hint: "nối hai interface không khớp"
group: "structural"
order: 6
stage: 1
---

## Vấn đề

Ứng dụng thanh toán qua interface `PaymentGateway`, với số tiền tính bằng đồng và lỗi báo qua exception. Bạn phải tích hợp SDK của đối tác "FastPay" (tên hư cấu). SDK này đặt tên method khác, nhận số tiền dạng chuỗi và báo kết quả bằng mã số. Bạn không sửa được SDK, cũng không muốn chi tiết của nó rải khắp ứng dụng.

## Ý tưởng

Viết một class đứng giữa. Nó implement interface của bạn, bên trong giữ object của đối tác, và phiên dịch cả ba thứ: lời gọi, dữ liệu, lỗi.

## Các vai

- **Target** (interface ứng dụng cần): `PaymentGateway`
- **Adaptee** (class có sẵn, không khớp): `FastPaySdk`
- **Adapter** (phiên dịch): `FastPayAdapter`
- **Client:** `CheckoutService`

## Ví dụ

```java
// AdapterDemo.java
class AdapterDemo {
    public static void main(String[] args) {
        CheckoutService checkout = new CheckoutService(new FastPayAdapter(new FastPaySdk()));
        checkout.checkout("DH01", 150_000);
        checkout.checkout("DH02", 99_000_000);
    }
}

// Interface của ứng dụng
interface PaymentGateway {
    void pay(String orderId, long amountVnd);
}

class PaymentException extends RuntimeException {
    PaymentException(String message) { super(message); }
}

// Giả lập thư viện của đối tác, không được sửa
class FastPaySdk {
    int makeTransaction(String amount, String currency, String reference) {
        System.out.println("FastPay nhận " + amount + " " + currency + " cho " + reference);
        return Long.parseLong(amount) <= 50_000_000 ? 0 : 51;
    }
}

class FastPayAdapter implements PaymentGateway {
    private final FastPaySdk sdk;

    FastPayAdapter(FastPaySdk sdk) { this.sdk = sdk; }

    public void pay(String orderId, long amountVnd) {
        int code = sdk.makeTransaction(String.valueOf(amountVnd), "VND", orderId);
        if (code != 0) {
            throw new PaymentException("FastPay từ chối, mã " + code);
        }
    }
}

class CheckoutService {
    private final PaymentGateway gateway;

    CheckoutService(PaymentGateway gateway) { this.gateway = gateway; }

    void checkout(String orderId, long amount) {
        try {
            gateway.pay(orderId, amount);
            System.out.println(orderId + ": thành công");
        } catch (PaymentException e) {
            System.out.println(orderId + ": thất bại (" + e.getMessage() + ")");
        }
    }
}
```

```text
FastPay nhận 150000 VND cho DH01
DH01: thành công
FastPay nhận 99000000 VND cho DH02
DH02: thất bại (FastPay từ chối, mã 51)
```

```typescript
// adapter-demo.ts

// Interface của ứng dụng
interface PaymentGateway {
  pay(orderId: string, amountVnd: number): void;
}

class PaymentError extends Error {}

// Giả lập thư viện của đối tác, không được sửa
class FastPaySdk {
  makeTransaction(amount: string, currency: string, reference: string): number {
    console.log(`FastPay nhận ${amount} ${currency} cho ${reference}`);
    return Number(amount) <= 50_000_000 ? 0 : 51;
  }
}

class FastPayAdapter implements PaymentGateway {
  readonly #sdk: FastPaySdk;

  constructor(sdk: FastPaySdk) {
    this.#sdk = sdk;
  }

  pay(orderId: string, amountVnd: number): void {
    const code = this.#sdk.makeTransaction(String(amountVnd), 'VND', orderId);
    if (code !== 0) {
      throw new PaymentError(`FastPay từ chối, mã ${code}`);
    }
  }
}

class CheckoutService {
  readonly #gateway: PaymentGateway;

  constructor(gateway: PaymentGateway) {
    this.#gateway = gateway;
  }

  checkout(orderId: string, amount: number): void {
    try {
      this.#gateway.pay(orderId, amount);
      console.log(`${orderId}: thành công`);
    } catch (error) {
      if (!(error instanceof PaymentError)) throw error;
      console.log(`${orderId}: thất bại (${error.message})`);
    }
  }
}

const checkout = new CheckoutService(new FastPayAdapter(new FastPaySdk()));
checkout.checkout('DH01', 150_000);
checkout.checkout('DH02', 99_000_000);
```

```text
FastPay nhận 150000 VND cho DH01
DH01: thành công
FastPay nhận 99000000 VND cho DH02
DH02: thất bại (FastPay từ chối, mã 51)
```

```python
# adapter_demo.py
from typing import Protocol


# Interface của ứng dụng
class PaymentGateway(Protocol):
    def pay(self, order_id: str, amount_vnd: int) -> None: ...


class PaymentError(Exception):
    pass


# Giả lập thư viện của đối tác, không được sửa
class FastPaySdk:
    def make_transaction(self, amount: str, currency: str, reference: str) -> int:
        print(f"FastPay nhận {amount} {currency} cho {reference}")
        return 0 if int(amount) <= 50_000_000 else 51


class FastPayAdapter(PaymentGateway):
    def __init__(self, sdk: FastPaySdk) -> None:
        self._sdk = sdk

    def pay(self, order_id: str, amount_vnd: int) -> None:
        code = self._sdk.make_transaction(str(amount_vnd), "VND", order_id)
        if code != 0:
            raise PaymentError(f"FastPay từ chối, mã {code}")


class CheckoutService:
    def __init__(self, gateway: PaymentGateway) -> None:
        self._gateway = gateway

    def checkout(self, order_id: str, amount: int) -> None:
        try:
            self._gateway.pay(order_id, amount)
            print(f"{order_id}: thành công")
        except PaymentError as error:
            print(f"{order_id}: thất bại ({error})")


if __name__ == "__main__":
    checkout = CheckoutService(FastPayAdapter(FastPaySdk()))
    checkout.checkout("DH01", 150_000)
    checkout.checkout("DH02", 99_000_000)
```

```text
FastPay nhận 150000 VND cho DH01
DH01: thành công
FastPay nhận 99000000 VND cho DH02
DH02: thất bại (FastPay từ chối, mã 51)
```

```php
<?php
// adapter-demo.php
declare(strict_types=1);

// Interface của ứng dụng
interface PaymentGateway
{
    public function pay(string $orderId, int $amountVnd): void;
}

final class PaymentException extends RuntimeException
{
}

// Giả lập thư viện của đối tác, không được sửa
class FastPaySdk
{
    public function makeTransaction(string $amount, string $currency, string $reference): int
    {
        echo "FastPay nhận {$amount} {$currency} cho {$reference}\n";
        return (int) $amount <= 50_000_000 ? 0 : 51;
    }
}

final class FastPayAdapter implements PaymentGateway
{
    public function __construct(private readonly FastPaySdk $sdk)
    {
    }

    public function pay(string $orderId, int $amountVnd): void
    {
        $code = $this->sdk->makeTransaction((string) $amountVnd, 'VND', $orderId);
        if ($code !== 0) {
            throw new PaymentException("FastPay từ chối, mã {$code}");
        }
    }
}

final class CheckoutService
{
    public function __construct(private readonly PaymentGateway $gateway)
    {
    }

    public function checkout(string $orderId, int $amount): void
    {
        try {
            $this->gateway->pay($orderId, $amount);
            echo "{$orderId}: thành công\n";
        } catch (PaymentException $e) {
            echo "{$orderId}: thất bại ({$e->getMessage()})\n";
        }
    }
}

$checkout = new CheckoutService(new FastPayAdapter(new FastPaySdk()));
$checkout->checkout('DH01', 150_000);
$checkout->checkout('DH02', 99_000_000);
```

```text
FastPay nhận 150000 VND cho DH01
DH01: thành công
FastPay nhận 99000000 VND cho DH02
DH02: thất bại (FastPay từ chối, mã 51)
```

Đổi sang đối tác khác chỉ cần viết adapter mới. `CheckoutService` giữ nguyên, và khi test bạn có thể truyền một `PaymentGateway` giả.

Ví dụ trên là **object adapter**, dùng composition. Còn có **class adapter**, tức là kế thừa luôn class của đối tác. Cách này ít dùng hơn.

:::java typescript php

Nó chiếm mất suất kế thừa duy nhất của class và làm lộ các method của class cha.

:::

:::python

Python cho kế thừa nhiều class nên viết được, nhưng adapter sẽ lộ cả các method của SDK, và tên method hai bên có thể đè lên nhau.

:::

## Khi nào dùng

- Tích hợp thư viện ngoài hoặc code cũ có interface không khớp.
- Muốn cô lập phụ thuộc bên ngoài vào một chỗ để dễ thay và dễ test.

## Khi nào không nên dùng

- Bạn sở hữu cả hai phía và sửa được. Sửa cho khớp thường gọn hơn là thêm một lớp phiên dịch.
- Adapter bắt đầu chứa logic nghiệp vụ như tính giảm giá. Hãy đưa phần đó ra ngoài, adapter chỉ nên phiên dịch.

## Trong thực tế

:::java

- `InputStreamReader`: biến `InputStream` (byte) thành `Reader` (ký tự).
- `Arrays.asList(array)`: cho phép dùng mảng qua interface `List`. Kích thước cố định, và `set` sẽ sửa luôn mảng gốc.
- Spring MVC: `HandlerAdapter` giúp `DispatcherServlet` gọi nhiều kiểu handler khác nhau theo một cách chung.

:::

:::typescript

- `util.promisify` của Node: biến một hàm kiểu callback thành hàm trả về `Promise`.
- `Readable.from(iterable)` của Node: cho phép dùng một iterable như một stream.
- NestJS có `ExpressAdapter` và `FastifyAdapter`, nhờ đó cùng một ứng dụng chạy được trên hai thư viện HTTP khác nhau.

:::

:::python

- `io.TextIOWrapper`: biến một luồng byte thành luồng chữ.
- `functools.cmp_to_key`: biến hàm so sánh hai phần tử thành hàm `key` mà `sorted()` cần.
- `WsgiToAsgi` trong thư viện `asgiref`: cho một ứng dụng WSGI chạy trên máy chủ ASGI.

:::

:::php

- `ArrayIterator`: cho phép dùng một mảng qua interface `Iterator`.
- Flysystem: mỗi nơi lưu trữ (ổ đĩa, Amazon S3, SFTP) có một class implement `FilesystemAdapter`. Laravel dùng thư viện này cho `Storage`.
- `PsrHttpFactory` của Symfony: chuyển `Request` của Symfony sang request theo chuẩn PSR-7.

:::

## Bài tập

1. Có class cũ `FahrenheitSensor` với method `readF()` trả về độ F. Viết adapter để dùng nó qua interface `TemperatureSensor` với method `celsius()`.
2. Viết thêm một SDK thanh toán hư cấu báo lỗi bằng cách trả về giá trị rỗng, không ném exception. Viết adapter cho nó và chạy với cùng `CheckoutService`.
