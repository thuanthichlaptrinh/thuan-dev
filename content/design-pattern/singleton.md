---
title: "Singleton"
description: "Bảo đảm một class chỉ có một instance và cung cấp một điểm truy cập tới nó."
hint: "chỉ một instance"
group: "creational"
order: 7
stage: 1
---

## Vấn đề

Một số thứ chỉ nên có một bản trong ứng dụng, chẳng hạn bộ cấu hình đã nạp hoặc một registry dùng chung. Nếu nơi nào cũng tự tạo được, mỗi nơi có thể giữ một bản khác nhau.

:::java

Cách viết đầu tiên thường có lỗi khi chạy nhiều luồng:

```java
class UnsafeConfig {
    private static UnsafeConfig instance;

    private UnsafeConfig() {}

    static UnsafeConfig getInstance() {
        if (instance == null) {            // hai luồng có thể cùng thấy null
            instance = new UnsafeConfig(); // và tạo ra hai object
        }
        return instance;
    }
}
```

:::

:::typescript

```typescript
class AppConfig {
  debug = false;
}

// checkout.ts và mail.ts, mỗi nơi tự tạo một bản
const checkoutConfig = new AppConfig();
const mailConfig = new AppConfig();

checkoutConfig.debug = true;
console.log(mailConfig.debug); // vẫn là false
```

:::

:::python

Cách viết đầu tiên thường có lỗi khi chạy nhiều luồng:

```python
class UnsafeConfig:
    _instance = None

    @classmethod
    def get_instance(cls) -> "UnsafeConfig":
        if cls._instance is None:   # hai luồng có thể cùng thấy None
            cls._instance = cls()   # và tạo ra hai object
        return cls._instance
```

:::

:::php

```php
<?php

class AppConfig
{
    public bool $debug = false;
}

// phần thanh toán và phần gửi mail, mỗi nơi tự tạo một bản
$checkoutConfig = new AppConfig();
$mailConfig = new AppConfig();

$checkoutConfig->debug = true;
var_dump($mailConfig->debug); // vẫn là false
```

:::

## Ý tưởng

Chỉ một nơi được tạo object và giữ lại instance đó. Mọi nơi khác đều lấy từ đây.

:::java

Trong Java, class giấu constructor để bên ngoài không tạo được, rồi tự giữ instance duy nhất. Hãy tận dụng việc JVM bảo đảm mỗi class chỉ được khởi tạo một lần và an toàn giữa các luồng, thay vì tự viết khóa.

:::

:::typescript

Trong JavaScript, một module chỉ chạy một lần, những lần `import` sau dùng lại kết quả đã có. Vì vậy một object được `export` từ module vốn đã là instance dùng chung, thường không cần thêm gì.

:::

:::python

Trong Python, một module chỉ chạy ở lần `import` đầu tiên, những lần sau lấy lại từ `sys.modules`. Vì vậy một object tạo ở cấp module vốn đã là instance dùng chung, thường không cần thêm gì.

:::

:::php

Trong PHP, class giấu constructor để bên ngoài không tạo được, rồi giữ instance duy nhất trong một thuộc tính `static`. PHP thường xử lý mỗi request trong một luồng riêng biệt, nên không phải lo hai luồng cùng tạo.

:::

## Các vai

- **Singleton** (tự quản lý instance duy nhất): `Counter` và `AppConfig`

## Ví dụ

```java
// SingletonDemo.java
class SingletonDemo {
    public static void main(String[] args) {
        Counter.INSTANCE.increment();
        Counter.INSTANCE.increment();
        System.out.println("Đếm: " + Counter.INSTANCE.value());

        System.out.println("Chưa ai dùng AppConfig");
        AppConfig first = AppConfig.getInstance();
        AppConfig second = AppConfig.getInstance();
        System.out.println("Cùng một object: " + (first == second));
    }
}

// Cách 1: enum. Ngắn gọn, an toàn cả với serialization và reflection
enum Counter {
    INSTANCE;

    private int value;

    synchronized void increment() { value++; }

    synchronized int value() { return value; }
}

// Cách 2: holder idiom. Chỉ tạo khi được gọi lần đầu
final class AppConfig {
    private AppConfig() { System.out.println("Nạp cấu hình"); }

    static AppConfig getInstance() { return Holder.INSTANCE; }

    private static class Holder {
        private static final AppConfig INSTANCE = new AppConfig();
    }
}
```

```text
Đếm: 2
Chưa ai dùng AppConfig
Nạp cấu hình
Cùng một object: true
```

