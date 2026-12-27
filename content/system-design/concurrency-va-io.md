---
title: "Concurrency và I/O"
seoTitle: "Race condition, deadlock, blocking I/O là gì?"
description: "Vì sao code đúng khi chạy một mình lại sai khi nhiều request chạy cùng lúc, và vì sao phần lớn thời gian máy chủ chỉ ngồi chờ."
hint: "nhiều việc cùng một lúc"
group: "foundation"
order: 5
stage: 0
---

## Vấn đề

Chức năng mua vé kiểm tra rất cẩn thận: đọc số vé còn lại, nếu lớn hơn 0 thì trừ đi một và bán. Chạy thử một nghìn lần đều đúng. Lúc mở bán thật, chiếc vé cuối cùng được bán cho hai người.

Không có dòng code nào sai. Lỗi nằm ở chỗ hai request chạy **xen kẽ nhau**, và code được viết như thể mỗi lúc chỉ có một request.

## Ý tưởng

Máy chủ luôn xử lý nhiều request cùng lúc, vì phần lớn thời gian của một request là **ngồi chờ**: chờ database, chờ mạng, chờ đĩa. Trong lúc request này chờ, CPU làm việc cho request khác.

Hai từ hay bị lẫn:

- **Concurrency:** nhiều việc cùng dở dang, xen kẽ nhau. Một nhân CPU cũng làm được.
- **Parallelism:** nhiều việc chạy đúng cùng một thời điểm, cần nhiều nhân CPU.

Lỗi ở trên chỉ cần concurrency là đủ xảy ra.

Bấm qua từng bước để xem lỗi xảy ra lúc nào, và vì sao sửa trong code vẫn chưa đủ:

```simulation
concurrency-va-io
```

## Race condition

Race condition là khi kết quả phụ thuộc vào thứ tự chạy ngẫu nhiên. Mẫu hay gặp nhất là **đọc, kiểm tra, rồi ghi**:

```sequence
a: Request A
kho: Số vé còn lại
b: Request B
a -> kho: đọc
kho --> a: còn 1
b -> kho: đọc
kho --> b: còn 1
a -> kho: ghi 0, bán cho A
b -> kho: ghi 0, bán cho B
warn a,b: Bán hai vé trong khi chỉ còn một
caption: Giữa lúc đọc và lúc ghi luôn có khe hở để người khác chen vào.
```

Đoạn code dưới đây dựng lại đúng tình huống đó. Hai người cùng mua chiếc vé cuối, và ta ép cả hai đọc xong rồi mới ghi, để lỗi xảy ra ở mọi lần chạy:

```java
// RaceConditionDemo.java
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.atomic.AtomicInteger;

class RaceConditionDemo {
    public static void main(String[] args) throws Exception {
        System.out.println("Đọc rồi ghi: bán " + twoBuyers(new UnsafeStock()) + " vé");
        System.out.println("Gộp một bước: bán " + twoBuyers(new SafeStock()) + " vé");
    }

    // Hai thread cùng mua chiếc vé cuối cùng
    static int twoBuyers(Stock stock) throws Exception {
        AtomicInteger sold = new AtomicInteger();
        Runnable buy = () -> { if (stock.sell()) sold.incrementAndGet(); };
        Thread a = new Thread(buy);
        Thread b = new Thread(buy);
        a.start();
        b.start();
        a.join();
        b.join();
        return sold.get();
    }
}

interface Stock {
    boolean sell();
}

class UnsafeStock implements Stock {
    private int left = 1;
    private final CyclicBarrier bothHaveRead = new CyclicBarrier(2);

    public boolean sell() {
        int seen = left;
        waitForOther(); // khe hở: ngoài đời là lúc chờ database
        if (seen == 0) return false;
        left = seen - 1;
        return true;
    }

    private void waitForOther() {
        try {
            bothHaveRead.await();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}

class SafeStock implements Stock {
    private int left = 1;

    // Mỗi lúc chỉ một thread được vào: đọc, kiểm tra và ghi thành một bước
    public synchronized boolean sell() {
        if (left == 0) return false;
        left--;
        return true;
    }
}
```

