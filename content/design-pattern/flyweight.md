---
title: "Flyweight"
description: "Dùng chung phần dữ liệu giống nhau giữa rất nhiều object để tiết kiệm bộ nhớ."
hint: "dùng chung dữ liệu để tiết kiệm bộ nhớ"
group: "structural"
order: 21
stage: 3
---

## Vấn đề

Bản đồ game có một triệu cây. Mỗi cây có tọa độ riêng, nhưng tên loài, màu và ảnh texture chỉ có vài kiểu. Nếu mỗi object `Tree` giữ riêng một texture vài trăm KB thì không máy nào chứa nổi.

## Ý tưởng

Tách trạng thái thành hai phần:

- **Intrinsic (nội tại):** giống nhau giữa nhiều object và không đổi, như loài, màu, texture. Phần này được dùng chung.
- **Extrinsic (ngoại tại):** riêng của từng object, như tọa độ. Phần này để ở ngoài và truyền vào khi cần.

Một factory giữ bộ nhớ đệm, đảm bảo mỗi bộ dữ liệu nội tại chỉ được tạo một lần. Vì được dùng chung, flyweight **phải bất biến**.

## Các vai

- **Flyweight:** `TreeType`, chứa trạng thái nội tại.
- **Flyweight Factory:** `TreeTypeFactory`, tạo và dùng lại flyweight.
- **Context:** `Tree`, giữ trạng thái ngoại tại và tham chiếu tới flyweight.

## Ví dụ

```java
// FlyweightDemo.java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class FlyweightDemo {
    public static void main(String[] args) {
        TreeTypeFactory factory = new TreeTypeFactory();
        List<Tree> forest = new ArrayList<>();

        for (int i = 0; i < 1000; i++) {
            TreeType type = i % 2 == 0 ? factory.get("Thông", "xanh đậm") : factory.get("Phong", "đỏ");
            forest.add(new Tree(i, i * 2, type));
        }

        forest.get(0).draw();
        forest.get(1).draw();
        System.out.println("Số cây: " + forest.size());
        System.out.println("Số TreeType: " + factory.size());
    }
}

// Flyweight: bất biến, dùng chung. Thực tế sẽ chứa cả texture nặng
record TreeType(String species, String color) {
    void draw(int x, int y) { // tọa độ được truyền vào từ ngoài
        System.out.println("Vẽ " + species + " màu " + color + " tại (" + x + ", " + y + ")");
    }
}

class TreeTypeFactory {
    private final Map<String, TreeType> cache = new HashMap<>();

    TreeType get(String species, String color) {
        return cache.computeIfAbsent(species + "|" + color, key -> new TreeType(species, color));
    }

    int size() { return cache.size(); }
}

record Tree(int x, int y, TreeType type) {
    void draw() { type.draw(x, y); }
}
```

```text
Vẽ Thông màu xanh đậm tại (0, 0)
Vẽ Phong màu đỏ tại (1, 2)
Số cây: 1000
Số TreeType: 2
```

```typescript
// flyweight-demo.ts

// Flyweight: bất biến, dùng chung. Thực tế sẽ chứa cả texture nặng
class TreeType {
  readonly species: string;
  readonly color: string;

  constructor(species: string, color: string) {
    this.species = species;
    this.color = color;
  }

  // tọa độ được truyền vào từ ngoài
  draw(x: number, y: number): void {
    console.log(`Vẽ ${this.species} màu ${this.color} tại (${x}, ${y})`);
  }
}

class TreeTypeFactory {
  readonly #cache = new Map<string, TreeType>();

  get(species: string, color: string): TreeType {
    // Map so sánh object và mảng theo tham chiếu, nên khóa phải là chuỗi
    const key = `${species}|${color}`;
    let type = this.#cache.get(key);
    if (!type) {
      type = new TreeType(species, color);
      this.#cache.set(key, type);
    }
    return type;
  }

  get size(): number {
    return this.#cache.size;
  }
}

class Tree {
  readonly x: number;
  readonly y: number;
  readonly type: TreeType;

  constructor(x: number, y: number, type: TreeType) {
    this.x = x;
    this.y = y;
    this.type = type;
  }

  draw(): void {
    this.type.draw(this.x, this.y);
  }
}

const factory = new TreeTypeFactory();
const forest: Tree[] = [];

for (let i = 0; i < 1000; i++) {
  const type = i % 2 === 0 ? factory.get('Thông', 'xanh đậm') : factory.get('Phong', 'đỏ');
  forest.push(new Tree(i, i * 2, type));
}

forest[0].draw();
forest[1].draw();
console.log(`Số cây: ${forest.length}`);
console.log(`Số TreeType: ${factory.size}`);
```