```typescript
// singleton-demo.ts

// Cách 1: tạo sẵn ở cấp module. Trong dự án thật, viết `export const counter`
class Counter {
  #value = 0;

  increment(): void {
    this.#value++;
  }

  get value(): number {
    return this.#value;
  }
}

const counter = new Counter();

// Cách 2: chỉ tạo khi được gọi lần đầu
class AppConfig {
  static #instance: AppConfig | undefined;

  private constructor() {
    console.log('Nạp cấu hình');
  }

  static getInstance(): AppConfig {
    AppConfig.#instance ??= new AppConfig();
    return AppConfig.#instance;
  }
}

counter.increment();
counter.increment();
console.log(`Đếm: ${counter.value}`);

console.log('Chưa ai dùng AppConfig');
const first = AppConfig.getInstance();
const second = AppConfig.getInstance();
console.log(`Cùng một object: ${first === second}`);
```

```text
Đếm: 2
Chưa ai dùng AppConfig
Nạp cấu hình
Cùng một object: true
```

```python
# singleton_demo.py
from functools import lru_cache
from threading import Lock


# Cách 1: tạo sẵn ở cấp module, nơi khác chỉ cần import `counter`
class Counter:
    def __init__(self) -> None:
        self._value = 0
        self._lock = Lock()

    def increment(self) -> None:
        with self._lock:
            self._value += 1

    @property
    def value(self) -> int:
        return self._value


counter = Counter()


# Cách 2: chỉ tạo khi được gọi lần đầu, những lần sau lấy lại từ cache
class AppConfig:
    def __init__(self) -> None:
        print("Nạp cấu hình")


@lru_cache(maxsize=None)
def get_config() -> AppConfig:
    return AppConfig()


if __name__ == "__main__":
    counter.increment()
    counter.increment()
    print(f"Đếm: {counter.value}")

    print("Chưa ai dùng AppConfig")
    first = get_config()
    second = get_config()
    print(f"Cùng một object: {first is second}")
```

```text
Đếm: 2
Chưa ai dùng AppConfig
Nạp cấu hình
Cùng một object: True
```

```php
<?php
// singleton-demo.php
declare(strict_types=1);

// Cách 1: biến static trong hàm, giữ nguyên giá trị giữa các lần gọi
final class Counter
{
    private int $value = 0;

    public function increment(): void
    {
        $this->value++;
    }

    public function value(): int
    {
        return $this->value;
    }
}

function counter(): Counter
{
    static $counter = null;

    return $counter ??= new Counter();
}

// Cách 2: class tự giữ instance, chỉ tạo khi được gọi lần đầu
final class AppConfig
{
    private static ?self $instance = null;

    private function __construct()
    {
        echo "Nạp cấu hình\n";
    }

    // Chặn nốt đường tạo bản sao bằng clone
    private function __clone()
    {
    }

    public static function getInstance(): self
    {
        return self::$instance ??= new self();
    }
}

counter()->increment();
counter()->increment();
echo 'Đếm: ', counter()->value(), "\n";

echo "Chưa ai dùng AppConfig\n";
$first = AppConfig::getInstance();
$second = AppConfig::getInstance();
echo 'Cùng một object: ', var_export($first === $second, true), "\n";
```

```text
Đếm: 2
Chưa ai dùng AppConfig
Nạp cấu hình
Cùng một object: true
```

Dòng "Nạp cấu hình" chỉ in ra một lần và in sau dòng "Chưa ai dùng", cho thấy object được tạo đúng lúc cần.

:::java

Bạn sẽ còn gặp hai cách khác trong code cũ:

- **Trường `static final`** khởi tạo sẵn: đơn giản và an toàn, hợp khi không cần trì hoãn việc tạo.
- **Double-checked locking:** kiểm tra null hai lần quanh khối `synchronized`. Bắt buộc trường phải là `volatile`, thiếu là sai. Holder idiom thường dễ viết đúng hơn.

**Lưu ý:** Singleton chỉ an toàn ở bước *tạo*. Nếu object có dữ liệu thay đổi được, bạn vẫn phải tự lo đồng bộ, như `synchronized` trong `Counter`.

:::

:::typescript

Vài điểm cần nhớ:

- **`private constructor` chỉ được kiểm tra lúc biên dịch.** Code JavaScript vẫn gọi `new AppConfig()` được.
- **"Duy nhất" chỉ đúng trong một nơi chạy.** Mỗi worker thread hay process có bản riêng. Cài hai phiên bản của cùng một package cũng tạo ra hai bản.
- **`await` vẫn có thể gây xen kẽ.** Nếu việc tạo là bất đồng bộ, hãy lưu lại `Promise` ngay lần gọi đầu, đừng đợi có kết quả rồi mới lưu.

:::

:::python

Vài điểm cần nhớ:

