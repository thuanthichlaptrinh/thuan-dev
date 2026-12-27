---
title: "Rate limiting"
seoTitle: "Rate limiting là gì? Token bucket và cách làm với Redis"
description: "Giới hạn số request mỗi người được gửi trong một khoảng thời gian, để một người không chiếm hết phần của mọi người."
hint: "giới hạn tần suất mỗi người"
group: "scaling"
order: 16
stage: 2
---

## Vấn đề

Ba chuyện xảy ra với hệ thống đặt vé trong cùng một tuần:

- Có người viết script thử hàng nghìn mật khẩu vào API đăng nhập.
- Lúc mở bán, vài con bot gửi 500 request mỗi giây để giành ghế, người thật không chen vào được.
- Một đối tác viết vòng lặp gọi API bị lỗi, vô tình làm cả hệ thống chậm.

Hệ thống có đủ sức cho người dùng bình thường, nhưng không đủ cho vài người gửi không giới hạn.

## Ý tưởng

Đếm số request của từng người trong một khoảng thời gian. Quá mức cho phép thì từ chối ngay, trước khi tốn công xử lý.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
Content-Type: application/problem+json

{"title": "Bạn gửi quá nhanh, thử lại sau 30 giây"}
```

Mã `429` nói rõ lỗi do gửi quá nhanh. `Retry-After` cho phía gọi biết chờ bao lâu, nếu không họ sẽ thử lại ngay và làm tình hình tệ hơn.

Bấm từng bước để xem một con bot bị chặn thế nào, và vì sao thêm máy lại làm giới hạn lỏng ra:

```simulation
rate-limiting
```

## Đếm theo cách nào

### Cửa sổ cố định

Đếm theo từng phút tròn: từ 10:00:00 tới 10:00:59 được 100 request, sang phút mới đếm lại từ 0. Dễ viết, nhưng có kẽ hở ở ranh giới: gửi 100 request lúc 10:00:59 và 100 request lúc 10:01:00 thì trong hai giây có 200 request lọt qua.

### Cửa sổ trượt

Cộng thêm một phần của cửa sổ trước, theo tỉ lệ còn chồng lên. Ví dụ giới hạn 100 mỗi phút, phút trước có 80 request, phút này đã có 30 và mới qua 15 giây. Cửa sổ 60 giây gần nhất còn chồng 45/60 = 75% lên phút trước:

```text
30 + 80 × 0,75 = 90   → còn dưới 100, cho qua
```

Đây là con số ước lượng, nhưng chỉ tốn hai bộ đếm cho mỗi người và gần như bịt được kẽ hở ở ranh giới.

### Token bucket

Mỗi người có một xô chứa tối đa N token. Mỗi request lấy một token. Xô được rót thêm đều đặn, ví dụ mỗi giây một token. Hết token thì bị từ chối.

Cách này tách hai con số: **tốc độ trung bình** (tốc độ rót) và **mức gửi dồn cho phép** (sức chứa của xô). Nó hợp với người dùng thật, vốn hay bấm vài lần liền rồi nghỉ.

Không cần chạy nền để rót. Mỗi khi có request, tính xem từ lần trước tới giờ đã đủ thêm bao nhiêu token:

```java
// TokenBucketDemo.java
import java.util.ArrayList;
import java.util.List;
import java.util.function.LongSupplier;

class TokenBucketDemo {
    static long nowMs = 0; // đồng hồ giả để kết quả luôn giống nhau

    public static void main(String[] args) {
        TokenBucket bucket = new TokenBucket(3, 1, () -> nowMs);
        send(bucket, 0, 4);
        send(bucket, 1, 2);
        send(bucket, 10, 4);
    }

    static void send(TokenBucket bucket, long second, int count) {
        nowMs = second * 1000;
        List<String> results = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            results.add(bucket.tryTake() ? "được" : "chặn");
        }
        System.out.println("Giây " + second + ": " + String.join(", ", results));
    }
}

class TokenBucket {
    private final int capacity;
    private final double refillPerSecond;
    private final LongSupplier clock;
    private double tokens;
    private long lastMs;

    TokenBucket(int capacity, double refillPerSecond, LongSupplier clock) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.clock = clock;
        this.tokens = capacity;
        this.lastMs = clock.getAsLong();
    }

    synchronized boolean tryTake() {
        long now = clock.getAsLong();
        double refilled = (now - lastMs) / 1000.0 * refillPerSecond;
        tokens = Math.min(capacity, tokens + refilled); // xô đầy thì thôi
        lastMs = now;

        if (tokens < 1) return false;
        tokens -= 1;
        return true;
    }
}
```

```text
Giây 0: được, được, được, chặn
Giây 1: được, chặn
Giây 10: được, được, được, chặn
```

```typescript
// token-bucket-demo.ts
class TokenBucket {
  #tokens: number;
  #lastMs: number;
  readonly #capacity: number;
  readonly #refillPerSecond: number;
  readonly #clock: () => number;