```text
Vẽ Thông màu xanh đậm tại (0, 0)
Vẽ Phong màu đỏ tại (1, 2)
Số cây: 1000
Số TreeType: 2
```

```python
# flyweight_demo.py
from dataclasses import dataclass


# Flyweight: bất biến, dùng chung. Thực tế sẽ chứa cả texture nặng
@dataclass(frozen=True)
class TreeType:
    species: str
    color: str

    def draw(self, x: int, y: int) -> None:  # tọa độ được truyền vào từ ngoài
        print(f"Vẽ {self.species} màu {self.color} tại ({x}, {y})")


class TreeTypeFactory:
    def __init__(self) -> None:
        self._cache: dict[tuple[str, str], TreeType] = {}

    def get(self, species: str, color: str) -> TreeType:
        key = (species, color)
        if key not in self._cache:
            self._cache[key] = TreeType(species, color)
        return self._cache[key]

    def __len__(self) -> int:
        return len(self._cache)


@dataclass(frozen=True)
class Tree:
    x: int
    y: int
    type: TreeType

    def draw(self) -> None:
        self.type.draw(self.x, self.y)


factory = TreeTypeFactory()
forest: list[Tree] = []

for i in range(1000):
    tree_type = factory.get("Thông", "xanh đậm") if i % 2 == 0 else factory.get("Phong", "đỏ")
    forest.append(Tree(i, i * 2, tree_type))

forest[0].draw()
forest[1].draw()
print(f"Số cây: {len(forest)}")
print(f"Số TreeType: {len(factory)}")
```

```text
Vẽ Thông màu xanh đậm tại (0, 0)
Vẽ Phong màu đỏ tại (1, 2)
Số cây: 1000
Số TreeType: 2
```

```php
<?php
// flyweight-demo.php
declare(strict_types=1);

// Flyweight: bất biến, dùng chung. Thực tế sẽ chứa cả texture nặng
final readonly class TreeType
{
    public function __construct(
        public string $species,
        public string $color,
    ) {}

    // tọa độ được truyền vào từ ngoài
    public function draw(int $x, int $y): void
    {
        echo "Vẽ {$this->species} màu {$this->color} tại ({$x}, {$y})\n";
    }
}

final class TreeTypeFactory implements Countable
{
    /** @var array<string, TreeType> */
    private array $cache = [];

    public function get(string $species, string $color): TreeType
    {
        return $this->cache["{$species}|{$color}"] ??= new TreeType($species, $color);
    }

    public function count(): int
    {
        return count($this->cache);
    }
}

final readonly class Tree
{
    public function __construct(
        public int $x,
        public int $y,
        public TreeType $type,
    ) {}

    public function draw(): void
    {
        $this->type->draw($this->x, $this->y);
    }
}

$factory = new TreeTypeFactory();
$forest = [];

for ($i = 0; $i < 1000; $i++) {
    $type = $i % 2 === 0 ? $factory->get('Thông', 'xanh đậm') : $factory->get('Phong', 'đỏ');
    $forest[] = new Tree($i, $i * 2, $type);
}

$forest[0]->draw();
$forest[1]->draw();
echo 'Số cây: ', count($forest), "\n";
echo 'Số TreeType: ', count($factory), "\n";
```

```text
Vẽ Thông màu xanh đậm tại (0, 0)
Vẽ Phong màu đỏ tại (1, 2)
Số cây: 1000
Số TreeType: 2
```

:::python

Có thể thay cả `TreeTypeFactory` bằng một hàm có cache:

```python
from functools import lru_cache


@lru_cache(maxsize=None)
def tree_type(species: str, color: str) -> TreeType:
    return TreeType(species, color)
```

Khi có rất nhiều `Tree`, khai báo thêm `__slots__` cũng tiết kiệm đáng kể, vì mỗi object không còn phải mang theo một `dict` riêng.

:::

## Khi nào dùng

Khi có đủ cả ba điều kiện:

- Số lượng object rất lớn.
- Đã đo và thấy bộ nhớ là vấn đề thật.
- Phần lớn dữ liệu trong mỗi object giống nhau và có thể bất biến.

## Khi nào không nên dùng

- Số object ít. Bạn chỉ làm code phức tạp thêm.
- Dữ liệu chung cần sửa theo từng object.
- Số tổ hợp dữ liệu nội tại không có giới hạn. Bộ đệm sẽ phình mãi và gây rò rỉ bộ nhớ.

## Trong thực tế

:::java

- **String pool:** các chuỗi literal giống nhau dùng chung một object.
- **`Integer.valueOf()`:** luôn dùng lại object cho giá trị từ -128 đến 127.

Bộ đệm của `Integer` gây ra một cái bẫy nổi tiếng:

```java
// IntegerCacheDemo.java
class IntegerCacheDemo {
    public static void main(String[] args) {
        Integer a = 127, b = 127;
        Integer c = 1000, d = 1000;
        System.out.println(a == b);      // cùng object trong bộ đệm
        System.out.println(c == d);      // hai object khác nhau
        System.out.println(c.equals(d)); // cách so sánh đúng
    }
}
```

```text
true
false
true
```

`==` trên object so sánh *tham chiếu*. Hãy luôn dùng `equals()` cho kiểu bao như `Integer`, `Long`. Kết quả của `c == d` là `false` với thiết lập mặc định của JVM.

:::

:::typescript

- **`Symbol.for(key)`:** gọi nhiều lần với cùng một khóa luôn trả về cùng một symbol, lấy từ một kho dùng chung.
- **Three.js:** nhiều `Mesh` thường dùng chung một `geometry` và một `material`, mỗi `Mesh` chỉ giữ vị trí riêng. Đây đúng là bài toán rừng cây ở trên.

Chuỗi và số trong JavaScript được so sánh theo giá trị, nên `===` luôn cho kết quả bạn mong đợi dù engine có dùng chung bộ nhớ hay không. Với object thì `===` so sánh *tham chiếu*: hai `TreeType` giống hệt nhau nhưng tạo riêng vẫn là khác nhau. Lấy qua factory thì mới là một.

:::

:::python

- **`sys.intern()`:** đưa chuỗi vào kho dùng chung, có ích khi một chuỗi lặp lại rất nhiều lần.
- **Số nguyên nhỏ:** CPython tạo sẵn các số nguyên nhỏ và dùng lại chúng.

Kho số nguyên nhỏ gây ra một cái bẫy nổi tiếng:

```python
# integer_cache_demo.py
a, b = int("100"), int("100")
c, d = int("100000"), int("100000")
print(a is b)  # cùng object trong kho
print(c is d)  # hai object khác nhau
print(c == d)  # cách so sánh đúng
```

```text
True
False
True
```

`is` so sánh *tham chiếu*, còn `==` so sánh giá trị. Chỉ dùng `is` với những object duy nhất như `None`. Phạm vi số được dùng lại là chi tiết của CPython, đừng viết code dựa vào nó.

:::

:::php

- **Enum:** mỗi case của enum chỉ có đúng một object trong cả chương trình, nên so sánh bằng `===` luôn đúng.
- **Interned string của OPcache:** các chuỗi giống nhau trong mã nguồn được dùng chung giữa mọi tiến trình PHP-FPM.

Với object, `==` so sánh class và giá trị các trường, còn `===` so sánh *tham chiếu*. Hai `TreeType` tạo riêng thì `==` đúng nhưng `===` sai. Lấy qua factory thì cả hai đều đúng.

Lưu ý: với PHP-FPM, bộ đệm trong `TreeTypeFactory` chỉ sống trong một request. Flyweight vì vậy ít gặp ở web PHP thông thường, và có ích hơn trong lệnh CLI hay tiến trình chạy lâu.

:::

## Bài tập

1. Viết trình soạn thảo lưu từng ký tự. Font, cỡ chữ, màu là nội tại, còn vị trí là ngoại tại. In số object `CharStyle` được tạo cho một văn bản dài.
2. Vì sao `TreeType` phải bất biến? Để thấy rõ, hãy sửa `TreeType` để đổi được màu sau khi tạo. Sau đó đổi màu loại cây của cây đầu tiên trong `forest` rồi vẽ cây thứ ba, một cây bạn không hề đụng tới.