- **`lru_cache` không khóa lúc tạo.** Hai luồng cùng gọi lần đầu có thể tạo ra hai object. Hãy gọi `get_config()` một lần lúc khởi động, hoặc dùng cách 1.
- **"Duy nhất" chỉ đúng trong một process.** Chạy bằng `multiprocessing` hay nhiều worker thì mỗi process có bản riêng.
- **Object có dữ liệu thay đổi được thì vẫn phải tự lo đồng bộ,** như `Lock` trong `Counter`.

Bạn sẽ còn gặp cách ghi đè `__new__` hoặc viết metaclass trong code cũ. Cả hai khiến `AppConfig()` trông như tạo mới nhưng lại trả về object cũ, dễ gây nhầm.

:::

:::php

Vài điểm cần nhớ:

- **"Duy nhất" chỉ đúng trong một request.** Với PHP-FPM, request sau bắt đầu lại từ đầu và tạo object mới. Muốn giữ dữ liệu giữa các request thì phải dùng database, Redis hoặc APCu.
- **Với Swoole, FrankenPHP hay Laravel Octane thì ngược lại:** một process phục vụ nhiều request, nên dữ liệu trong singleton có thể dính từ request này sang request khác.

:::

## Khi nào dùng

- Thật sự chỉ được phép có một instance, không phải chỉ vì *hiện tại* cần một.
- Object không có trạng thái, hoặc trạng thái không đổi sau khi tạo.

## Khi nào không nên dùng

Singleton là pattern bị lạm dụng nhiều nhất, vì nó thực chất là biến toàn cục:

- **Giấu phụ thuộc:** nhìn constructor không biết class cần gì, phải đọc hết thân method mới thấy nó dùng tới `AppConfig`.
- **Khó test:** khó thay bằng bản giả, và dữ liệu từ test này có thể dính sang test khác.
- **Coupling cao:** mọi nơi gắn với class cụ thể thay vì interface.

Cách thay thế thường tốt hơn: tạo **một** instance ở nơi khởi động ứng dụng, rồi truyền vào constructor của những class cần nó. Ứng dụng vẫn chỉ có một object, nhưng phụ thuộc hiện rõ và thay được.

## Trong thực tế

:::java

- `Runtime.getRuntime()` trả về object `Runtime` duy nhất của ứng dụng.
- Bean trong Spring mặc định có scope `singleton`, nghĩa là một instance cho **mỗi bean definition trong mỗi container**. Đây không phải Singleton của GoF: class vẫn có constructor bình thường, và bạn vẫn có thể tạo thêm object. Bean này được nhiều luồng dùng chung, nên tránh để trạng thái thay đổi trong trường của nó.

:::

:::typescript

- Tài liệu của Prisma khuyên chỉ tạo một `PrismaClient` cho cả ứng dụng, vì mỗi client giữ một nhóm kết nối database riêng.
- Provider trong NestJS mặc định là một instance dùng chung cho cả ứng dụng. Đây không phải Singleton của GoF: class vẫn có constructor bình thường, chỉ là container tạo nó một lần rồi truyền vào nơi cần.

:::

:::python

- `None` chỉ có một object duy nhất, nên ta so sánh bằng `is None`.
- `logging.getLogger("app")` luôn trả về cùng một logger cho cùng một tên.
- `from django.conf import settings`: mọi nơi trong dự án Django dùng chung một object cấu hình, chỉ nạp khi được dùng lần đầu.

:::

:::php

- Laravel: `$this->app->singleton(AppConfig::class)` để container chỉ tạo object một lần rồi truyền vào nơi cần.
- Service trong container của Symfony mặc định cũng là một instance dùng chung.
- Cả hai không phải Singleton của GoF: class vẫn có constructor bình thường, và bạn vẫn tạo thêm được khi viết test.

:::

## Bài tập

:::java

1. Viết `IdGenerator` bằng enum, trả về số tăng dần. Cho 10 luồng cùng gọi, mỗi luồng 1000 lần, và kiểm tra không có số nào trùng.

:::

:::typescript

1. Viết `IdGenerator` trong một module riêng, trả về số tăng dần. Import nó từ hai file khác nhau và kiểm tra không có số nào trùng.

:::

:::python

1. Viết `IdGenerator` ở cấp module, trả về số tăng dần. Cho 10 luồng cùng gọi, mỗi luồng 1000 lần, và kiểm tra không có số nào trùng.

:::

:::php

1. Viết `IdGenerator` theo cách 2, trả về số tăng dần. Gọi nó từ hai class khác nhau và kiểm tra không có số nào trùng.

:::

2. Viết một class lấy thẳng `AppConfig` dùng chung ở bên trong, rồi refactor để nhận cấu hình qua constructor bằng một interface. Viết thử một bản cấu hình giả để thấy việc test dễ hơn ra sao.