```text
Đọc rồi ghi: bán 2 vé
Gộp một bước: bán 1 vé
```

```typescript
// race-condition-demo.ts
interface Stock {
  sell(): Promise<boolean>;
}

const waitForDatabase = () => new Promise((resolve) => setTimeout(resolve, 10));

class UnsafeStock implements Stock {
  #left = 1;

  async sell(): Promise<boolean> {
    const seen = this.#left;
    await waitForDatabase(); // khe hở: request khác được chạy ở đây
    if (seen === 0) return false;
    this.#left = seen - 1;
    return true;
  }
}

class SafeStock implements Stock {
  #left = 1;

  async sell(): Promise<boolean> {
    await waitForDatabase();
    // Từ đây không còn await, nên không ai chen vào giữa kiểm tra và ghi được
    if (this.#left === 0) return false;
    this.#left--;
    return true;
  }
}

// Hai request cùng mua chiếc vé cuối cùng
async function twoBuyers(stock: Stock): Promise<number> {
  const results = await Promise.all([stock.sell(), stock.sell()]);
  return results.filter(Boolean).length;
}

async function main(): Promise<void> {
  console.log(`Đọc rồi ghi: bán ${await twoBuyers(new UnsafeStock())} vé`);
  console.log(`Gộp một bước: bán ${await twoBuyers(new SafeStock())} vé`);
}

main();
```

```text
Đọc rồi ghi: bán 2 vé
Gộp một bước: bán 1 vé
```

```python
# race_condition_demo.py
from threading import Barrier, Lock, Thread
from typing import Protocol


class Stock(Protocol):
    def sell(self) -> bool: ...


class UnsafeStock:
    def __init__(self) -> None:
        self._left = 1
        self._both_have_read = Barrier(2)

    def sell(self) -> bool:
        seen = self._left
        self._both_have_read.wait()  # khe hở: ngoài đời là lúc chờ database
        if seen == 0:
            return False
        self._left = seen - 1
        return True


class SafeStock:
    def __init__(self) -> None:
        self._left = 1
        self._lock = Lock()

    def sell(self) -> bool:
        # Mỗi lúc chỉ một thread giữ khóa: đọc, kiểm tra và ghi thành một bước
        with self._lock:
            if self._left == 0:
                return False
            self._left -= 1
            return True


def two_buyers(stock: Stock) -> int:
    """Hai thread cùng mua chiếc vé cuối cùng."""
    results: list[bool] = []
    buyers = [Thread(target=lambda: results.append(stock.sell())) for _ in range(2)]
    for buyer in buyers:
        buyer.start()
    for buyer in buyers:
        buyer.join()
    return sum(results)


if __name__ == "__main__":
    print(f"Đọc rồi ghi: bán {two_buyers(UnsafeStock())} vé")
    print(f"Gộp một bước: bán {two_buyers(SafeStock())} vé")
```

```text
Đọc rồi ghi: bán 2 vé
Gộp một bước: bán 1 vé
```

```php
<?php
// race-condition-demo.php
declare(strict_types=1);

interface Stock
{
    public function sell(): bool;
}

final class UnsafeStock implements Stock
{
    private int $left = 1;

    public function sell(): bool
    {
        $seen = $this->left;
        Fiber::suspend(); // khe hở: request khác được chạy trong lúc chờ database
        if ($seen === 0) {
            return false;
        }
        $this->left = $seen - 1;

        return true;
    }
}

final class SafeStock implements Stock
{
    private int $left = 1;

    public function sell(): bool
    {
        Fiber::suspend();
        // Từ đây không nhường lượt nữa, nên không ai chen vào giữa kiểm tra và ghi được
        if ($this->left === 0) {
            return false;
        }
        $this->left--;

        return true;
    }
}

// Hai fiber đóng vai hai request cùng mua chiếc vé cuối cùng
function twoBuyers(Stock $stock): int
{
    $buyers = [new Fiber($stock->sell(...)), new Fiber($stock->sell(...))];
    foreach ($buyers as $buyer) {
        $buyer->start();
    }
    foreach ($buyers as $buyer) {
        $buyer->resume();
    }

    return count(array_filter($buyers, fn (Fiber $buyer): bool => $buyer->getReturn()));
}

echo 'Đọc rồi ghi: bán ', twoBuyers(new UnsafeStock()), " vé\n";
echo 'Gộp một bước: bán ', twoBuyers(new SafeStock()), " vé\n";
```

