---
title: "Chain of Responsibility"
description: "Cho yêu cầu đi qua một chuỗi bộ xử lý, mỗi bộ quyết định xử lý, chặn lại hay chuyển tiếp."
hint: "chuỗi xử lý"
group: "behavioral"
order: 14
stage: 2
---

## Vấn đề

Trước khi xử lý một request, bạn phải kiểm tra đăng nhập, giới hạn số lần gọi, rồi mới chạy nghiệp vụ. Nhồi hết vào một method thì khó thêm, bớt, đổi thứ tự, và không dùng lại được cho API khác.

## Ý tưởng

Mỗi bước kiểm tra là một class, giữ tham chiếu tới bước kế tiếp. Làm xong phần mình, nó chuyển tiếp hoặc dừng lại.

Có hai biến thể:

- **Chỉ một bộ xử lý nhận việc:** ví dụ đơn xin nghỉ được chuyển lên đến người đủ quyền duyệt.
- **Đường ống:** mọi bộ xử lý đều chạy, trừ khi có một bộ chặn lại. Filter của web hoạt động theo kiểu này.

## Các vai

- **Handler:** abstract class `Handler`, giữ `next`.
- **Concrete Handler:** `AuthHandler`, `RateLimitHandler`, `BusinessHandler`.
- **Client:** nơi ghép chuỗi và gửi request.

## Ví dụ

```java
// ChainDemo.java
import java.util.HashMap;
import java.util.Map;

class ChainDemo {
    public static void main(String[] args) {
        Handler chain = new AuthHandler(new RateLimitHandler(2, new BusinessHandler()));

        System.out.println(chain.handle(new Request("", "/orders")));
        System.out.println(chain.handle(new Request("an", "/orders")));
        System.out.println(chain.handle(new Request("an", "/profile")));
        System.out.println(chain.handle(new Request("an", "/orders")));
    }
}

record Request(String user, String path) {}

abstract class Handler {
    private final Handler next;

    Handler(Handler next) { this.next = next; }

    abstract String handle(Request request);

    protected String passOn(Request request) {
        if (next == null) return "404 Không có bộ xử lý";
        return next.handle(request);
    }
}

class AuthHandler extends Handler {
    AuthHandler(Handler next) { super(next); }

    @Override
    String handle(Request request) {
        if (request.user().isBlank()) return "401 Chưa đăng nhập"; // chặn lại
        return passOn(request);
    }
}

class RateLimitHandler extends Handler {
    private final int limit;
    private final Map<String, Integer> counts = new HashMap<>();

    RateLimitHandler(int limit, Handler next) {
        super(next);
        this.limit = limit;
    }

    @Override
    String handle(Request request) {
        int count = counts.merge(request.user(), 1, Integer::sum);
        if (count > limit) return "429 Gọi quá nhiều";
        return passOn(request);
    }
}

class BusinessHandler extends Handler {
    BusinessHandler() { super(null); }

    @Override
    String handle(Request request) { return "200 " + request.user() + " xem " + request.path(); }
}
```

```text
401 Chưa đăng nhập
200 an xem /orders
200 an xem /profile
429 Gọi quá nhiều
```

```typescript
// chain-demo.ts
interface ApiRequest {
  readonly user: string;
  readonly path: string;
}

abstract class Handler {
  readonly #next: Handler | undefined;

  constructor(next?: Handler) {
    this.#next = next;
  }

  abstract handle(request: ApiRequest): string;

  protected passOn(request: ApiRequest): string {
    return this.#next?.handle(request) ?? '404 Không có bộ xử lý';
  }
}

class AuthHandler extends Handler {
  override handle(request: ApiRequest): string {
    if (request.user.trim() === '') return '401 Chưa đăng nhập'; // chặn lại
    return this.passOn(request);
  }
}

class RateLimitHandler extends Handler {
  readonly #limit: number;
  readonly #counts = new Map<string, number>();

  constructor(limit: number, next: Handler) {
    super(next);
    this.#limit = limit;
  }

  override handle(request: ApiRequest): string {
    const count = (this.#counts.get(request.user) ?? 0) + 1;
    this.#counts.set(request.user, count);
    if (count > this.#limit) return '429 Gọi quá nhiều';
    return this.passOn(request);
  }
}

class BusinessHandler extends Handler {
  override handle(request: ApiRequest): string {
    return `200 ${request.user} xem ${request.path}`;
  }
}

const chain = new AuthHandler(new RateLimitHandler(2, new BusinessHandler()));

console.log(chain.handle({ user: '', path: '/orders' }));
console.log(chain.handle({ user: 'an', path: '/orders' }));
console.log(chain.handle({ user: 'an', path: '/profile' }));
console.log(chain.handle({ user: 'an', path: '/orders' }));
```

