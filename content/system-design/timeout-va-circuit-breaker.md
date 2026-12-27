---
title: "Timeout và circuit breaker"
seoTitle: "Circuit breaker là gì? Timeout, bulkhead và fallback"
description: "Một dịch vụ chậm có thể kéo sập cả hệ thống gọi nó. Giới hạn thời gian chờ và ngừng gọi khi nó đang hỏng."
hint: "không để lỗi lan rộng"
group: "reliability"
order: 20
stage: 3
---

## Vấn đề

API đặt vé có 200 thread và nhận 100 request mỗi giây. Mỗi request gọi cổng thanh toán, bình thường mất 50 ms. Số thread bận trung bình là 100 × 0,05 = 5. Còn rất dư.

Rồi cổng thanh toán bị treo, mỗi lời gọi mất 30 giây mới báo lỗi. Muốn phục vụ hết phải có 100 × 30 = 3.000 thread. Với 200 thread, chỉ **2 giây** là cạn. Từ đó, cả trang xem sự kiện cũng không trả lời được, dù nó chẳng liên quan gì tới thanh toán.

```flow
client: Trình duyệt (client) @ 0,0.5
app*: Ứng dụng (service) @ 1,0.5 | cạn 200 thread
pay: Cổng thanh toán (external) @ 2,0 | đang treo
db: Database (database) @ 2,1 | vẫn khỏe
client -> app: mọi request
app -> pay: chờ 30 giây
app -> db: hết lượt
caption: Thứ hỏng là cổng thanh toán, nhưng thứ sập là ứng dụng, vì mọi thread đều đứng chờ.
```

Chậm nguy hiểm hơn chết hẳn. Dịch vụ chết thì từ chối kết nối ngay, dịch vụ chậm thì giữ chân bạn.

## Ý tưởng

Coi mọi lời gọi qua mạng là có thể hỏng, và quyết định trước ba điều:

1. Chờ tối đa bao lâu: **timeout**.
2. Khi nào thì thôi không gọi nữa: **circuit breaker**.
3. Không gọi được thì trả lời người dùng thế nào: **fallback**.

Bấm từng bước để xem một dịch vụ chậm kéo sập ứng dụng ra sao, rồi từng lớp bảo vệ giải quyết phần nào:

```simulation
timeout-va-circuit-breaker
```

## Timeout

Với timeout 1 giây, trường hợp trên cần tối đa 100 × 1 = 100 thread. Ứng dụng vẫn còn một nửa số thread cho việc khác.

Chọn con số nào? Nhìn vào số đo, đừng đoán. Nếu p99 của cổng thanh toán là 400 ms, timeout 1 giây sẽ không cắt nhầm lời gọi bình thường. Đặt sát p50 thì một nửa số lời gọi khỏe mạnh cũng bị cắt.

Vài điểm cần nhớ:

- **Có hai loại timeout.** Thời gian mở kết nối nên ngắn, vì kết nối trong cùng trung tâm dữ liệu thường chỉ mất vài mili giây. Thời gian chờ trả lời thì theo số đo.
- **Kiểm tra giá trị mặc định.** Nhiều thư viện HTTP mặc định chờ rất lâu hoặc chờ mãi.
- **Timeout phía trong phải ngắn hơn phía ngoài.** Trình duyệt chờ 5 giây mà API chờ database 30 giây thì 25 giây sau là làm việc cho một người đã bỏ đi.
- **Hết giờ không có nghĩa là thất bại.** Cổng thanh toán có thể đã trừ tiền. Muốn gọi lại phải có [idempotency key](/system-design/idempotency-va-retry).

Database cũng cần giới hạn. Trong PostgreSQL:

```sql
SET statement_timeout = '2s';  -- hủy câu lệnh chạy quá lâu
SET lock_timeout = '500ms';    -- không chờ khóa quá lâu
```

Cả hai mặc định là 0, nghĩa là không giới hạn.

## Circuit breaker

Có timeout rồi, mỗi request vẫn phải chờ đủ 1 giây để biết điều mà 100 request trước đã biết: cổng thanh toán đang hỏng.

Circuit breaker hoạt động như cầu dao điện. Lỗi liên tiếp nhiều quá thì **ngắt**: những lời gọi sau bị từ chối ngay, không ra mạng. Một lúc sau cho một lời gọi đi thử, thành công thì **đóng** lại.