```text
Đọc rồi ghi: bán 2 vé
Gộp một bước: bán 1 vé
```

Bản đúng không nhanh hơn hay thông minh hơn. Nó chỉ làm cho việc kiểm tra và việc ghi **không tách rời được**.

### Khóa trong code chưa đủ

Cách sửa trên chỉ có tác dụng **trong một process**. Chạy ba bản ứng dụng sau load balancer thì mỗi bản có khóa riêng, và vé lại bị bán trùng. Chỗ dùng chung giữa các bản là database, nên việc gộp phải làm ở đó:

```sql
UPDATE events SET tickets_left = tickets_left - 1
WHERE id = 42 AND tickets_left > 0;
-- 1 dòng bị ảnh hưởng: mua được. 0 dòng: hết vé
```

Các cách khác và đánh đổi của chúng nằm ở bài [Transaction và lock](/system-design/transaction-va-lock).

## Deadlock

Khóa giải quyết được race condition nhưng tạo ra vấn đề mới. An giữ ghế 10 và chờ ghế 11, Bình giữ ghế 11 và chờ ghế 10. Không ai đi tiếp được.

Cách tránh phổ biến nhất: **mọi nơi khóa theo cùng một thứ tự**, ví dụ theo `id` tăng dần. Khi đó cả hai cùng xin ghế 10 trước, một người được, người kia chờ.

## Chờ I/O thì làm gì

I/O là đọc ghi mạng, đĩa, database. Nó chậm hơn CPU rất nhiều lần, nên cách máy chủ xử lý lúc chờ quyết định nó phục vụ được bao nhiêu người.

| Cách | Lúc chờ | Được | Mất |
|---|---|---|---|
| Blocking, mỗi request một thread | Thread đứng yên | Code dễ viết, dễ tìm lỗi | Hết thread thì request mới phải xếp hàng |
| Non-blocking, event loop | Thread đi làm việc khác | Ít thread giữ được rất nhiều kết nối | Một việc nặng CPU chặn tất cả |
| Thread nhẹ | Thread nhẹ nhường chỗ, thread thật đi làm việc khác | Viết như blocking, chạy như non-blocking | Phải dùng thư viện hỗ trợ |

:::java

Máy chủ web Java truyền thống dùng mỗi request một thread. Từ Java 21 có **virtual thread**: viết code kiểu blocking, nhưng khi chờ I/O thì không chiếm thread của hệ điều hành.

:::

:::typescript

Node.js chạy code của bạn trên một thread với event loop. Mỗi `await` là một chỗ nhường lượt. Việc nặng CPU, như xử lý ảnh, sẽ chặn mọi request khác, nên phải đưa sang `worker_threads` hoặc một service riêng.

:::

:::python

Có hai kiểu: thread như trong ví dụ, hoặc `asyncio` với event loop. Trong bản CPython thông thường, GIL chỉ cho một thread chạy code Python tại một thời điểm. Thread vẫn có ích khi chờ I/O, nhưng việc nặng CPU thì cần nhiều process.

:::

:::php

PHP-FPM dùng mỗi request một process, các process không chia sẻ bộ nhớ. Vì vậy race condition của PHP hầu như luôn nằm ở database, file hoặc cache. Ví dụ trên dùng `Fiber` để dựng lại tình huống trong một file.