```text
401 Chưa đăng nhập
200 an xem /orders
200 an xem /profile
429 Gọi quá nhiều
```

```python
# chain_demo.py
from __future__ import annotations

from abc import ABC, abstractmethod
from collections import Counter
from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class Request:
    user: str
    path: str


class Handler(ABC):
    def __init__(self, next_handler: Optional[Handler] = None) -> None:
        self._next = next_handler

    @abstractmethod
    def handle(self, request: Request) -> str: ...

    def pass_on(self, request: Request) -> str:
        if self._next is None:
            return "404 Không có bộ xử lý"
        return self._next.handle(request)


class AuthHandler(Handler):
    def handle(self, request: Request) -> str:
        if not request.user.strip():
            return "401 Chưa đăng nhập"  # chặn lại
        return self.pass_on(request)


class RateLimitHandler(Handler):
    def __init__(self, limit: int, next_handler: Handler) -> None:
        super().__init__(next_handler)
        self._limit = limit
        self._counts: Counter[str] = Counter()

    def handle(self, request: Request) -> str:
        self._counts[request.user] += 1
        if self._counts[request.user] > self._limit:
            return "429 Gọi quá nhiều"
        return self.pass_on(request)


class BusinessHandler(Handler):
    def handle(self, request: Request) -> str:
        return f"200 {request.user} xem {request.path}"


if __name__ == "__main__":
    chain = AuthHandler(RateLimitHandler(2, BusinessHandler()))

    print(chain.handle(Request("", "/orders")))
    print(chain.handle(Request("an", "/orders")))
    print(chain.handle(Request("an", "/profile")))
    print(chain.handle(Request("an", "/orders")))
```

```text
401 Chưa đăng nhập
200 an xem /orders
200 an xem /profile
429 Gọi quá nhiều
```

```php
<?php
// chain-demo.php
declare(strict_types=1);

final readonly class Request
{
    public function __construct(public string $user, public string $path)
    {
    }
}

abstract class Handler
{
    public function __construct(private readonly ?Handler $next = null)
    {
    }

    abstract public function handle(Request $request): string;

    protected function passOn(Request $request): string
    {
        return $this->next?->handle($request) ?? '404 Không có bộ xử lý';
    }
}

final class AuthHandler extends Handler
{
    public function handle(Request $request): string
    {
        if (trim($request->user) === '') {
            return '401 Chưa đăng nhập'; // chặn lại
        }

        return $this->passOn($request);
    }
}

final class RateLimitHandler extends Handler
{
    /** @var array<string, int> */
    private array $counts = [];

    public function __construct(private readonly int $limit, Handler $next)
    {
        parent::__construct($next);
    }

    public function handle(Request $request): string
    {
        $count = ($this->counts[$request->user] ?? 0) + 1;
        $this->counts[$request->user] = $count;

        return $count > $this->limit ? '429 Gọi quá nhiều' : $this->passOn($request);
    }
}

final class BusinessHandler extends Handler
{
    public function handle(Request $request): string
    {
        return "200 {$request->user} xem {$request->path}";
    }
}

$chain = new AuthHandler(new RateLimitHandler(2, new BusinessHandler()));

echo $chain->handle(new Request('', '/orders')), PHP_EOL;
echo $chain->handle(new Request('an', '/orders')), PHP_EOL;
echo $chain->handle(new Request('an', '/profile')), PHP_EOL;
echo $chain->handle(new Request('an', '/orders')), PHP_EOL;
```

