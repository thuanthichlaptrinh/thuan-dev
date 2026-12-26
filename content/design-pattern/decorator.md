---
title: "Decorator"
description: "Bọc một object bằng object khác có cùng interface để thêm tính năng mà không sửa class gốc."
hint: "bọc thêm tính năng"
group: "structural"
order: 5
stage: 1
---

## Vấn đề

Bạn có class gửi tin nhắn. Giờ có nơi cần ghi log, có nơi cần tự thử lại khi lỗi, có nơi cần cả hai. Dùng kế thừa thì phải tạo `LoggingSender`, `RetrySender`, `LoggingRetrySender`... Thêm một tính năng nữa là số tổ hợp lại nhân lên.

## Ý tưởng

Mỗi tính năng là một lớp vỏ. Vỏ implement cùng interface với object bên trong, làm thêm việc của mình trước hoặc sau, rồi chuyển lời gọi vào trong. Vì cùng interface nên vỏ có thể bọc vỏ khác.

## Các vai

- **Component** (interface chung): `MessageSender`
- **Concrete Component** (object gốc): `SmsSender`
- **Decorator** (vỏ cơ sở, giữ object bên trong): `SenderDecorator`
- **Concrete Decorator:** `LoggingSender`, `RetrySender`

## Ví dụ

`SmsSender` ở đây được cố ý viết để lần gửi đầu tiên luôn lỗi, nhờ đó thấy được `RetrySender` hoạt động.

```java
// DecoratorDemo.java
class DecoratorDemo {
    public static void main(String[] args) {
        System.out.println("-- Log nằm ngoài");
        MessageSender logOutside = new LoggingSender(new RetrySender(new SmsSender(), 3));
        logOutside.send("Xin chào");

        System.out.println("-- Retry nằm ngoài");
        MessageSender retryOutside = new RetrySender(new LoggingSender(new SmsSender()), 3);
        retryOutside.send("Xin chào");
    }
}

interface MessageSender {
    void send(String message);
}

class SmsSender implements MessageSender {
    private boolean firstCall = true;

    public void send(String message) {
        if (firstCall) {
            firstCall = false;
            throw new IllegalStateException("Mạng lỗi");
        }
        System.out.println("SMS: " + message);
    }
}

abstract class SenderDecorator implements MessageSender {
    protected final MessageSender inner;

    protected SenderDecorator(MessageSender inner) { this.inner = inner; }
}

class LoggingSender extends SenderDecorator {
    LoggingSender(MessageSender inner) { super(inner); }

    public void send(String message) {
        System.out.println("[log] bắt đầu gửi");
        inner.send(message);
        System.out.println("[log] gửi xong");
    }
}

class RetrySender extends SenderDecorator {
    private final int maxAttempts;

    RetrySender(MessageSender inner, int maxAttempts) {
        super(inner);
        if (maxAttempts < 1) throw new IllegalArgumentException("maxAttempts phải >= 1");
        this.maxAttempts = maxAttempts;
    }

    public void send(String message) {
        for (int attempt = 1; ; attempt++) {
            try {
                inner.send(message);
                return;
            } catch (IllegalStateException e) {
                if (attempt == maxAttempts) throw e;
                System.out.println("[retry] lần " + attempt + " lỗi: " + e.getMessage());
            }
        }
    }
}
```

```text
-- Log nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
SMS: Xin chào
[log] gửi xong
-- Retry nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
[log] bắt đầu gửi
SMS: Xin chào
[log] gửi xong
```

```typescript
// decorator-demo.ts
interface MessageSender {
  send(message: string): void;
}

class SmsSender implements MessageSender {
  #firstCall = true;

  send(message: string): void {
    if (this.#firstCall) {
      this.#firstCall = false;
      throw new Error('Mạng lỗi');
    }
    console.log(`SMS: ${message}`);
  }
}

abstract class SenderDecorator implements MessageSender {
  protected readonly inner: MessageSender;

  constructor(inner: MessageSender) {
    this.inner = inner;
  }

  abstract send(message: string): void;
}

class LoggingSender extends SenderDecorator {
  send(message: string): void {
    console.log('[log] bắt đầu gửi');
    this.inner.send(message);
    console.log('[log] gửi xong');
  }
}

class RetrySender extends SenderDecorator {
  readonly #maxAttempts: number;

  constructor(inner: MessageSender, maxAttempts: number) {
    super(inner);
    if (maxAttempts < 1) throw new RangeError('maxAttempts phải >= 1');
    this.#maxAttempts = maxAttempts;
  }

  send(message: string): void {
    for (let attempt = 1; ; attempt++) {
      try {
        this.inner.send(message);
        return;
      } catch (error) {
        if (attempt === this.#maxAttempts) throw error;
        console.log(`[retry] lần ${attempt} lỗi: ${(error as Error).message}`);
      }
    }
  }
}

console.log('-- Log nằm ngoài');
const logOutside = new LoggingSender(new RetrySender(new SmsSender(), 3));
logOutside.send('Xin chào');

console.log('-- Retry nằm ngoài');
const retryOutside = new RetrySender(new LoggingSender(new SmsSender()), 3);
retryOutside.send('Xin chào');
```