:::

## Connection pool

Mở một kết nối database tốn vài vòng đi về, nên ứng dụng giữ sẵn một số kết nối để dùng lại.

```flow
r: Request (client) @ 0,0.5 | 200 cùng lúc
pool*: Connection pool (service) @ 1,0.5 | 10 kết nối
db: Database (database) @ 2,0.5
r -> pool: xếp hàng
pool -> db: 10 truy vấn
caption: Số kết nối quyết định bao nhiêu truy vấn chạy cùng lúc, có thêm thread cũng không nhanh hơn.
```

Với 10 kết nối, mỗi truy vấn mất 100 ms, tối đa là 10 / 0,1 = 100 truy vấn mỗi giây. Request thứ 11 phải chờ, dù ứng dụng còn rảnh.

Tăng pool lên thật lớn không phải lúc nào cũng tốt. Database có số nhân CPU và ổ đĩa giới hạn, quá nhiều truy vấn cùng chạy thì tất cả đều chậm. Và nhớ nhân với số bản ứng dụng: 10 bản, mỗi bản 20 kết nối là 200 kết nối vào database.

## Đánh đổi

| Lựa chọn | Được | Mất |
|---|---|---|
| Khóa | Luôn đúng | Mọi người phải lần lượt, có thể deadlock |
| Ghi có điều kiện ở database | Đúng cả khi chạy nhiều bản | Chỉ hợp với điều kiện đơn giản |
| Nhiều thread hơn | Nhiều request chờ I/O cùng lúc | Tốn bộ nhớ, tốn công chuyển qua lại |

## Khi nào dùng

- Hỏi "nếu hai request chạy đúng đoạn này cùng lúc thì sao?" ở mọi chỗ đọc rồi ghi: trừ kho, dùng mã giảm giá, kiểm tra email đã tồn tại.
- Xem lại số thread và kích thước pool khi request chậm mà CPU còn rảnh.

## Khi nào chưa cần

- Dữ liệu chỉ đọc, hoặc mỗi người chỉ sửa dữ liệu của riêng mình và hiếm khi sửa hai nơi cùng lúc.
- Chuyển cả ứng dụng sang non-blocking khi tải còn thấp. Code khó hơn mà không ai thấy nhanh hơn.

## Trong thực tế

- **PostgreSQL** dùng một process cho mỗi kết nối, nên hàng nghìn kết nối là rất tốn. Người ta đặt **PgBouncer** ở giữa để nhiều ứng dụng dùng chung ít kết nối.
- **Nginx** dùng event loop, vì vậy một process giữ được hàng nghìn kết nối đang mở.
- **Redis** chạy các lệnh lần lượt trên một thread. Mỗi lệnh như `INCR` hay `DECR` vì thế không bị chen ngang, và hay được dùng để đếm.

## Tự kiểm tra

<details>
<summary>1. Vì sao thêm kiểm tra "còn vé không" ngay trước khi ghi vẫn không hết lỗi bán trùng?</summary>

Vì giữa lần kiểm tra và lần ghi vẫn còn khe hở, dù ngắn hơn. Lỗi hiếm hơn chứ không mất. Phải gộp hai việc thành một thao tác, hoặc khóa trong suốt cả hai.
</details>

<details>
<summary>2. Ứng dụng có 200 thread và 10 kết nối database, mỗi truy vấn mất 50 ms. Tối đa bao nhiêu truy vấn mỗi giây?</summary>

10 / 0,05 = 200 truy vấn mỗi giây. Số kết nối là giới hạn, không phải số thread.
</details>

<details>
<summary>3. API đổi kích thước ảnh rất chậm khi đông người. Tăng số thread có giúp không?</summary>

Rất ít. Đây là việc nặng CPU, số việc chạy thật sự cùng lúc bị giới hạn bởi số nhân. Nên đưa vào [hàng đợi](/system-design/message-queue) để worker xử lý dần, hoặc thêm máy.
</details>