```flow
closed: Đóng (service) @ 0,0 | gọi bình thường
open*: Ngắt (service) @ 2,1 | từ chối ngay
half: Thử lại (service) @ 1,2 | cho một lời gọi
closed.right -> open.top: lỗi quá ngưỡng
open.bottom -> half.right: hết thời gian chờ
half.left -> closed.bottom: thành công
half.top -> open.left: vẫn lỗi
caption: Ba trạng thái của circuit breaker. Dịch vụ phía sau có thời gian nghỉ để hồi phục.
```

Ví dụ dưới ngắt sau 3 lỗi liên tiếp và thử lại sau 10 giây. Đồng hồ được truyền vào nên không phải chờ thật.

```java
// CircuitBreakerDemo.java
import java.util.function.LongSupplier;
import java.util.function.Supplier;

class CircuitBreakerDemo {
    static long now = 0;
    static boolean healthy = false;
    static int realCalls = 0;

    public static void main(String[] args) {
        CircuitBreaker breaker = new CircuitBreaker(3, 10_000, () -> now);

        for (int i = 0; i < 5; i++) pay(breaker);
        now = 10_000;
        healthy = true;
        pay(breaker);
        pay(breaker);
        System.out.println("Số lần gọi thật: " + realCalls);
    }

    static void pay(CircuitBreaker breaker) {
        String result;
        try {
            result = breaker.call(() -> {
                realCalls++;
                if (!healthy) throw new RuntimeException("cổng thanh toán lỗi");
                return "đã thanh toán";
            });
        } catch (CircuitOpenException e) {
            result = "từ chối ngay, không gọi";
        } catch (RuntimeException e) {
            result = e.getMessage();
        }
        System.out.println(now / 1000 + "s: " + result);
    }
}

class CircuitOpenException extends RuntimeException {}

class CircuitBreaker {
    private final int threshold;
    private final long openMs;
    private final LongSupplier clock;
    private int failures = 0;
    private Long openedAt = null; // null nghĩa là đang đóng

    CircuitBreaker(int threshold, long openMs, LongSupplier clock) {
        this.threshold = threshold;
        this.openMs = openMs;
        this.clock = clock;
    }

    <T> T call(Supplier<T> operation) {
        if (openedAt != null && clock.getAsLong() - openedAt < openMs) throw new CircuitOpenException();
        try {
            T result = operation.get();
            failures = 0;
            openedAt = null;
            return result;
        } catch (RuntimeException e) {
            failures++;
            if (failures >= threshold) openedAt = clock.getAsLong();
            throw e;
        }
    }
}
```

```text
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: từ chối ngay, không gọi
0s: từ chối ngay, không gọi
10s: đã thanh toán
10s: đã thanh toán
Số lần gọi thật: 5
```

```typescript
// circuit-breaker-demo.ts
class CircuitOpenError extends Error {}

class CircuitBreaker {
  readonly #threshold: number;
  readonly #openMs: number;
  readonly #clock: () => number;
  #failures = 0;
  #openedAt: number | undefined; // undefined nghĩa là đang đóng

  constructor(threshold: number, openMs: number, clock: () => number) {
    this.#threshold = threshold;
    this.#openMs = openMs;
    this.#clock = clock;
  }

  async call<T>(operation: () => Promise<T>): Promise<T> {
    if (this.#openedAt !== undefined && this.#clock() - this.#openedAt < this.#openMs) throw new CircuitOpenError();
    try {
      const result = await operation();
      this.#failures = 0;
      this.#openedAt = undefined;
      return result;
    } catch (error) {
      this.#failures++;
      if (this.#failures >= this.#threshold) this.#openedAt = this.#clock();
      throw error;
    }
  }
}

let now = 0;
let healthy = false;
let realCalls = 0;
const breaker = new CircuitBreaker(3, 10_000, () => now);

async function pay(): Promise<void> {
  let result: string;
  try {
    result = await breaker.call(async () => {
      realCalls++;
      if (!healthy) throw new Error('cổng thanh toán lỗi');
      return 'đã thanh toán';
    });
  } catch (error) {
    result = error instanceof CircuitOpenError ? 'từ chối ngay, không gọi' : (error as Error).message;
  }
  console.log(`${now / 1000}s: ${result}`);
}

async function main(): Promise<void> {
  for (let i = 0; i < 5; i++) await pay();
  now = 10_000;
  healthy = true;
  await pay();
  await pay();
  console.log(`Số lần gọi thật: ${realCalls}`);
}

main();
```

