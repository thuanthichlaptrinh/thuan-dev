---
title: "Idempotency và retry"
seoTitle: "Idempotency key là gì? Retry không bị trừ tiền hai lần"
description: "Mạng lỗi thì phải gửi lại, nhưng gửi lại không được tạo thêm đơn hay trừ tiền lần nữa. Hai việc này luôn đi cùng nhau."
hint: "gửi lại mà không làm trùng"
group: "reliability"
order: 19
stage: 3
---

## Vấn đề

Khách bấm đặt vé rồi mất mạng trước khi thấy kết quả. Có hai khả năng: request chưa tới máy chủ, hoặc đơn đã tạo xong nhưng câu trả lời bị rơi. Nhìn từ phía khách, hai trường hợp này **giống hệt nhau**.

```sequence
client: Ứng dụng khách
api: API đặt vé
db: Database
client -> api: POST /api/bookings
api -> db: tạo đơn 55
db --> api: xong
warn client,api: Mất mạng, câu trả lời không về tới nơi
client -> api: POST /api/bookings (gửi lại)
api -> db: tạo đơn 56
caption: Khách chỉ muốn đặt một lần, nhưng gửi lại khiến hệ thống tạo hai đơn.
```

Không gửi lại thì khách mất vé. Gửi lại thì có thể trả tiền hai lần.

## Ý tưởng

Cho phép gửi lại bao nhiêu lần cũng được, miễn là kết quả giống như gửi một lần. Tính chất đó gọi là **idempotent**.

Một số thao tác vốn đã như vậy: "đặt trạng thái đơn 55 thành đã hủy" chạy hai lần vẫn là đã hủy. "Tạo một đơn mới" hay "trừ 500.000 đồng" thì không. Với những thao tác này, ta gắn cho mỗi **ý định** của người dùng một mã riêng để nhận ra lần gửi lại.

Bấm từng bước để theo một đơn đặt vé bị gửi lại, từ lúc tạo ra hai đơn tới lúc gửi bao nhiêu lần cũng chỉ có một:

```simulation
idempotency-va-retry
```

## Idempotency key

Client tự sinh một mã ngẫu nhiên khi người dùng bấm nút, và dùng lại đúng mã đó cho mọi lần gửi lại:

```http
POST /api/bookings HTTP/1.1
Idempotency-Key: 5f0c1c1e-7a54-4f0e-9f43-2d1b8f0a6c11
Content-Type: application/json

{ "eventId": 42, "seatIds": [10, 11] }
```

Máy chủ gặp mã mới thì xử lý và lưu lại câu trả lời. Gặp mã cũ thì trả lại đúng câu trả lời đã lưu, không làm gì thêm.

### Hai lần gửi tới cùng lúc

Cách viết đầu tiên thường là: tìm mã, không thấy thì xử lý, xong thì lưu. Hai request cùng mã tới sát nhau sẽ cùng không thấy, và cùng xử lý. Lỗi này giống hệt lỗi bán trùng ghế, chỉ khác là nằm ngay trong cơ chế chống trùng.

Vì vậy phải **ghi mã trước**, và để ràng buộc duy nhất của database quyết định ai được làm:

```sql
CREATE TABLE idempotency_keys (
    user_id       BIGINT      NOT NULL,
    key           TEXT        NOT NULL,
    request_hash  TEXT        NOT NULL,
    response_code INT,
    response_body JSONB,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, key)
);
```

```sql
BEGIN;
INSERT INTO idempotency_keys (user_id, key, request_hash)
VALUES (7, '5f0c1c1e-...', 'a91f...')
ON CONFLICT DO NOTHING;
-- 1 dòng: mã mới, xử lý tiếp
-- 0 dòng: đã có người làm, đọc câu trả lời đã lưu rồi trả về

-- tạo đơn, đổi trạng thái ghế

UPDATE idempotency_keys SET response_code = 201, response_body = '{"id":55}'
WHERE user_id = 7 AND key = '5f0c1c1e-...';
COMMIT;
```

Với PostgreSQL, request thứ hai sẽ **chờ** ở câu `INSERT` tới khi request thứ nhất xong. Request thứ nhất commit thì request thứ hai thấy 0 dòng và đọc được kết quả. Request thứ nhất rollback thì mã cũng biến mất, và request thứ hai xử lý như mới.

