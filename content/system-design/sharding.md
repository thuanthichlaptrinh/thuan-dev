---
title: "Sharding"
seoTitle: "Sharding là gì? Chọn shard key và consistent hashing"
description: "Chia dữ liệu ra nhiều database khi một máy không ghi kịp hoặc không chứa nổi, và cách thêm máy mà ít phải chuyển dữ liệu."
hint: "chia dữ liệu ra nhiều máy"
group: "data"
order: 10
stage: 1
---

## Vấn đề

Nền tảng bán vé mở ra cả khu vực. Lượt đọc đã có cache và replica lo. Nhưng mọi lượt ghi vẫn dồn vào một primary, và ổ đĩa của nó sắp đầy.

Đã nâng lên máy mạnh nhất có thể mua. Thêm replica không giúp, vì máy nào cũng phải ghi lại đủ mọi thay đổi. Lúc này phải để mỗi máy chỉ giữ **một phần** dữ liệu.

## Ý tưởng

Chia các dòng của một bảng ra nhiều database độc lập. Mỗi database là một **shard**. Giá trị dùng để quyết định dòng nào nằm ở đâu gọi là **shard key**.

```flow
app: Ứng dụng (service) @ 0,1 | đặt vé sự kiện 42
router*: Bộ định tuyến (balancer) @ 1,1 | tra theo event_id
s1: Shard 1 (database) @ 2,0
s2: Shard 2 (database) @ 2,1 | có sự kiện 42
s3: Shard 3 (database) @ 2,2
app -> router
router -> s2: chỉ hỏi shard 2
caption: Truy vấn có shard key chỉ chạm một máy. Thêm máy là thêm được cả chỗ chứa lẫn khả năng ghi.
```

Replication và sharding giải quyết hai việc khác nhau và thường dùng cùng nhau: mỗi shard lại có replica riêng.

| | Replication | Sharding |
|---|---|---|
| Mỗi máy giữ | Toàn bộ dữ liệu | Một phần dữ liệu |
| Giúp cho | Lượt đọc, sống sót khi hỏng máy | Lượt ghi, dung lượng |

Bấm qua từng bước để xem chia shard giúp gì, và chuyện gì xảy ra khi thêm máy:

```simulation
sharding
```

## Chọn shard key

Đây là quyết định quan trọng nhất và rất khó đổi về sau. Một key tốt thỏa ba điều:

- **Có mặt trong hầu hết truy vấn.** Thiếu nó, bạn phải hỏi mọi shard rồi gộp kết quả.
- **Chia đều.** Không có giá trị nào chiếm phần lớn dữ liệu hay lượt truy cập.
- **Giữ những thứ cần ghi cùng nhau ở cùng một chỗ.** Transaction trong một shard vẫn đơn giản như cũ.

Thử với hệ thống đặt vé:

| Shard key | Được | Mất |
|---|---|---|
| `event_id` | Ghế và đơn của một sự kiện nằm chung, đặt vé vẫn là một transaction | "Đơn của tôi" phải hỏi mọi shard. Sự kiện hot dồn vào một shard |
| `user_id` | "Đơn của tôi" chỉ hỏi một shard | Ghế không thuộc về user nào, đặt vé phải ghi qua hai shard |

Với bài toán này `event_id` hợp hơn, vì thứ không được phép sai là việc bán ghế. Trang "Đơn của tôi" có thể đọc từ một bản sao sắp theo `user_id`, chấp nhận trễ một chút.

## Chia theo cách nào

**Theo khoảng.** Sự kiện 1 tới 100.000 ở shard 1, từ 100.001 ở shard 2. Dễ hiểu và truy vấn theo khoảng rất tiện. Nhưng sự kiện mới luôn rơi vào shard cuối, nên shard đó gánh gần hết tải.

**Theo hash.** Tính hash của key rồi dùng kết quả để chọn shard. Dữ liệu trải đều, đổi lại các key gần nhau không còn nằm gần nhau.

**Theo bảng tra.** Có một bảng ghi rõ key nào ở shard nào. Linh hoạt nhất, chuyển riêng được một sự kiện hot sang máy riêng. Đổi lại, bảng tra trở thành thứ không được phép chết.

## Vì sao không nên chia lấy dư

Cách viết đầu tiên của kiểu hash thường là `hash(key) % số_shard`. Nó chạy tốt cho tới ngày bạn thêm máy.

Lấy 12 key có hash từ 0 tới 11, đang có 3 shard, thêm thành 4:

| Hash | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `% 3` | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 |
| `% 4` | 0 | 1 | 2 | 3 | 0 | 1 | 2 | 3 | 0 | 1 | 2 | 3 |

Chỉ ba key đầu giữ nguyên chỗ. 9 trên 12 key phải chuyển máy, trong khi máy mới chỉ cần nhận 3 key là đã chia đều.

