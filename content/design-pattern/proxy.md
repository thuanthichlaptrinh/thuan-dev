---
title: "Proxy"
description: "Đặt một object đại diện có cùng interface trước object thật, để kiểm soát việc truy cập."
hint: "kiểm soát truy cập"
group: "structural"
order: 12
stage: 2
---

## Vấn đề

`ProductService` đọc dữ liệu chậm. Bạn muốn thêm cache nhưng không muốn trộn code cache vào logic nghiệp vụ, cũng không muốn sửa các nơi đang gọi.

## Ý tưởng

Viết một class cùng implement `ProductService`, giữ object thật bên trong. Nó quyết định có gọi object thật hay không. Vì cùng interface nên bên gọi không nhận ra sự khác biệt.

Các loại proxy hay gặp:

- **Caching proxy:** trả kết quả đã lưu.
- **Protection proxy:** kiểm tra quyền trước khi cho gọi.
- **Virtual proxy:** trì hoãn tạo object nặng đến khi cần.
- **Remote proxy:** đại diện cho object ở máy khác.

## Các vai

- **Subject:** interface `ProductService`.
- **Real Subject:** `DatabaseProductService`.
- **Proxy:** `CachingProductProxy`.

## Ví dụ

```java
// ProxyDemo.java
import java.util.HashMap;
import java.util.Map;

class ProxyDemo {
    public static void main(String[] args) {
        ProductService service = new CachingProductProxy(new DatabaseProductService());
        System.out.println(service.findName(1));
        System.out.println(service.findName(1)); // lần hai lấy từ cache
        System.out.println(service.findName(2));
    }
}

interface ProductService {
    String findName(int id);
}

class DatabaseProductService implements ProductService {
    public String findName(int id) {
        System.out.println("  Truy vấn database, id=" + id);
        return "Sản phẩm " + id;
    }
}

class CachingProductProxy implements ProductService {
    private final ProductService target;
    private final Map<Integer, String> cache = new HashMap<>();

    CachingProductProxy(ProductService target) { this.target = target; }

    public String findName(int id) { return cache.computeIfAbsent(id, target::findName); }
}
```

```text
  Truy vấn database, id=1
Sản phẩm 1
Sản phẩm 1
  Truy vấn database, id=2
Sản phẩm 2
```

```typescript
// proxy-demo.ts

interface ProductService {
  findName(id: number): string;
}

class DatabaseProductService implements ProductService {
  findName(id: number): string {
    console.log(`  Truy vấn database, id=${id}`);
    return `Sản phẩm ${id}`;
  }
}

class CachingProductProxy implements ProductService {
  readonly #target: ProductService;
  readonly #cache = new Map<number, string>();

  constructor(target: ProductService) {
    this.#target = target;
  }

  findName(id: number): string {
    let name = this.#cache.get(id);
    if (name === undefined) {
      name = this.#target.findName(id);
      this.#cache.set(id, name);
    }
    return name;
  }
}

const service: ProductService = new CachingProductProxy(new DatabaseProductService());
console.log(service.findName(1));
console.log(service.findName(1)); // lần hai lấy từ cache
console.log(service.findName(2));
```

```text
  Truy vấn database, id=1
Sản phẩm 1
Sản phẩm 1
  Truy vấn database, id=2
Sản phẩm 2
```

```python
# proxy_demo.py
from typing import Protocol


class ProductService(Protocol):
    def find_name(self, product_id: int) -> str: ...


class DatabaseProductService(ProductService):
    def find_name(self, product_id: int) -> str:
        print(f"  Truy vấn database, id={product_id}")
        return f"Sản phẩm {product_id}"


class CachingProductProxy(ProductService):
    def __init__(self, target: ProductService) -> None:
        self._target = target
        self._cache: dict[int, str] = {}

    def find_name(self, product_id: int) -> str:
        if product_id not in self._cache:
            self._cache[product_id] = self._target.find_name(product_id)
        return self._cache[product_id]


if __name__ == "__main__":
    service: ProductService = CachingProductProxy(DatabaseProductService())
    print(service.find_name(1))
    print(service.find_name(1))  # lần hai lấy từ cache
    print(service.find_name(2))
```

```text
  Truy vấn database, id=1
Sản phẩm 1
Sản phẩm 1
  Truy vấn database, id=2
Sản phẩm 2
```

```php
<?php
// proxy-demo.php
declare(strict_types=1);

interface ProductService
{
    public function findName(int $id): string;
}

final class DatabaseProductService implements ProductService
{
    public function findName(int $id): string
    {
        echo "  Truy vấn database, id={$id}\n";
        return "Sản phẩm {$id}";
    }
}

final class CachingProductProxy implements ProductService
{
    /** @var array<int, string> */
    private array $cache = [];

    public function __construct(private readonly ProductService $target)
    {
    }

    public function findName(int $id): string
    {
        return $this->cache[$id] ??= $this->target->findName($id);
    }
}

$service = new CachingProductProxy(new DatabaseProductService());
echo $service->findName(1), "\n";
echo $service->findName(1), "\n"; // lần hai lấy từ cache
echo $service->findName(2), "\n";
```