Ba chi tiết dễ bỏ sót:

- Khóa chính có `user_id`, để người này không đọc được câu trả lời của người khác khi trùng mã.
- `request_hash` là bản băm của nội dung. Cùng mã mà khác nội dung là lỗi của client, hãy trả 422.
- Mã chỉ cần giữ trong thời gian client còn có thể gửi lại, ví dụ 24 giờ, rồi dọn đi.

### Khi có gọi ra ngoài

Trừ tiền qua cổng thanh toán không nằm trong transaction của bạn. Lúc này lưu mã với trạng thái "đang xử lý" và commit trước, rồi mới gọi cổng thanh toán, **kèm một mã cố định của chính đơn đó**. Request trùng tới giữa chừng nhận 409. Nếu máy chủ chết giữa chừng, tiến trình dọn dẹp gọi lại với đúng mã cũ, và cổng thanh toán nhận ra đó là lần gửi lại. Chi tiết ở bài [Thanh toán](/system-design/thanh-toan).

## Retry thế nào cho đúng

### Chỉ thử lại lỗi tạm thời

| Gặp | Thử lại? |
|---|---|
| Không kết nối được, hết thời gian chờ | Có, nếu thao tác idempotent |
| 429, 503 | Có, theo `Retry-After` nếu máy chủ gửi kèm |
| 500, 502, 504 | Có, nếu thao tác idempotent, vì có thể việc đã làm xong |
| 400, 401, 403, 404, 422 | Không, gửi lại vẫn sai như cũ |
| 409 ghế đã bán | Không, đây là câu trả lời, không phải sự cố |

### Chờ lâu dần, và chờ ngẫu nhiên

Máy chủ đang quá tải mà mọi client gửi lại ngay thì nó không bao giờ hồi phục. **Exponential backoff** tăng gấp đôi khoảng chờ sau mỗi lần: 200, 400, 800, 1.600 ms, tới một mức trần.

Như vậy vẫn chưa đủ. Nghìn client cùng lỗi một lúc thì sẽ cùng thử lại một lúc, rồi lại cùng lỗi. **Jitter** thêm yếu tố ngẫu nhiên để dàn chúng ra: chờ một khoảng ngẫu nhiên từ 0 tới mức backoff của lần đó.

Trong ví dụ dưới, hàm chờ và hàm ngẫu nhiên được truyền từ ngoài vào. Nhờ vậy test chạy tức thì và kết quả luôn giống nhau.

```java
// RetryDemo.java
import java.util.function.DoubleSupplier;
import java.util.function.LongConsumer;
import java.util.function.Supplier;

class RetryDemo {
    static int calls = 0;

    public static void main(String[] args) {
        // Thật ra dùng Thread.sleep và Math::random
        Retry retry = new Retry(4, 200, 5_000, ms -> System.out.println("  chờ " + ms + " ms"), () -> 0.5);

        System.out.println(retry.run(() -> {
            calls++;
            if (calls < 3) throw new TransientException("503 lần " + calls);
            return "Đã đặt vé sau " + calls + " lần gọi";
        }));

        try {
            retry.run(() -> { throw new IllegalStateException("409 ghế đã bán"); });
        } catch (IllegalStateException e) {
            System.out.println("Không thử lại: " + e.getMessage());
        }
    }
}

class TransientException extends RuntimeException {
    TransientException(String message) { super(message); }
}

record Retry(int maxAttempts, long baseMs, long capMs, LongConsumer sleep, DoubleSupplier random) {
    <T> T run(Supplier<T> operation) {
        for (int attempt = 1; ; attempt++) {
            try {
                return operation.get();
            } catch (TransientException e) {
                if (attempt == maxAttempts) throw e;
                System.out.println("Lỗi tạm thời: " + e.getMessage());
                long limit = Math.min(capMs, baseMs << (attempt - 1));
                sleep.accept(Math.round(random.getAsDouble() * limit));
            }
        }
    }
}
```

```text
Lỗi tạm thời: 503 lần 1
  chờ 100 ms
Lỗi tạm thời: 503 lần 2
  chờ 200 ms
Đã đặt vé sau 3 lần gọi
Không thử lại: 409 ghế đã bán
```