## Consistent hashing

Thay vì chia lấy dư, hãy tưởng tượng các giá trị hash xếp thành một **vòng tròn**. Mỗi shard chiếm vài điểm trên vòng. Một key thuộc về điểm đầu tiên gặp được khi đi theo chiều kim đồng hồ.

Ví dụ vòng có 100 vị trí, shard A ở 20, B ở 50, C ở 90:

| Key có hash | Đi tới điểm | Thuộc shard |
|---|---|---|
| 12 | 20 | A |
| 35 | 50 | B |
| 60 | 90 | C |
| 95 | hết vòng, quay lại 20 | A |

Giờ thêm shard D ở vị trí 70. Chỉ những key có hash từ 51 tới 70 đổi chủ, từ C sang D. Key 12, 35 và 95 không hề bị đụng tới.

Nếu mỗi shard chỉ có một điểm thì các cung dài ngắn rất khác nhau. Vì vậy mỗi shard được đặt ở nhiều điểm, gọi là **virtual node**. Đoạn code dưới đây đếm số key phải chuyển khi tăng từ 4 lên 5 shard:

```java
// ConsistentHashDemo.java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import java.util.TreeMap;
import java.util.function.Function;

class ConsistentHashDemo {
    static final int KEYS = 10_000;

    public static void main(String[] args) {
        List<String> before = List.of("shard-1", "shard-2", "shard-3", "shard-4");
        List<String> after = List.of("shard-1", "shard-2", "shard-3", "shard-4", "shard-5");

        int modulo = countMoved(
                key -> before.get((int) (Hash.of(key) % before.size())),
                key -> after.get((int) (Hash.of(key) % after.size())));
        int ring = countMoved(new HashRing(before)::find, new HashRing(after)::find);

        System.out.println("Chia lấy dư: " + modulo + "/" + KEYS + " key đổi shard");
        System.out.println("Consistent hashing: " + ring + "/" + KEYS + " key đổi shard");
    }

    static int countMoved(Function<String, String> before, Function<String, String> after) {
        int moved = 0;
        for (int id = 1; id <= KEYS; id++) {
            String key = "event:" + id;
            if (!before.apply(key).equals(after.apply(key))) moved++;
        }
        return moved;
    }
}

class HashRing {
    // Mỗi shard chiếm nhiều điểm trên vòng để dữ liệu chia đều hơn
    private static final int POINTS = 100;
    private final TreeMap<Long, String> ring = new TreeMap<>();

    HashRing(List<String> shards) {
        for (String shard : shards) {
            for (int i = 0; i < POINTS; i++) ring.put(Hash.of(shard + "#" + i), shard);
        }
    }

    // Điểm đầu tiên gặp khi đi theo chiều kim đồng hồ, hết vòng thì quay lại đầu
    String find(String key) {
        var next = ring.ceilingEntry(Hash.of(key));
        return (next != null ? next : ring.firstEntry()).getValue();
    }
}

class Hash {
    // 32 bit đầu của MD5, đọc thành số không âm
    static long of(String text) {
        try {
            byte[] digest = MessageDigest.getInstance("MD5").digest(text.getBytes(StandardCharsets.UTF_8));
            long value = 0;
            for (int i = 0; i < 4; i++) value = value << 8 | (digest[i] & 0xff);
            return value;
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
```

```text
Chia lấy dư: 8032/10000 key đổi shard
Consistent hashing: 1936/10000 key đổi shard
```

```typescript
// consistent-hash-demo.ts
import { createHash } from 'node:crypto';

const KEYS = 10_000;

// 32 bit đầu của MD5, đọc thành số không âm
function hash(text: string): number {
  return createHash('md5').update(text).digest().readUInt32BE(0);
}

class HashRing {
  // Mỗi shard chiếm nhiều điểm trên vòng để dữ liệu chia đều hơn
  static readonly POINTS = 100;
  readonly #ring: { at: number; shard: string }[];

  constructor(shards: string[]) {
    this.#ring = shards
      .flatMap((shard) => Array.from({ length: HashRing.POINTS }, (_, i) => ({ at: hash(`${shard}#${i}`), shard })))
      .sort((a, b) => a.at - b.at);
  }

  // Điểm đầu tiên gặp khi đi theo chiều kim đồng hồ, hết vòng thì quay lại đầu
  find(key: string): string {
    const target = hash(key);
    let low = 0;
    let high = this.#ring.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.#ring[middle]!.at < target) low = middle + 1;
      else high = middle;
    }
    return this.#ring[low % this.#ring.length]!.shard;
  }
}