```text
  Truy vấn database, id=1
Sản phẩm 1
Sản phẩm 1
  Truy vấn database, id=2
Sản phẩm 2
```

:::typescript

Code thật thường là `async`. Khi đó hãy cache chính `Promise`, để hai lời gọi đến cùng lúc không truy vấn hai lần. Nếu truy vấn lỗi thì nhớ xóa nó khỏi cache.

:::

:::python

Nếu chỉ cần cache cho một hàm, decorator `functools.lru_cache` đã đủ, không cần viết class.

:::

:::php

Với PHP-FPM, mảng `$cache` chỉ sống trong một request. Muốn giữ giữa các request thì lưu vào nơi khác, ví dụ Redis hoặc APCu.

:::

**Dynamic proxy.** Nếu muốn ghi log cho 50 interface thì không cần viết 50 class. Có thể viết một proxy chung, để mọi lời gọi đều đi qua một chỗ.

:::java

JDK tạo được proxy lúc chạy, mọi lời gọi đều đi qua một `InvocationHandler`:

:::

:::typescript

JavaScript có sẵn object `Proxy`. Hàm `get` được gọi mỗi khi có người đọc một thuộc tính, kể cả method:

:::

:::python

Python gọi `__getattr__` khi không tìm thấy thuộc tính trên object, nên chỉ cần chuyển tiếp ở đó:

:::

:::php

PHP gọi `__call` khi method không tồn tại trên object, nên chỉ cần chuyển tiếp ở đó:

:::

```java
// DynamicProxyDemo.java
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;

class DynamicProxyDemo {
    public static void main(String[] args) {
        Greeter greeter = withLogging(Greeter.class, name -> "Chào " + name);
        System.out.println(greeter.greet("An"));
    }

    static <T> T withLogging(Class<T> type, T target) {
        InvocationHandler handler = (proxy, method, args) -> {
            System.out.println("Trước " + method.getName());
            try {
                Object result = method.invoke(target, args);
                System.out.println("Sau " + method.getName());
                return result;
            } catch (InvocationTargetException e) {
                throw e.getCause(); // trả lại đúng exception gốc
            }
        };
        return type.cast(Proxy.newProxyInstance(
                type.getClassLoader(), new Class<?>[] {type}, handler));
    }
}

interface Greeter {
    String greet(String name);
}
```

```text
Trước greet
Sau greet
Chào An
```

```typescript
// dynamic-proxy-demo.ts

interface Greeter {
  greet(name: string): string;
}

function withLogging<T extends object>(target: T): T {
  return new Proxy(target, {
    get(object, key) {
      const value = Reflect.get(object, key);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => {
        console.log(`Trước ${String(key)}`);
        const result = value.apply(object, args);
        console.log(`Sau ${String(key)}`);
        return result;
      };
    },
  });
}

const greeter = withLogging<Greeter>({ greet: (name) => `Chào ${name}` });
console.log(greeter.greet('An'));
```

```text
Trước greet
Sau greet
Chào An
```

```python
# dynamic_proxy_demo.py
from functools import wraps


class LoggingProxy:
    def __init__(self, target):
        self._target = target

    def __getattr__(self, name):
        value = getattr(self._target, name)
        if not callable(value):
            return value

        @wraps(value)
        def call(*args, **kwargs):
            print(f"Trước {name}")
            result = value(*args, **kwargs)
            print(f"Sau {name}")
            return result

        return call


class Greeter:
    def greet(self, name: str) -> str:
        return f"Chào {name}"


if __name__ == "__main__":
    greeter = LoggingProxy(Greeter())
    print(greeter.greet("An"))
```

```text
Trước greet
Sau greet
Chào An
```

```php
<?php
// dynamic-proxy-demo.php
declare(strict_types=1);

final class LoggingProxy
{
    public function __construct(private readonly object $target)
    {
    }

    public function __call(string $name, array $arguments): mixed
    {
        echo "Trước {$name}\n";
        $result = $this->target->{$name}(...$arguments);
        echo "Sau {$name}\n";
        return $result;
    }
}

final class Greeter
{
    public function greet(string $name): string
    {
        return "Chào {$name}";
    }
}

$greeter = new LoggingProxy(new Greeter());
echo $greeter->greet('An'), "\n";
```

```text
Trước greet
Sau greet
Chào An
```

:::python

Các method đặc biệt như `__len__` hay `__iter__` không đi qua `__getattr__`, nên `len(greeter)` sẽ không được chuyển tiếp. Cần chúng thì phải viết thêm trong proxy.

:::

:::php

`LoggingProxy` không implement interface của object thật, nên không truyền được vào tham số khai báo kiểu `ProductService`. Cần giữ đúng kiểu thì viết class proxy riêng như ví dụ đầu, hoặc dùng thư viện sinh code.