```text
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: từ chối ngay, không gọi
0s: từ chối ngay, không gọi
10s: đã thanh toán
10s: đã thanh toán
Số lần gọi thật: 5
```

```python
# circuit_breaker_demo.py
from typing import Callable, Optional, TypeVar

T = TypeVar("T")


class CircuitOpenError(Exception):
    pass


class PaymentError(Exception):
    pass


class CircuitBreaker:
    def __init__(self, threshold: int, open_seconds: float, clock: Callable[[], float]) -> None:
        self._threshold = threshold
        self._open_seconds = open_seconds
        self._clock = clock
        self._failures = 0
        self._opened_at: Optional[float] = None  # None nghĩa là đang đóng

    def call(self, operation: Callable[[], T]) -> T:
        if self._opened_at is not None and self._clock() - self._opened_at < self._open_seconds:
            raise CircuitOpenError
        try:
            result = operation()
        except Exception:
            self._failures += 1
            if self._failures >= self._threshold:
                self._opened_at = self._clock()
            raise
        self._failures = 0
        self._opened_at = None
        return result


class FakeGateway:
    def __init__(self) -> None:
        self.healthy = False
        self.calls = 0

    def pay(self) -> str:
        self.calls += 1
        if not self.healthy:
            raise PaymentError("cổng thanh toán lỗi")
        return "đã thanh toán"


if __name__ == "__main__":
    now = 0
    gateway = FakeGateway()
    breaker = CircuitBreaker(threshold=3, open_seconds=10, clock=lambda: now)

    def pay() -> None:
        try:
            result = breaker.call(gateway.pay)
        except CircuitOpenError:
            result = "từ chối ngay, không gọi"
        except PaymentError as error:
            result = str(error)
        print(f"{now}s: {result}")

    for _ in range(5):
        pay()
    now = 10
    gateway.healthy = True
    pay()
    pay()
    print(f"Số lần gọi thật: {gateway.calls}")
```

```text
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: từ chối ngay, không gọi
0s: từ chối ngay, không gọi
10s: đã thanh toán
10s: đã thanh toán
Số lần gọi thật: 5
```

```php
<?php
// circuit-breaker-demo.php
declare(strict_types=1);

final class CircuitOpenException extends RuntimeException
{
}

final class PaymentException extends RuntimeException
{
}

final class CircuitBreaker
{
    private int $failures = 0;
    private ?int $openedAt = null; // null nghĩa là đang đóng

    public function __construct(
        private readonly int $threshold,
        private readonly int $openSeconds,
        private readonly Closure $clock,
    ) {
    }

    public function call(callable $operation): mixed
    {
        if ($this->openedAt !== null && ($this->clock)() - $this->openedAt < $this->openSeconds) {
            throw new CircuitOpenException();
        }
        try {
            $result = $operation();
        } catch (Throwable $e) {
            $this->failures++;
            if ($this->failures >= $this->threshold) {
                $this->openedAt = ($this->clock)();
            }
            throw $e;
        }
        $this->failures = 0;
        $this->openedAt = null;

        return $result;
    }
}

$now = 0;
$healthy = false;
$realCalls = 0;
$breaker = new CircuitBreaker(3, 10, function () use (&$now): int {
    return $now;
});

$pay = function () use (&$now, &$healthy, &$realCalls, $breaker): void {
    try {
        $result = $breaker->call(function () use (&$healthy, &$realCalls): string {
            $realCalls++;

            return $healthy ? 'đã thanh toán' : throw new PaymentException('cổng thanh toán lỗi');
        });
    } catch (CircuitOpenException) {
        $result = 'từ chối ngay, không gọi';
    } catch (PaymentException $e) {
        $result = $e->getMessage();
    }
    echo "{$now}s: {$result}\n";
};

for ($i = 0; $i < 5; $i++) {
    $pay();
}
$now = 10;
$healthy = true;
$pay();
$pay();
echo "Số lần gọi thật: {$realCalls}\n";
```

```text
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: cổng thanh toán lỗi
0s: từ chối ngay, không gọi
0s: từ chối ngay, không gọi
10s: đã thanh toán
10s: đã thanh toán
Số lần gọi thật: 5
```

