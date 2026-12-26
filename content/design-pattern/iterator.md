---
title: "Iterator"
description: "Duyệt lần lượt các phần tử mà không cần biết chúng được lưu trữ ra sao."
hint: "duyệt tuần tự"
group: "behavioral"
order: 15
stage: 2
---

## Vấn đề

API trả danh sách người dùng theo từng trang. Mỗi nơi cần duyệt hết đều phải tự viết vòng lặp: giữ số trang, gọi trang kế, kiểm tra hết chưa. Rất dễ sai ở trang cuối.

## Ý tưởng

Đưa phần "đang ở đâu, còn nữa không, lấy phần tử kế" vào một object riêng. Bên duyệt chỉ dùng vòng lặp quen thuộc, phần phân trang được giấu đi.

:::java

Trong Java, chỉ cần implement `Iterable` là dùng được vòng lặp `for-each`.

:::

:::typescript

Trong TypeScript, object có method `[Symbol.iterator]()` là dùng được với `for...of`, toán tử `...` và `Array.from()`.

:::

:::python

Trong Python, object có method `__iter__()` là dùng được với vòng `for`, `list()`, `sum()` và mọi chỗ nhận iterable.

:::

:::php

Trong PHP, class implement `IteratorAggregate` hoặc `Iterator` là dùng được với `foreach`.

:::

## Các vai

:::java

- **Iterator:** `java.util.Iterator`, với `hasNext()` và `next()`.
- **Concrete Iterator:** `PageIterator`, nhớ vị trí hiện tại.
- **Aggregate:** `java.lang.Iterable`.
- **Concrete Aggregate:** `PagedUsers`.

:::

:::typescript

- **Iterator:** interface `Iterator` có sẵn, với `next()` trả về `{ done, value }`.
- **Concrete Iterator:** `PageIterator`, nhớ vị trí hiện tại.
- **Aggregate:** interface `Iterable` có sẵn, với `[Symbol.iterator]()`.
- **Concrete Aggregate:** `PagedUsers`.

:::

:::python

- **Iterator:** `collections.abc.Iterator`, với `__next__()`. Hết phần tử thì ném `StopIteration`.
- **Concrete Iterator:** `PageIterator`, nhớ vị trí hiện tại.
- **Aggregate:** `collections.abc.Iterable`, với `__iter__()`.
- **Concrete Aggregate:** `PagedUsers`.

:::

:::php

- **Iterator:** interface `Iterator` có sẵn, với `valid()`, `current()`, `key()`, `next()` và `rewind()`.
- **Concrete Iterator:** `PageIterator`, nhớ vị trí hiện tại.
- **Aggregate:** interface `IteratorAggregate` có sẵn, với `getIterator()`.
- **Concrete Aggregate:** `PagedUsers`.

:::

## Ví dụ

```java
// IteratorDemo.java
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;

class IteratorDemo {
    public static void main(String[] args) {
        for (String user : new PagedUsers(new UserApi())) {
            System.out.println(user);
        }
    }
}

class UserApi {
    private static final List<List<String>> PAGES =
            List.of(List.of("An", "Bình"), List.of("Chi"));

    // Trả danh sách rỗng khi đã hết trang
    List<String> fetchPage(int page) {
        System.out.println("  Tải trang " + page);
        return page < PAGES.size() ? PAGES.get(page) : List.of();
    }
}

class PagedUsers implements Iterable<String> {
    private final UserApi api;

    PagedUsers(UserApi api) { this.api = api; }

    @Override
    public Iterator<String> iterator() { return new PageIterator(api); }
}

class PageIterator implements Iterator<String> {
    private final UserApi api;
    private List<String> current = List.of();
    private int index = 0;
    private int nextPage = 0;
    private boolean finished = false;

    PageIterator(UserApi api) { this.api = api; }

    @Override
    public boolean hasNext() {
        if (index < current.size()) return true;
        if (finished) return false;
        current = api.fetchPage(nextPage++); // chỉ tải khi cần
        index = 0;
        finished = current.isEmpty();
        return !finished;
    }

    @Override
    public String next() {
        if (!hasNext()) throw new NoSuchElementException();
        return current.get(index++);
    }
}
```