```text
-- Log nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
SMS: Xin chào
[log] gửi xong
-- Retry nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
[log] bắt đầu gửi
SMS: Xin chào
[log] gửi xong
```

```python
# decorator_demo.py
from abc import ABC, abstractmethod
from typing import Protocol


class MessageSender(Protocol):
    def send(self, message: str) -> None: ...


class SmsSender:
    def __init__(self) -> None:
        self._first_call = True

    def send(self, message: str) -> None:
        if self._first_call:
            self._first_call = False
            raise ConnectionError("Mạng lỗi")
        print(f"SMS: {message}")


class SenderDecorator(ABC):
    def __init__(self, inner: MessageSender) -> None:
        self._inner = inner

    @abstractmethod
    def send(self, message: str) -> None: ...


class LoggingSender(SenderDecorator):
    def send(self, message: str) -> None:
        print("[log] bắt đầu gửi")
        self._inner.send(message)
        print("[log] gửi xong")


class RetrySender(SenderDecorator):
    def __init__(self, inner: MessageSender, max_attempts: int) -> None:
        super().__init__(inner)
        if max_attempts < 1:
            raise ValueError("max_attempts phải >= 1")
        self._max_attempts = max_attempts

    def send(self, message: str) -> None:
        for attempt in range(1, self._max_attempts + 1):
            try:
                return self._inner.send(message)
            except ConnectionError as error:
                if attempt == self._max_attempts:
                    raise
                print(f"[retry] lần {attempt} lỗi: {error}")


if __name__ == "__main__":
    print("-- Log nằm ngoài")
    log_outside = LoggingSender(RetrySender(SmsSender(), 3))
    log_outside.send("Xin chào")

    print("-- Retry nằm ngoài")
    retry_outside = RetrySender(LoggingSender(SmsSender()), 3)
    retry_outside.send("Xin chào")
```

```text
-- Log nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
SMS: Xin chào
[log] gửi xong
-- Retry nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
[log] bắt đầu gửi
SMS: Xin chào
[log] gửi xong
```

```php
<?php
// decorator-demo.php
declare(strict_types=1);

interface MessageSender
{
    public function send(string $message): void;
}

class SmsSender implements MessageSender
{
    private bool $firstCall = true;

    public function send(string $message): void
    {
        if ($this->firstCall) {
            $this->firstCall = false;
            throw new RuntimeException('Mạng lỗi');
        }
        echo "SMS: $message\n";
    }
}

abstract class SenderDecorator implements MessageSender
{
    public function __construct(protected readonly MessageSender $inner)
    {
    }
}

class LoggingSender extends SenderDecorator
{
    public function send(string $message): void
    {
        echo "[log] bắt đầu gửi\n";
        $this->inner->send($message);
        echo "[log] gửi xong\n";
    }
}

class RetrySender extends SenderDecorator
{
    public function __construct(MessageSender $inner, private readonly int $maxAttempts)
    {
        parent::__construct($inner);
        if ($maxAttempts < 1) {
            throw new InvalidArgumentException('maxAttempts phải >= 1');
        }
    }

    public function send(string $message): void
    {
        for ($attempt = 1; ; $attempt++) {
            try {
                $this->inner->send($message);

                return;
            } catch (RuntimeException $e) {
                if ($attempt === $this->maxAttempts) {
                    throw $e;
                }
                echo "[retry] lần $attempt lỗi: {$e->getMessage()}\n";
            }
        }
    }
}

echo "-- Log nằm ngoài\n";
$logOutside = new LoggingSender(new RetrySender(new SmsSender(), 3));
$logOutside->send('Xin chào');

echo "-- Retry nằm ngoài\n";
$retryOutside = new RetrySender(new LoggingSender(new SmsSender()), 3);
$retryOutside->send('Xin chào');
```

```text
-- Log nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
SMS: Xin chào
[log] gửi xong
-- Retry nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
[log] bắt đầu gửi
SMS: Xin chào
[log] gửi xong
```

**Thứ tự bọc có ý nghĩa.** Log nằm ngoài thì chỉ ghi một lần cho cả quá trình. Retry nằm ngoài thì mỗi lần thử đều được ghi. Không có thứ tự nào luôn đúng, bạn phải chọn theo điều mình cần.