  constructor(capacity: number, refillPerSecond: number, clock: () => number = Date.now) {
    this.#capacity = capacity;
    this.#refillPerSecond = refillPerSecond;
    this.#clock = clock;
    this.#tokens = capacity;
    this.#lastMs = clock();
  }

  tryTake(): boolean {
    const now = this.#clock();
    const refilled = ((now - this.#lastMs) / 1000) * this.#refillPerSecond;
    this.#tokens = Math.min(this.#capacity, this.#tokens + refilled); // xô đầy thì thôi
    this.#lastMs = now;

    if (this.#tokens < 1) return false;
    this.#tokens -= 1;
    return true;
  }
}

let nowMs = 0; // đồng hồ giả để kết quả luôn giống nhau
const bucket = new TokenBucket(3, 1, () => nowMs);

function send(second: number, count: number): void {
  nowMs = second * 1000;
  const results = Array.from({ length: count }, () => (bucket.tryTake() ? 'được' : 'chặn'));
  console.log(`Giây ${second}: ${results.join(', ')}`);
}

send(0, 4);
send(1, 2);
send(10, 4);
```

```text
Giây 0: được, được, được, chặn
Giây 1: được, chặn
Giây 10: được, được, được, chặn
```

```python
# token_bucket_demo.py
import time
from threading import Lock
from typing import Callable


class TokenBucket:
    def __init__(
        self,
        capacity: int,
        refill_per_second: float,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._capacity = capacity
        self._refill_per_second = refill_per_second
        self._clock = clock
        self._tokens = float(capacity)
        self._last = clock()
        self._lock = Lock()

    def try_take(self) -> bool:
        with self._lock:
            now = self._clock()
            refilled = (now - self._last) * self._refill_per_second
            self._tokens = min(self._capacity, self._tokens + refilled)  # xô đầy thì thôi
            self._last = now

            if self._tokens < 1:
                return False
            self._tokens -= 1
            return True


if __name__ == "__main__":
    now = 0.0  # đồng hồ giả để kết quả luôn giống nhau
    bucket = TokenBucket(3, 1, clock=lambda: now)

    for second, count in [(0, 4), (1, 2), (10, 4)]:
        now = second
        results = ["được" if bucket.try_take() else "chặn" for _ in range(count)]
        print(f"Giây {second}: {', '.join(results)}")
```

```text
Giây 0: được, được, được, chặn
Giây 1: được, chặn
Giây 10: được, được, được, chặn
```

```php
<?php
// token-bucket-demo.php
declare(strict_types=1);

final class TokenBucket
{
    private float $tokens;
    private float $last;

    /** @param Closure(): float $clock */
    public function __construct(
        private readonly int $capacity,
        private readonly float $refillPerSecond,
        private readonly Closure $clock,
    ) {
        $this->tokens = $capacity;
        $this->last = $clock();
    }

    public function tryTake(): bool
    {
        $now = ($this->clock)();
        $refilled = ($now - $this->last) * $this->refillPerSecond;
        $this->tokens = min($this->capacity, $this->tokens + $refilled); // xô đầy thì thôi
        $this->last = $now;

        if ($this->tokens < 1) {
            return false;
        }
        $this->tokens -= 1;

        return true;
    }
}

$now = 0.0; // đồng hồ giả để kết quả luôn giống nhau
$bucket = new TokenBucket(3, 1, function () use (&$now): float {
    return $now;
});

foreach ([[0, 4], [1, 2], [10, 4]] as [$second, $count]) {
    $now = (float) $second;
    $results = [];
    for ($i = 0; $i < $count; $i++) {
        $results[] = $bucket->tryTake() ? 'được' : 'chặn';
    }
    echo "Giây {$second}: ", implode(', ', $results), "\n";
}
```

```text
Giây 0: được, được, được, chặn
Giây 1: được, chặn
Giây 10: được, được, được, chặn
```

Ở giây 10, thời gian trôi qua đủ cho 9 token nhưng xô chỉ chứa 3. Nghỉ lâu không có nghĩa là được gửi dồn không giới hạn.

## Nhiều instance thì đếm ở đâu

Đoạn code trên giữ bộ đếm trong RAM của một process. Chạy 5 instance, mỗi máy cho 100 request, thì một người có thể gửi tới 500. Bộ đếm phải nằm ở nơi dùng chung, thường là Redis.

```flow
client: Người dùng (client) @ 0,0.5
lb: Load balancer (balancer) @ 1,0.5
app1: Instance 1 (service) @ 2,0
app2: Instance 2 (service) @ 2,1
redis*: Redis (cache) @ 3,0.5 | bộ đếm chung
client -> lb
lb -> app1
lb -> app2
app1 -> redis
app2 -> redis
caption: Request vào instance nào cũng cộng vào cùng một bộ đếm.
```

Với cửa sổ cố định, giới hạn đăng nhập theo IP trong 60 giây:

```bash
MULTI
SET login:203.0.113.7 0 EX 60 NX
INCR login:203.0.113.7
EXEC
```

`SET ... NX` chỉ tạo bộ đếm kèm hạn 60 giây khi chưa có. `INCR` trả về số sau khi cộng, lớn hơn mức cho phép thì từ chối.

Đừng đọc số đếm ra, so sánh trong code rồi mới ghi lại. Hai request cùng đọc được 99 sẽ cùng lọt qua. Token bucket cần vừa đọc vừa tính vừa ghi, nên thường viết bằng một đoạn Lua chạy trong Redis để không ai chen vào giữa.

**Redis chết thì sao?** Phải chọn trước. Với API đọc, thường cho qua để người dùng không bị ảnh hưởng. Với đăng nhập, có thể chuyển sang đếm tạm trong RAM của từng máy.

## Đặt giới hạn ở lớp ngoài

Chặn càng sớm càng rẻ. Nginx làm được phần giới hạn theo IP mà request chưa cần tới ứng dụng:

```nginx
limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

server {
    location = /api/auth/login {
        limit_req zone=login burst=5 nodelay;
        limit_req_status 429;
        proxy_pass http://ticketing;
    }
}
```

`rate=5r/m` là trung bình 12 giây một request, `burst=5` cho gửi dồn thêm 5. Mặc định Nginx trả 503, nên cần đổi thành 429.

Nếu trước Nginx còn có CDN hay load balancer khác, `$binary_remote_addr` sẽ là IP của lớp đó và mọi người dùng bị tính chung. Phải cấu hình để Nginx lấy đúng IP gốc.

## Đếm theo ai

| Khóa | Hợp với | Điểm yếu |
|---|---|---|
| IP | API chưa cần đăng nhập | Cả công ty hoặc trường học dùng chung một IP; kẻ tấn công có nhiều IP |
| Tài khoản | API sau đăng nhập | Tạo nhiều tài khoản thì lách được |
| API key | Đối tác | Cần quản lý key |

Đăng nhập nên đếm **cả hai**: theo IP để chặn một máy thử nhiều tài khoản, và theo tài khoản để chặn nhiều máy cùng thử một tài khoản.

## Đánh đổi

| Được | Mất |
|---|---|
| Một người không làm ảnh hưởng người khác | Có thể chặn nhầm người thật |
| Tải lên phần phía sau có giới hạn trên | Mỗi request thêm một lần gọi Redis |
| Thử mật khẩu hàng loạt chậm hẳn lại | Phải chọn con số và theo dõi để chỉnh |

## Khi nào dùng

- API đăng nhập, gửi mã OTP, quên mật khẩu: luôn nên có.
- Thao tác tốn kém như xuất báo cáo, tìm kiếm, gửi email.
- API mở cho bên ngoài gọi.

## Khi nào chưa cần

- API nội bộ, chỉ vài service của mình gọi nhau. Lúc này [timeout và circuit breaker](/system-design/timeout-va-circuit-breaker) quan trọng hơn.
- Hệ thống quá tải vì có **nhiều người dùng thật**, mỗi người gửi vừa phải. Giới hạn từng người không giảm được tổng số. Khi mở bán vé thì cần hàng đợi ảo: cho vào từng nhóm một, xem [Hệ thống đặt vé](/system-design/dat-ve).

## Trong thực tế

- **Nginx** `limit_req` dùng thuật toán leaky bucket: request đi ra với tốc độ đều, phần dồn lên nằm chờ hoặc bị từ chối.
- **Cloudflare**, **AWS WAF** và các API gateway có sẵn rate limiting ở lớp ngoài cùng.
- **GitHub API** trả số lượt còn lại trong header `x-ratelimit-remaining`, để phía gọi tự giảm tốc trước khi bị chặn.

## Tự kiểm tra

<details>
<summary>1. Xô chứa 10 token, rót 2 token mỗi giây. Một người gửi liên tục thì trung bình được bao nhiêu request mỗi giây?</summary>

Lúc đầu dồn được 10 request, sau đó trung bình 2 request mỗi giây, bằng tốc độ rót.
</details>

<details>
<summary>2. Giới hạn 100 request mỗi phút theo cửa sổ cố định. Trong hai giây có thể lọt qua tối đa bao nhiêu?</summary>

200: gửi 100 vào giây cuối của phút này và 100 vào giây đầu của phút sau.
</details>

<details>
<summary>3. Vì sao đếm trong RAM của ứng dụng không đủ khi có nhiều instance?</summary>

Mỗi instance chỉ thấy phần request của mình. Giới hạn thật bị nhân lên theo số instance, và thay đổi mỗi khi thêm bớt máy.
</details>