```text
  Tải trang 0
An
Bình
  Tải trang 1
Chi
  Tải trang 2
```

```typescript
// iterator-demo.ts
const PAGES: readonly (readonly string[])[] = [['An', 'Bình'], ['Chi']];

class UserApi {
  // Trả mảng rỗng khi đã hết trang
  fetchPage(page: number): readonly string[] {
    console.log(`  Tải trang ${page}`);
    return PAGES[page] ?? [];
  }
}

class PagedUsers implements Iterable<string> {
  readonly #api: UserApi;

  constructor(api: UserApi) {
    this.#api = api;
  }

  [Symbol.iterator](): Iterator<string> {
    return new PageIterator(this.#api);
  }
}

class PageIterator implements Iterator<string> {
  readonly #api: UserApi;
  #current: readonly string[] = [];
  #index = 0;
  #nextPage = 0;
  #finished = false;

  constructor(api: UserApi) {
    this.#api = api;
  }

  next(): IteratorResult<string> {
    if (!this.#finished && this.#index === this.#current.length) {
      this.#current = this.#api.fetchPage(this.#nextPage++); // chỉ tải khi cần
      this.#index = 0;
      this.#finished = this.#current.length === 0;
    }
    if (this.#finished) return { done: true, value: undefined };
    return { done: false, value: this.#current[this.#index++] };
  }
}

for (const user of new PagedUsers(new UserApi())) {
  console.log(user);
}
```

```text
  Tải trang 0
An
Bình
  Tải trang 1
Chi
  Tải trang 2
```

```python
# iterator_demo.py
from __future__ import annotations

from collections.abc import Iterable, Iterator

PAGES = [["An", "Bình"], ["Chi"]]


class UserApi:
    def fetch_page(self, page: int) -> list[str]:
        """Trả danh sách rỗng khi đã hết trang."""
        print(f"  Tải trang {page}")
        return PAGES[page] if page < len(PAGES) else []


class PagedUsers(Iterable[str]):
    def __init__(self, api: UserApi) -> None:
        self._api = api

    def __iter__(self) -> PageIterator:
        return PageIterator(self._api)


class PageIterator(Iterator[str]):
    def __init__(self, api: UserApi) -> None:
        self._api = api
        self._current: list[str] = []
        self._index = 0
        self._next_page = 0
        self._finished = False

    def __next__(self) -> str:
        if not self._finished and self._index == len(self._current):
            self._current = self._api.fetch_page(self._next_page)  # chỉ tải khi cần
            self._next_page += 1
            self._index = 0
            self._finished = not self._current
        if self._finished:
            raise StopIteration
        user = self._current[self._index]
        self._index += 1
        return user


if __name__ == "__main__":
    for user in PagedUsers(UserApi()):
        print(user)
```

```text
  Tải trang 0
An
Bình
  Tải trang 1
Chi
  Tải trang 2
```