function countMoved(before: (key: string) => string, after: (key: string) => string): number {
  let moved = 0;
  for (let id = 1; id <= KEYS; id++) {
    if (before(`event:${id}`) !== after(`event:${id}`)) moved++;
  }
  return moved;
}

const before = ['shard-1', 'shard-2', 'shard-3', 'shard-4'];
const after = [...before, 'shard-5'];

const byModulo = (shards: string[]) => (key: string) => shards[hash(key) % shards.length]!;
const oldRing = new HashRing(before);
const newRing = new HashRing(after);

console.log(`Chia lấy dư: ${countMoved(byModulo(before), byModulo(after))}/${KEYS} key đổi shard`);
console.log(`Consistent hashing: ${countMoved((key) => oldRing.find(key), (key) => newRing.find(key))}/${KEYS} key đổi shard`);
```

```text
Chia lấy dư: 8032/10000 key đổi shard
Consistent hashing: 1936/10000 key đổi shard
```

```python
# consistent_hash_demo.py
from bisect import bisect_left
from hashlib import md5
from typing import Callable

KEYS = 10_000


def hash32(text: str) -> int:
    """32 bit đầu của MD5, đọc thành số không âm."""
    return int.from_bytes(md5(text.encode()).digest()[:4], "big")


class HashRing:
    # Mỗi shard chiếm nhiều điểm trên vòng để dữ liệu chia đều hơn
    POINTS = 100

    def __init__(self, shards: list[str]) -> None:
        ring = sorted((hash32(f"{shard}#{i}"), shard) for shard in shards for i in range(self.POINTS))
        self._points = [at for at, _ in ring]
        self._shards = [shard for _, shard in ring]

    def find(self, key: str) -> str:
        # Điểm đầu tiên gặp khi đi theo chiều kim đồng hồ, hết vòng thì quay lại đầu
        index = bisect_left(self._points, hash32(key))
        return self._shards[index % len(self._shards)]


def count_moved(before: Callable[[str], str], after: Callable[[str], str]) -> int:
    keys = (f"event:{i}" for i in range(1, KEYS + 1))
    return sum(before(key) != after(key) for key in keys)


if __name__ == "__main__":
    before = ["shard-1", "shard-2", "shard-3", "shard-4"]
    after = [*before, "shard-5"]

    modulo = count_moved(
        lambda key: before[hash32(key) % len(before)],
        lambda key: after[hash32(key) % len(after)],
    )
    ring = count_moved(HashRing(before).find, HashRing(after).find)

    print(f"Chia lấy dư: {modulo}/{KEYS} key đổi shard")
    print(f"Consistent hashing: {ring}/{KEYS} key đổi shard")
```

```text
Chia lấy dư: 8032/10000 key đổi shard
Consistent hashing: 1936/10000 key đổi shard
```

```php
<?php
// consistent-hash-demo.php
declare(strict_types=1);

const KEYS = 10_000;

// 32 bit đầu của MD5, đọc thành số không âm
function hash32(string $text): int
{
    return (int) hexdec(substr(md5($text), 0, 8));
}

final class HashRing
{
    // Mỗi shard chiếm nhiều điểm trên vòng để dữ liệu chia đều hơn
    private const POINTS = 100;

    /** @var list<int> */
    private array $points;

    /** @var list<string> */
    private array $shards;

    /** @param list<string> $shards */
    public function __construct(array $shards)
    {
        $ring = [];
        foreach ($shards as $shard) {
            for ($i = 0; $i < self::POINTS; $i++) {
                $ring[hash32("$shard#$i")] = $shard;
            }
        }
        ksort($ring);
        $this->points = array_keys($ring);
        $this->shards = array_values($ring);
    }

    // Điểm đầu tiên gặp khi đi theo chiều kim đồng hồ, hết vòng thì quay lại đầu
    public function find(string $key): string
    {
        $target = hash32($key);
        $low = 0;
        $high = count($this->points);
        while ($low < $high) {
            $middle = intdiv($low + $high, 2);
            if ($this->points[$middle] < $target) {
                $low = $middle + 1;
            } else {
                $high = $middle;
            }
        }

        return $this->shards[$low % count($this->shards)];
    }
}

function countMoved(callable $before, callable $after): int
{
    $moved = 0;
    for ($id = 1; $id <= KEYS; $id++) {
        if ($before("event:$id") !== $after("event:$id")) {
            $moved++;
        }
    }

    return $moved;
}

$before = ['shard-1', 'shard-2', 'shard-3', 'shard-4'];
$after = [...$before, 'shard-5'];

$byModulo = fn (array $shards) => fn (string $key) => $shards[hash32($key) % count($shards)];
$oldRing = new HashRing($before);
$newRing = new HashRing($after);

$modulo = countMoved($byModulo($before), $byModulo($after));
$ring = countMoved($oldRing->find(...), $newRing->find(...));