```typescript
// retry-demo.ts
class TransientError extends Error {}

interface RetryOptions {
  maxAttempts: number;
  baseMs: number;
  capMs: number;
  sleep: (ms: number) => Promise<void>;
  random: () => number;
}

async function retry<T>(operation: () => Promise<T>, options: RetryOptions): Promise<T> {
  const { maxAttempts, baseMs, capMs, sleep, random } = options;
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!(error instanceof TransientError) || attempt === maxAttempts) throw error;
      console.log(`Lỗi tạm thời: ${error.message}`);
      const limit = Math.min(capMs, baseMs * 2 ** (attempt - 1));
      await sleep(Math.round(random() * limit));
    }
  }
}

const options: RetryOptions = {
  maxAttempts: 4,
  baseMs: 200,
  capMs: 5_000,
  // Thật ra dùng setTimeout và Math.random
  sleep: async (ms) => console.log(`  chờ ${ms} ms`),
  random: () => 0.5,
};

async function main(): Promise<void> {
  let calls = 0;
  const result = await retry(async () => {
    calls++;
    if (calls < 3) throw new TransientError(`503 lần ${calls}`);
    return `Đã đặt vé sau ${calls} lần gọi`;
  }, options);
  console.log(result);

  try {
    await retry(async () => {
      throw new Error('409 ghế đã bán');
    }, options);
  } catch (error) {
    console.log(`Không thử lại: ${(error as Error).message}`);
  }
}

main();
```

```text
Lỗi tạm thời: 503 lần 1
  chờ 100 ms
Lỗi tạm thời: 503 lần 2
  chờ 200 ms
Đã đặt vé sau 3 lần gọi
Không thử lại: 409 ghế đã bán
```

```python
# retry_demo.py
from typing import Callable, TypeVar

T = TypeVar("T")


class TransientError(Exception):
    pass


def retry(
    operation: Callable[[], T],
    *,
    sleep: Callable[[float], None],
    rand: Callable[[], float],
    max_attempts: int = 4,
    base_ms: int = 200,
    cap_ms: int = 5_000,
) -> T:
    attempt = 1
    while True:
        try:
            return operation()
        except TransientError as error:
            if attempt == max_attempts:
                raise
            print(f"Lỗi tạm thời: {error}")
            limit = min(cap_ms, base_ms * 2 ** (attempt - 1))
            sleep(rand() * limit)
            attempt += 1


if __name__ == "__main__":
    calls = 0

    def book() -> str:
        global calls
        calls += 1
        if calls < 3:
            raise TransientError(f"503 lần {calls}")
        return f"Đã đặt vé sau {calls} lần gọi"

    def sold_out() -> str:
        raise ValueError("409 ghế đã bán")

    # Thật ra dùng time.sleep (tính bằng giây) và random.random
    fake = {"sleep": lambda ms: print(f"  chờ {ms:.0f} ms"), "rand": lambda: 0.5}

    print(retry(book, **fake))
    try:
        retry(sold_out, **fake)
    except ValueError as error:
        print(f"Không thử lại: {error}")
```

```text
Lỗi tạm thời: 503 lần 1
  chờ 100 ms
Lỗi tạm thời: 503 lần 2
  chờ 200 ms
Đã đặt vé sau 3 lần gọi
Không thử lại: 409 ghế đã bán
```

```php
<?php
// retry-demo.php
declare(strict_types=1);

final class TransientException extends RuntimeException
{
}

final readonly class Retry
{
    public function __construct(
        private Closure $sleep,
        private Closure $random,
        private int $maxAttempts = 4,
        private int $baseMs = 200,
        private int $capMs = 5_000,
    ) {
    }

    public function run(callable $operation): mixed
    {
        for ($attempt = 1; ; $attempt++) {
            try {
                return $operation();
            } catch (TransientException $e) {
                if ($attempt === $this->maxAttempts) {
                    throw $e;
                }
                echo "Lỗi tạm thời: {$e->getMessage()}\n";
                $limit = min($this->capMs, $this->baseMs * 2 ** ($attempt - 1));
                ($this->sleep)((int) round(($this->random)() * $limit));
            }
        }
    }
}

// Thật ra dùng usleep (tính bằng micro giây) và một số ngẫu nhiên từ 0 đến 1
$retry = new Retry(
    sleep: function (int $ms): void {
        echo "  chờ {$ms} ms\n";
    },
    random: fn (): float => 0.5,
);

$calls = 0;
echo $retry->run(function () use (&$calls): string {
    $calls++;
    if ($calls < 3) {
        throw new TransientException("503 lần {$calls}");
    }

    return "Đã đặt vé sau {$calls} lần gọi";
}), "\n";

try {
    $retry->run(fn () => throw new DomainException('409 ghế đã bán'));
} catch (DomainException $e) {
    echo "Không thử lại: {$e->getMessage()}\n";
}
```