```php
<?php
// iterator-demo.php
declare(strict_types=1);

final class UserApi
{
    private const PAGES = [['An', 'Bình'], ['Chi']];

    /** @return string[] mảng rỗng khi đã hết trang */
    public function fetchPage(int $page): array
    {
        echo "  Tải trang {$page}\n";

        return self::PAGES[$page] ?? [];
    }
}

/** @implements IteratorAggregate<int, string> */
final class PagedUsers implements IteratorAggregate
{
    public function __construct(private readonly UserApi $api)
    {
    }

    public function getIterator(): Iterator
    {
        return new PageIterator($this->api);
    }
}

/** @implements Iterator<int, string> */
final class PageIterator implements Iterator
{
    /** @var string[] */
    private array $users = [];
    private int $index = 0;
    private int $nextPage = 0;
    private int $key = 0;

    public function __construct(private readonly UserApi $api)
    {
    }

    // foreach gọi rewind() một lần trước khi bắt đầu
    public function rewind(): void
    {
        $this->nextPage = 0;
        $this->key = 0;
        $this->loadPage();
    }

    public function valid(): bool
    {
        return $this->users !== [];
    }

    public function current(): string
    {
        return $this->users[$this->index];
    }

    public function key(): int
    {
        return $this->key;
    }

    public function next(): void
    {
        $this->key++;
        $this->index++;
        if ($this->index === count($this->users)) {
            $this->loadPage(); // chỉ tải khi cần
        }
    }

    private function loadPage(): void
    {
        $this->users = $this->api->fetchPage($this->nextPage++);
        $this->index = 0;
    }
}

foreach (new PagedUsers(new UserApi()) as $user) {
    echo $user, PHP_EOL;
}
```

```text
  Tải trang 0
An
Bình
  Tải trang 1
Chi
  Tải trang 2
```

:::java

Hai điều cần giữ đúng khi tự viết iterator:

- `hasNext()` gọi nhiều lần liên tiếp không được làm nhảy phần tử.
- `iterator()` trả về object mới mỗi lần, để hai vòng lặp không ảnh hưởng nhau.

:::

:::typescript

Ví dụ trên viết đủ hai class để thấy rõ các vai. Trong code thật, một **generator** làm cùng việc đó mà không cần `PageIterator`:

```typescript
class PagedUsers implements Iterable<string> {
  readonly #api: UserApi;

  constructor(api: UserApi) {
    this.#api = api;
  }

  *[Symbol.iterator]() {
    for (let page = 0; ; page++) {
      const users = this.#api.fetchPage(page);
      if (users.length === 0) return;
      yield* users;
    }
  }
}
```

API thật thường trả về `Promise`. Khi đó dùng `async *[Symbol.asyncIterator]()` và duyệt bằng `for await...of`.

Hai điều cần giữ đúng khi tự viết iterator:

- Sau khi hết, `next()` phải tiếp tục trả về `done: true`.
- `[Symbol.iterator]()` trả về object mới mỗi lần, để hai vòng lặp không ảnh hưởng nhau. Generator tự làm đúng điều này.

:::

:::python

Ví dụ trên viết đủ hai class để thấy rõ các vai. Trong code thật, một **generator** làm cùng việc đó mà không cần `PageIterator`:

```python
class PagedUsers:
    def __init__(self, api):
        self._api = api

    def __iter__(self):
        page = 0
        while users := self._api.fetch_page(page):
            yield from users
            page += 1
```

Hai điều cần giữ đúng khi tự viết iterator:

- Sau khi hết, `__next__()` phải tiếp tục ném `StopIteration`.
- `__iter__()` của `PagedUsers` trả về iterator mới mỗi lần, để hai vòng lặp không ảnh hưởng nhau. Nếu chỉ viết một hàm generator và giữ lại kết quả của nó, bạn duyệt được đúng một lần.

:::

:::php

Ví dụ trên viết đủ hai class để thấy rõ các vai. Trong code thật, một **generator** làm cùng việc đó mà không cần `PageIterator`:

```php
<?php
final class PagedUsers implements IteratorAggregate
{
    public function __construct(private readonly UserApi $api)
    {
    }

    public function getIterator(): Generator
    {
        for ($page = 0; $users = $this->api->fetchPage($page); $page++) {
            foreach ($users as $user) {
                yield $user;
            }
        }
    }
}
```

Viết `yield from $users` thì gọn hơn, nhưng nó giữ khóa của từng mảng, nên khóa sẽ lặp lại ở mỗi trang.

Hai điều cần giữ đúng khi tự viết iterator:

- `valid()` và `current()` gọi nhiều lần liên tiếp không được làm nhảy phần tử.
- `getIterator()` trả về object mới mỗi lần, để hai vòng lặp không ảnh hưởng nhau.

:::

## Khi nào dùng

- Cấu trúc dữ liệu tự viết, hoặc nguồn dữ liệu tải dần: phân trang, file lớn, kết quả truy vấn.
- Cần nhiều cách duyệt trên cùng dữ liệu, ví dụ duyệt cây theo chiều sâu và chiều rộng.

## Khi nào không nên dùng

- Dữ liệu đã nằm trong mảng, danh sách hay tập hợp có sẵn của ngôn ngữ. Chúng duyệt được ngay.

:::java

- Chỉ cần lọc, biến đổi: dùng `Stream`.

:::

:::typescript

- Chỉ cần lọc, biến đổi: dùng `filter()` và `map()` của mảng.

:::

:::python

- Chỉ cần lọc, biến đổi: dùng list comprehension hoặc generator expression.

:::

:::php

- Chỉ cần lọc, biến đổi: dùng `array_filter()` và `array_map()`.

:::

## Trong thực tế

:::java

- Mọi `Collection` của Java. Vòng lặp `for-each` trên `Iterable` được biên dịch thành lời gọi iterator.
- `Scanner` implement `Iterator<String>`.
- Sửa `ArrayList` trong lúc duyệt bằng `for-each` thường gây `ConcurrentModificationException`. Hãy dùng `Iterator.remove()` hoặc `removeIf()`.

:::

:::typescript

- `Array`, `Map`, `Set` và `string` đều là `Iterable`, nên dùng chung được `for...of` và toán tử `...`.
- Stream đọc file của Node.js duyệt được bằng `for await...of`, mỗi lần nhận một đoạn thay vì nạp cả file.
- Xóa phần tử của mảng trong lúc `for...of` không báo lỗi nhưng dễ bỏ sót phần tử. Hãy dùng `filter()` để tạo mảng mới.

:::

:::python

- `for line in file` đọc file từng dòng, không nạp cả file vào bộ nhớ.
- Module `itertools` ghép và cắt các iterator, ví dụ `islice()` lấy vài phần tử đầu của một chuỗi vô hạn.
- Thêm hoặc xóa khóa của `dict` trong lúc duyệt gây `RuntimeError`. Với `list` thì không báo lỗi nhưng dễ bỏ sót phần tử. Hãy tạo danh sách mới bằng comprehension.

:::

:::php

- **SPL** có sẵn nhiều iterator: `SplFileObject` đọc file từng dòng, `DirectoryIterator` duyệt thư mục, `LimitIterator` chỉ lấy một đoạn.
- **Laravel:** `LazyCollection` dựa trên generator, và `cursor()` của Eloquent trả về một `LazyCollection` để xử lý nhiều bản ghi mà không tạo hết model cùng lúc.

:::

## Bài tập

:::java

1. Viết `Range` implement `Iterable<Integer>` để chạy được `for (int i : new Range(1, 5))`.

:::

:::typescript

1. Viết `Range` implement `Iterable<number>` để chạy được `for (const i of new Range(1, 5))`. Làm hai bản: một bản có class iterator riêng, một bản dùng generator.

:::

:::python

1. Viết class `Range` để chạy được `for i in Range(1, 5)` mà không dùng `range()`. Làm hai bản: một bản có class iterator riêng, một bản dùng generator.

:::

:::php

1. Viết class `Range` để chạy được `foreach (new Range(1, 5) as $i)` mà không dùng `range()`. Làm hai bản: một bản có class iterator riêng, một bản dùng generator.

:::

2. Viết iterator duyệt cây ở bài [Composite](/design-pattern/composite) theo chiều sâu, dùng một ngăn xếp thay cho đệ quy. Bạn cần thêm method `children()` vào `Folder`; hãy trả về danh sách chỉ đọc để bên ngoài không sửa được cây.