**Cẩn thận khi tự thử lại.** Lỗi mạng không có nghĩa là bên kia chưa xử lý. Gửi trùng một tin nhắn thì phiền, còn trừ tiền hai lần thì nghiêm trọng. Chỉ thử lại những thao tác làm lại được an toàn, hoặc gửi kèm mã chống trùng (idempotency key) để bên nhận bỏ qua lần lặp.

:::typescript

Khi interface chỉ có một method, code TypeScript thường dùng hàm nhận một hàm và trả về hàm mới. Thứ tự bọc vẫn có ý nghĩa y như trên:

```typescript
type Send = (message: string) => void;

function withLog(send: Send): Send {
  return (message) => {
    console.log('[log] bắt đầu gửi');
    send(message);
    console.log('[log] gửi xong');
  };
}

const send = withLog(withRetry(sendSms, 3));
```

Cú pháp `@decorator` trong TypeScript là chuyện khác: nó can thiệp vào class và method lúc định nghĩa, không bọc từng object lúc chạy.

:::

:::python

Khi chỉ cần bọc một hàm, Python có sẵn cú pháp `@`. Ý tưởng giống hệt, nhưng việc bọc diễn ra ngay lúc định nghĩa hàm, không chọn được cho từng object lúc chạy:

```python
import functools


def logged(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print("[log] bắt đầu gửi")
        result = func(*args, **kwargs)
        print("[log] gửi xong")
        return result
    return wrapper


@logged
def send_sms(message: str) -> None:
    print(f"SMS: {message}")
```

:::

:::php

Khi interface chỉ có một method, bạn cũng có thể bọc bằng closure. Thứ tự bọc vẫn có ý nghĩa y như trên:

```php
<?php

function withLog(Closure $send): Closure
{
    return function (string $message) use ($send): void {
        echo "[log] bắt đầu gửi\n";
        $send($message);
        echo "[log] gửi xong\n";
    };
}
```

:::

## Khi nào dùng

- Cần thêm tính năng phụ như log, cache, retry, nén, mã hóa, và kết hợp chúng linh hoạt.
- Không sửa được class gốc, hoặc không muốn nó phình to.

## Khi nào không nên dùng

- Interface có quá nhiều method. Mỗi vỏ phải chuyển tiếp tất cả, rất dài dòng.
- Code cần biết kiểu thật của object. Phép kiểm tra "đây có phải `SmsSender` không" sẽ sai khi object đã bị bọc.
- Tính năng luôn bật và chỉ dùng ở một chỗ. Viết thẳng vào class là đủ.

## Trong thực tế

:::java

- `java.io`: `new BufferedReader(new FileReader("a.txt"))` thêm bộ đệm cho một `Reader`.
- `Collections.unmodifiableList(...)` và `Collections.synchronizedList(...)` bọc một `List` có sẵn.
- `HttpServletRequestWrapper` trong Servlet API là vỏ có sẵn để bạn kế thừa và thay đổi vài hành vi của request.

:::

:::typescript

- Web Streams: `stream.pipeThrough(new CompressionStream('gzip'))` cho ra một `ReadableStream` khác, nơi đọc dùng y như cũ.
- Store enhancer của Redux, như `applyMiddleware`: nhận `createStore` và trả về một `createStore` có thêm tính năng.

:::

:::python

- `gzip.GzipFile(fileobj=f)` bọc một file đang mở, thêm phần nén mà vẫn đọc ghi như file.
- `functools.lru_cache` bọc một hàm để nhớ kết quả, nơi gọi không đổi gì.
- Middleware WSGI: một ứng dụng bọc một ứng dụng khác, cả hai cùng cách gọi.

:::

:::php

- SPL có `LimitIterator` và `CachingIterator`: bọc một iterator có sẵn, bản thân chúng cũng là iterator.
- Symfony cho phép bọc một service trong container bằng `#[AsDecorator]`. Nơi đang dùng service đó không phải sửa.

:::

## Bài tập

1. Viết `TextSource` với method `read()`. Tạo hai decorator: `TrimSource` bỏ khoảng trắng hai đầu và `BracketSource` thêm `[` và `]` vào hai đầu. Với nội dung `"  xin chào  "`, hãy đoán kết quả của từng thứ tự bọc rồi chạy thử.
2. Viết `CachingPriceService` bọc một `PriceService` chậm. Lần gọi thứ hai với cùng mã sản phẩm không được chạm tới service gốc. Bạn sẽ gặp lại cache ở [Proxy](/design-pattern/proxy), nơi giải thích vì sao hai pattern này dễ lẫn.