echo 'Chia lấy dư: ', $modulo, '/', KEYS, " key đổi shard\n";
echo 'Consistent hashing: ', $ring, '/', KEYS, " key đổi shard\n";
```

```text
Chia lấy dư: 8032/10000 key đổi shard
Consistent hashing: 1936/10000 key đổi shard
```

Lý thuyết khớp với kết quả. Với phép chia lấy dư, một key chỉ đứng yên khi dư của nó cho 4 và cho 5 bằng nhau, tức 4 trên 20 trường hợp, nên khoảng 80% phải chuyển. Với vòng hash, shard mới chỉ lấy phần của nó, khoảng 1/5.

Trong ví dụ, MD5 chỉ dùng để trải đều các key, không phải để bảo mật.

## Những thứ mất đi khi chia

- **Truy vấn không có shard key** phải hỏi mọi shard, và chậm bằng shard chậm nhất.
- **Transaction qua nhiều shard** không còn là một câu `COMMIT`. Phải dùng cách phức tạp hơn, xem [Outbox và Saga](/system-design/outbox-va-saga).
- **`JOIN` và khóa ngoại** giữa hai shard không dùng được.
- **ID tự tăng** ở mỗi shard sẽ trùng nhau. Cần loại ID tạo được ở nhiều nơi mà không đụng nhau, ví dụ UUID.

## Shard nóng

Hash chia đều số key, không chia đều số lượt truy cập. Đêm mở bán một ban nhạc lớn, mọi người đổ vào đúng một `event_id`, và shard giữ nó quá tải trong khi các shard khác ngồi chơi.

Thêm shard không giúp được gì, vì một key chỉ nằm ở một nơi. Cách xử lý là giảm số lượt chạm tới nó: cache sơ đồ ghế, cho khách xếp hàng ảo trước khi vào, giới hạn tần suất. Bài [Hệ thống đặt vé](/system-design/dat-ve) đi sâu vào việc này.

## Đánh đổi

| Được | Mất |
|---|---|
| Ghi và chứa được nhiều hơn một máy | Mọi truy vấn phải nghĩ tới shard key |
| Một shard hỏng chỉ ảnh hưởng một phần khách | Nhiều máy hơn thì tần suất có máy hỏng cũng cao hơn |
| | Sao lưu, migration, theo dõi đều nhân lên theo số shard |

## Khi nào dùng

- Lượt ghi hoặc dung lượng vượt khả năng của một máy, và đã đo để biết chắc.
- Có một key tự nhiên mà gần như mọi truy vấn đều đi theo, ví dụ mỗi khách hàng doanh nghiệp là một tenant.

## Khi nào chưa cần

- Nghẽn ở lượt đọc. Dùng [Cache](/system-design/cache) và [Replication](/system-design/replication) trước.
- Còn nâng cấp máy được. Một máy lớn rẻ hơn nhiều so với công sức vận hành mười máy nhỏ.
- Bảng to vì dữ liệu cũ. **Partitioning** chia một bảng thành nhiều phần ngay trong một database, ví dụ mỗi tháng một phần, để xóa hoặc cất dữ liệu cũ dễ dàng. PostgreSQL có sẵn tính năng này.

## Trong thực tế

- **Citus** (extension của PostgreSQL) và **Vitess** (cho MySQL) làm phần định tuyến giúp bạn.
- **Redis Cluster** không dùng vòng hash. Nó chia cố định 16.384 slot, mỗi máy giữ một số slot, thêm máy thì chuyển bớt slot sang. Ý tưởng giống nhau: tách "key thuộc nhóm nào" khỏi "nhóm nằm ở máy nào".
- **Cassandra** dùng consistent hashing với virtual node để chia dữ liệu.

## Tự kiểm tra

<details>
<summary>1. Vì sao chọn `event_id` làm shard key thay vì `user_id`?</summary>

Đặt vé phải kiểm tra ghế, đổi trạng thái ghế và tạo đơn trong một transaction. Với `event_id`, tất cả nằm trên một shard nên dùng được transaction bình thường.
</details>

<details>
<summary>2. Đang có 10 shard, thêm 1 shard. Mỗi cách phải chuyển khoảng bao nhiêu key?</summary>

Consistent hashing: khoảng 1/11, tức chừng 9%. Chia lấy dư: một key chỉ đứng yên trong 10 trên 110 trường hợp, nên khoảng 91% phải chuyển.
</details>

<details>
<summary>3. Một sự kiện quá hot làm một shard quá tải. Thêm shard có giúp không?</summary>

Không. Mọi lượt truy cập sự kiện đó vẫn vào đúng một shard. Phải giảm lượt chạm tới nó bằng cache, hàng đợi ảo hoặc giới hạn tần suất.
</details>