:::

**So với Decorator và Adapter:** cả ba đều bọc một object khác.

| | Interface | Mục đích |
|---|---|---|
| Adapter | Đổi sang interface khác | Làm cho khớp |
| Decorator | Giữ nguyên | Thêm tính năng, thường xếp chồng nhiều lớp |
| Proxy | Giữ nguyên | Kiểm soát truy cập, có thể không gọi object thật |

Code của Decorator và Proxy có thể **giống hệt nhau**, nên đừng cố phân biệt bằng cấu trúc. Hãy hỏi mục đích: lớp bọc để *thêm tính năng* cho kết quả, hay để *quyết định có và khi nào chạm tới object thật*?

Cache nằm ngay ranh giới. Ở đây nó được gọi là Proxy vì quyết định có truy vấn database hay không. Nếu bạn xem nó là một lớp tính năng xếp chồng cùng log và retry, gọi là Decorator cũng không sai.

## Khi nào dùng

- Cần thêm cache, phân quyền, log, lazy loading mà không sửa class gốc.
- Cần đại diện cho một thứ ở xa hoặc tốn kém khi khởi tạo.

## Khi nào không nên dùng

- Class gốc là của bạn, và việc cần thêm chính là nghiệp vụ của nó. Viết thẳng vào đó.
- Độ trễ hoặc hành vi ẩn làm người đọc bối rối, ví dụ một getter đơn giản lại âm thầm gọi mạng.

## Trong thực tế

:::java

- Spring AOP dùng proxy cho `@Transactional`, `@Cacheable`, `@Async`.
- Hibernate dùng proxy cho quan hệ lazy: dữ liệu chỉ được nạp khi bạn truy cập.

**Bẫy tự gọi trong Spring.** Ở chế độ proxy mặc định, giao dịch chỉ được mở khi lời gọi đi *qua proxy*. Gọi method trong cùng class là gọi thẳng `this`, nên annotation của method được gọi bị bỏ qua:

```text
@Service
class OrderService {
    void importAll(List<Order> orders) {
        orders.forEach(this::saveOne);   // gọi qua this, bỏ qua proxy
    }

    @Transactional
    public void saveOne(Order order) { ... }   // annotation này bị bỏ qua
}
```

"Bị bỏ qua" không có nghĩa là chắc chắn không có transaction:

- `importAll` không chạy trong transaction nào: `saveOne` cũng không có transaction.
- `importAll` đang chạy trong một transaction: `saveOne` chạy chung transaction đó. Các thiết lập riêng của `saveOne`, như `REQUIRES_NEW`, không có hiệu lực.

Cách xử lý thường gặp: chuyển `saveOne` sang một bean khác, hoặc dùng `TransactionTemplate`.

:::

:::typescript

- Vue 3: `reactive()` trả về một `Proxy` để biết thuộc tính nào được đọc và khi nào giá trị thay đổi.
- Immer: bạn sửa trên bản nháp là một `Proxy`, thư viện ghi lại thay đổi rồi tạo ra object mới.

**Bẫy tự gọi.** Proxy chỉ thấy lời gọi đi *qua nó*. Trong `withLogging` ở trên, method của object thật gọi method khác qua `this` là gọi thẳng, nên lời gọi bên trong không được ghi log.

:::

:::python

- `request.user` của Django là một `SimpleLazyObject`: người dùng chỉ được nạp khi bạn truy cập.
- `xmlrpc.client.ServerProxy`: gọi method trên object này là gọi hàm ở máy chủ khác.
- `weakref.proxy()`: dùng như object gốc nhưng không giữ object đó sống.

**Bẫy tự gọi.** Proxy chỉ thấy lời gọi đi *qua nó*. Với `LoggingProxy` ở trên, method của object thật gọi method khác qua `self` là gọi thẳng, nên lời gọi bên trong không được ghi log.

:::

:::php

- Doctrine ORM dùng proxy cho quan hệ lazy: dữ liệu chỉ được nạp khi bạn truy cập.
- PHP 8.4 có sẵn lazy object: `ReflectionClass::newLazyProxy()` tạo một object chỉ khởi tạo bản thật khi cần.
- Facade của Laravel như `Cache::get()` chuyển tiếp lời gọi tĩnh qua `__callStatic` tới object trong container, cùng ý tưởng với `__call` ở trên.

**Bẫy tự gọi.** Proxy chỉ thấy lời gọi đi *qua nó*. Với `LoggingProxy` ở trên, method của object thật gọi method khác qua `$this` là gọi thẳng, nên lời gọi bên trong không được ghi log.

:::

## Bài tập

1. Viết `DocumentService` với `read()` và `delete()`. Tạo protection proxy chỉ cho `ADMIN` gọi `delete()`.
2. Dùng dynamic proxy để đo thời gian chạy của mọi method của một object.