```text
Lỗi tạm thời: 503 lần 1
  chờ 100 ms
Lỗi tạm thời: 503 lần 2
  chờ 200 ms
Đã đặt vé sau 3 lần gọi
Không thử lại: 409 ghế đã bán
```

### Đừng thử lại ở mọi tầng

Trình duyệt gọi API, API gọi dịch vụ thanh toán, dịch vụ thanh toán gọi database. Mỗi tầng gọi tối đa 3 lần. Khi database lỗi, một cú bấm có thể thành 3 × 3 × 3 = **27 truy vấn**, đúng lúc database yếu nhất.

- Chỉ thử lại ở một tầng, thường là tầng ngay trên chỗ hỏng.
- Đặt ngân sách: số lần thử lại không vượt quá, ví dụ, 10% số request. Hỏng diện rộng thì ngân sách hết ngay và hệ thống ngừng tự dội tải.
- Hỏng kéo dài thì ngừng gọi hẳn một lúc, xem [Timeout và circuit breaker](/system-design/timeout-va-circuit-breaker).

## Đánh đổi

| Được | Mất |
|---|---|
| Lỗi mạng thoáng qua không làm phiền người dùng | Request có thể lâu hơn vì phải chờ và thử lại |
| Gửi lại an toàn, không tạo trùng | Thêm một bảng, một lần ghi cho mỗi thao tác, và việc dọn dẹp |
| | Retry đặt sai chỗ làm sự cố nặng thêm |

## Khi nào dùng

- Mọi API tạo đơn, trừ tiền, gửi tin: phải có idempotency key trước khi cho client thử lại.
- Gọi qua mạng tới dịch vụ có lỗi thoáng qua.
- Consumer đọc từ [message queue](/system-design/message-queue), vì message có thể tới hai lần.

## Khi nào chưa cần

- Thao tác chỉ đọc. `GET` gọi lại vô hại, không cần key.
- Dữ liệu đã có khóa tự nhiên. Đăng ký tài khoản có ràng buộc duy nhất trên email, lần gửi lại tự bị từ chối.
- Người dùng đang chờ trước màn hình và đã quá vài giây. Báo lỗi rõ ràng kèm nút thử lại tốt hơn là âm thầm thử mãi.

## Trong thực tế

- **Stripe** nhận header `Idempotency-Key` cho các request `POST`, và báo lỗi nếu cùng key mà tham số khác.
- **HTTP** quy định `GET`, `PUT`, `DELETE` là idempotent, còn `POST` thì không. Đây là lời hứa về ngữ nghĩa, code của bạn phải tự giữ đúng.
- **Nginx** mặc định không chuyển request `POST` sang máy khác khi đã gửi đi mà gặp lỗi, vì lý do tương tự. Muốn làm vậy phải bật `non_idempotent`.

## Tự kiểm tra

<details>
<summary>1. Idempotency key nên do client hay máy chủ sinh ra?</summary>

Client. Chỉ client biết hai request là cùng một lần bấm nút. Máy chủ nhận hai request giống nhau không phân biệt được gửi lại với việc khách thật sự muốn mua thêm.
</details>

<details>
<summary>2. Vì sao phải ghi key trước khi xử lý, không phải sau?</summary>

Ghi sau thì hai request đồng thời đều không thấy key và cùng xử lý. Ghi trước, ràng buộc duy nhất chỉ cho một bên thành công.
</details>

<details>
<summary>3. Có backoff rồi, sao còn cần jitter?</summary>

Các client cùng lỗi một lúc sẽ có khoảng chờ giống nhau và quay lại cùng lúc. Jitter dàn chúng ra để máy chủ kịp hồi phục.
</details>