Bản này để hiểu ý tưởng. Khi nhiều request chạy cùng lúc, nó còn thiếu khóa, và lúc thử lại phải bảo đảm chỉ một lời gọi được đi. Thư viện thật cũng thường ngắt theo **tỉ lệ lỗi** trong một khoảng thời gian, không theo số lỗi liên tiếp. Cách tổ chức ba trạng thái thành class là một ví dụ quen thuộc của [State](/design-pattern/state).

Một lưu ý khi đếm lỗi: chỉ tính lỗi cho thấy dịch vụ đang hỏng, như hết giờ hoặc 5xx. "Thẻ không đủ tiền" là câu trả lời đúng, đếm nó vào thì cầu dao ngắt oan.

## Chia khoang và từ chối sớm

- **Bulkhead** (chia khoang): dành riêng tối đa 40 trong 200 thread cho lời gọi thanh toán. Thanh toán treo thì mất nhiều nhất 40 thread, trang xem sự kiện vẫn chạy.
- **Load shedding** (từ chối bớt): khi đã quá tải, trả 503 ngay cho phần vượt quá sức thay vì nhận hết rồi để tất cả cùng hết giờ.
- **Backpressure:** hàng đợi nội bộ phải có giới hạn. Đầy thì báo cho bên gửi chậm lại, đừng để nó dài mãi tới khi hết bộ nhớ.

## Fallback

Ngắt rồi thì trả lời gì? Tùy vào việc đó quan trọng tới đâu:

| Phần bị hỏng | Trả lời |
|---|---|
| Gợi ý sự kiện liên quan | Bỏ phần đó, trang vẫn hiện |
| Thông tin sự kiện | Dùng bản cũ trong [cache](/system-design/cache) |
| Thanh toán | Giữ ghế thêm vài phút, báo khách thử lại |

Với tiền bạc, báo lỗi rõ ràng luôn tốt hơn đoán.

## Đánh đổi

| Được | Mất |
|---|---|
| Lỗi ở một nơi không lan ra cả hệ thống | Có lúc từ chối cả những lời gọi đáng ra thành công |
| Dịch vụ hỏng có thời gian hồi phục | Thêm ngưỡng phải chỉnh và theo dõi |
| Người dùng biết kết quả sớm | Phải nghĩ trước cách trả lời khi thiếu dữ liệu |

## Khi nào dùng

- **Timeout:** mọi lời gọi qua mạng, không có ngoại lệ.
- **Circuit breaker:** gọi dịch vụ ngoài tầm kiểm soát, gọi nhiều, và có cách trả lời khác khi nó hỏng.
- **Bulkhead:** một ứng dụng gọi nhiều dịch vụ, trong đó có cái hay chậm.

## Khi nào chưa cần

- Gọi hàm trong cùng một chương trình.
- Database chính của ứng dụng: nó hỏng thì gần như không còn gì để trả lời. Timeout và giới hạn kết nối quan trọng hơn cầu dao.
- Việc chạy nền có thể thử lại sau. [Message queue](/system-design/message-queue) hợp hơn.

## Trong thực tế

- **Resilience4j** (Java), **Polly** (.NET) và **opossum** (Node.js) có sẵn circuit breaker.
- **Nginx** mặc định chờ máy phía sau 60 giây qua `proxy_read_timeout`, thường quá dài cho một API.
- **Service mesh** như Istio đặt timeout và ngắt máy lỗi ở tầng mạng, ứng dụng không phải sửa code.

## Tự kiểm tra

<details>
<summary>1. Ứng dụng nhận 50 request mỗi giây, mỗi request gọi một dịch vụ với timeout 2 giây. Dịch vụ treo thì tối đa bao nhiêu thread bị giữ?</summary>

50 × 2 = 100 thread. Nếu ứng dụng có ít hơn 100 thread thì vẫn bị cạn, phải giảm timeout hoặc giới hạn riêng số thread cho lời gọi này.
</details>

<details>
<summary>2. Đã có timeout, circuit breaker thêm được gì?</summary>

Timeout giới hạn thời gian phí cho mỗi request. Circuit breaker bỏ luôn thời gian đó khi đã biết dịch vụ hỏng, và ngừng dội thêm tải vào nơi đang yếu.
</details>

<details>
<summary>3. Lời gọi thanh toán hết giờ. Có nên báo khách là thanh toán thất bại không?</summary>

Không. Tiền có thể đã bị trừ. Hãy báo "đang xác nhận", rồi hỏi lại cổng thanh toán bằng mã giao dịch.
</details>