```text
401 Chưa đăng nhập
200 an xem /orders
200 an xem /profile
429 Gọi quá nhiều
```

Thứ tự rất quan trọng. Nếu đặt `RateLimitHandler` trước `AuthHandler`, mọi request chưa đăng nhập sẽ bị đếm chung dưới một tên rỗng.

:::typescript

Trong TypeScript, chuỗi này thường được viết bằng hàm và gọi là *middleware*. Mỗi hàm nhận bước kế tiếp rồi trả về một bước mới:

```typescript
type Handle = (request: ApiRequest) => string;

const auth = (next: Handle): Handle => (request) =>
  request.user.trim() === '' ? '401 Chưa đăng nhập' : next(request);

const business: Handle = (request) => `200 ${request.user} xem ${request.path}`;

const handle = auth(business);
```

Nên dùng class khi bộ xử lý có nhiều cấu hình hoặc trạng thái riêng.

:::

:::python

Trong Python, chuỗi này thường được viết bằng hàm và gọi là *middleware*. Mỗi hàm nhận bước kế tiếp rồi trả về một bước mới:

```python
def auth(next_step):
    def handle(request):
        if not request.user.strip():
            return "401 Chưa đăng nhập"
        return next_step(request)

    return handle


def business(request):
    return f"200 {request.user} xem {request.path}"


handle = auth(business)
```

Nên dùng class khi bộ xử lý có nhiều cấu hình hoặc trạng thái riêng.

:::

:::php

Trong ứng dụng web PHP, mỗi bước thường được gọi là *middleware*. Bước kế tiếp được truyền vào lúc gọi thay vì lúc tạo object, nên cùng một middleware dùng lại được ở nhiều chuỗi:

```php
<?php
final class AuthMiddleware
{
    public function handle(Request $request, Closure $next): string
    {
        return trim($request->user) === '' ? '401 Chưa đăng nhập' : $next($request);
    }
}
```

:::

## Khi nào dùng

- Nhiều bước kiểm tra độc lập, cần thêm bớt hoặc đổi thứ tự.
- Bên gửi không cần biết ai sẽ xử lý yêu cầu.

## Khi nào không nên dùng

- Các bước cố định và ít: gọi lần lượt vài method dễ đọc hơn.
- Cần chắc chắn yêu cầu được xử lý nhưng chuỗi có thể đi hết mà không ai nhận. Khi đó phải có bộ xử lý mặc định ở cuối.

## Trong thực tế

:::java

- `Filter` của Servlet: gọi `chain.doFilter()` để chuyển tiếp, không gọi thì chặn lại.
- Spring Security xử lý bảo mật bằng một chuỗi filter.
- `java.util.logging.Logger` chuyển log lên logger cha.

:::

:::typescript

- **Middleware của Express:** gọi `next()` để chuyển tiếp. Không gọi thì chuỗi dừng ở đó, và middleware phải tự gửi phản hồi.
- **Sự kiện DOM:** một cú bấm chuột nổi từ phần tử con lên cha. Gọi `stopPropagation()` để dừng lại.

:::

:::python

- **Middleware của Django:** gọi `get_response(request)` để chuyển tiếp, hoặc trả về response ngay để chặn lại.
- **`logging`:** logger chuyển bản ghi lên các logger cha, trừ khi đặt `propagate = False`.

:::

:::php

- **PSR-15:** middleware có method `process($request, $handler)`. Gọi `$handler->handle($request)` để chuyển tiếp, hoặc trả về response ngay để chặn lại.
- **Middleware của Laravel:** gọi `$next($request)` để chuyển tiếp.

:::

## Bài tập

1. Duyệt chi phí: trưởng nhóm duyệt đến 5 triệu, trưởng phòng đến 50 triệu, giám đốc duyệt phần còn lại.
2. Thêm `LoggingHandler` in cả request và kết quả trả về. Nên đặt nó ở đâu trong chuỗi?
