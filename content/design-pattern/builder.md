---
title: "Builder"
description: "Tạo một object phức tạp theo từng bước dễ đọc, rồi kiểm tra và trả về object hoàn chỉnh ở bước cuối."
hint: "tạo object nhiều tham số"
group: "creational"
order: 4
stage: 1
---

## Vấn đề

Một email có người nhận và tiêu đề bắt buộc, còn nội dung, CC, mức ưu tiên là tùy chọn. Nhận tất cả qua constructor thì danh sách tham số cứ dài ra:

```java
class Email {
    Email(String to, String subject) { this(to, subject, ""); }

    Email(String to, String subject, String body) { this(to, subject, body, null); }

    Email(String to, String subject, String body, String cc) {
        this(to, subject, body, cc, false);
    }

    Email(String to, String subject, String body, String cc, boolean urgent) {
        // gán trường
    }
}
```

```typescript
class Email {
  constructor(
    to: string,
    subject: string,
    body = '',
    cc: string | null = null,
    urgent = false,
  ) {
    // gán trường
  }
}
```

```python
class Email:
    def __init__(self, to, subject, body="", cc=None, urgent=False):
        ...  # gán trường
```

```php
<?php

class Email
{
    public function __construct(
        string $to,
        string $subject,
        string $body = '',
        ?string $cc = null,
        bool $urgent = false,
    ) {
        // gán trường
    }
}
```

:::java

Kiểu viết nhiều constructor gọi nhau như trên có tên là *telescoping constructor*. Nơi gọi sẽ thành `new Email("a@x.vn", "Chào", "", null, true)`.

:::

:::typescript

Nơi gọi sẽ thành `new Email('a@x.vn', 'Chào', '', null, true)`.

:::

:::python

Nơi gọi có thể thành `Email("a@x.vn", "Chào", "", None, True)`.

:::

:::php

Nơi gọi có thể thành `new Email('a@x.vn', 'Chào', '', null, true)`.

:::

Rất khó biết từng giá trị nghĩa là gì, và đổi nhầm hai chuỗi thì không có gì báo lỗi.

Tạo object rỗng rồi gán từng trường thì dễ đọc hơn, nhưng object thay đổi được và có lúc ở trạng thái thiếu dữ liệu.

## Ý tưởng

Một object `Builder` thu thập giá trị qua các method có tên rõ ràng. Mỗi method trả về chính builder để gọi nối tiếp. `build()` kiểm tra tính hợp lệ rồi tạo object bất biến.

## Các vai

:::java

- **Product** (object cần tạo): `Email`
- **Builder** (thu thập giá trị và tạo): `Email.Builder`
- **Director** (tùy chọn, đóng gói một trình tự dựng hay dùng): `EmailTemplates`

:::

:::typescript python php

- **Product** (object cần tạo): `Email`
- **Builder** (thu thập giá trị và tạo): `EmailBuilder`
- **Director** (tùy chọn, đóng gói một trình tự dựng hay dùng): `EmailTemplates`

:::

Bản GoF gốc có interface Builder với nhiều cách hiện thực và thường có Director. Ngày nay dạng phổ biến hơn là một class builder duy nhất như dưới đây.

:::java

Trong Java, builder thường được lồng trong class sản phẩm. Cách viết này được nói đến trong *Effective Java*.

:::

## Ví dụ

```java
// BuilderDemo.java
import java.util.ArrayList;
import java.util.List;

class BuilderDemo {
    public static void main(String[] args) {
        Email email = Email.builder("an@example.com", "Họp nhóm")
                .body("9 giờ sáng mai")
                .cc("binh@example.com")
                .cc("chi@example.com")
                .urgent()
                .build();
        System.out.println(email);

        System.out.println(EmailTemplates.welcome("dung@example.com"));

        try {
            Email.builder("khong-hop-le", "Chào").build();
        } catch (IllegalStateException e) {
            System.out.println("Lỗi: " + e.getMessage());
        }
    }
}

final class Email {
    private final String to;
    private final String subject;
    private final String body;
    private final List<String> cc;
    private final boolean urgent;

    private Email(Builder builder) {
        this.to = builder.to;
        this.subject = builder.subject;
        this.body = builder.body;
        this.cc = List.copyOf(builder.cc); // sao chép để builder không sửa được nữa
        this.urgent = builder.urgent;
    }

    // Tham số bắt buộc nằm ngay ở đây, không thể quên
    static Builder builder(String to, String subject) {
        return new Builder(to, subject);
    }

    @Override
    public String toString() {
        return (urgent ? "[GẤP] " : "") + subject + " -> " + to + ", cc=" + cc + ", body=" + body;
    }

    static final class Builder {
        private final String to;
        private final String subject;
        private String body = "(trống)"; // giá trị mặc định
        private final List<String> cc = new ArrayList<>();
        private boolean urgent;

        private Builder(String to, String subject) {
            this.to = to;
            this.subject = subject;
        }

        Builder body(String body) {
            this.body = body;
            return this;
        }

        Builder cc(String address) {
            this.cc.add(address);
            return this;
        }

        Builder urgent() {
            this.urgent = true;
            return this;
        }

        Email build() {
            if (to == null || !to.contains("@")) {
                throw new IllegalStateException("Địa chỉ nhận không hợp lệ: " + to);
            }
            return new Email(this);
        }
    }
}

// Director: đóng gói một cách dựng hay dùng
class EmailTemplates {
    static Email welcome(String to) {
        return Email.builder(to, "Chào mừng").body("Cảm ơn bạn đã đăng ký").build();
    }
}
```

```text
[GẤP] Họp nhóm -> an@example.com, cc=[binh@example.com, chi@example.com], body=9 giờ sáng mai
Chào mừng -> dung@example.com, cc=[], body=Cảm ơn bạn đã đăng ký
Lỗi: Địa chỉ nhận không hợp lệ: khong-hop-le
```

```typescript
// builder-demo.ts
interface Email {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
  readonly cc: readonly string[];
  readonly urgent: boolean;
}

class EmailBuilder {
  readonly #to: string;
  readonly #subject: string;
  #body = '(trống)'; // giá trị mặc định
  readonly #cc: string[] = [];
  #urgent = false;

  // Tham số bắt buộc nằm ngay ở đây, không thể quên
  constructor(to: string, subject: string) {
    this.#to = to;
    this.#subject = subject;
  }

  body(body: string): this {
    this.#body = body;
    return this;
  }

  cc(address: string): this {
    this.#cc.push(address);
    return this;
  }

  urgent(): this {
    this.#urgent = true;
    return this;
  }

  build(): Email {
    if (!this.#to.includes('@')) {
      throw new Error(`Địa chỉ nhận không hợp lệ: ${this.#to}`);
    }
    return {
      to: this.#to,
      subject: this.#subject,
      body: this.#body,
      cc: [...this.#cc], // sao chép để builder không sửa được nữa
      urgent: this.#urgent,
    };
  }
}

// Director: đóng gói một cách dựng hay dùng
const EmailTemplates = {
  welcome(to: string): Email {
    return new EmailBuilder(to, 'Chào mừng').body('Cảm ơn bạn đã đăng ký').build();
  },
};

function describe({ to, subject, body, cc, urgent }: Email): string {
  return `${urgent ? '[GẤP] ' : ''}${subject} -> ${to}, cc=[${cc.join(', ')}], body=${body}`;
}

const email = new EmailBuilder('an@example.com', 'Họp nhóm')
  .body('9 giờ sáng mai')
  .cc('binh@example.com')
  .cc('chi@example.com')
  .urgent()
  .build();
console.log(describe(email));

console.log(describe(EmailTemplates.welcome('dung@example.com')));

try {
  new EmailBuilder('khong-hop-le', 'Chào').build();
} catch (error) {
  console.log(`Lỗi: ${(error as Error).message}`);
}
```

```text
[GẤP] Họp nhóm -> an@example.com, cc=[binh@example.com, chi@example.com], body=9 giờ sáng mai
Chào mừng -> dung@example.com, cc=[], body=Cảm ơn bạn đã đăng ký
Lỗi: Địa chỉ nhận không hợp lệ: khong-hop-le
```

```python
# builder_demo.py
from dataclasses import dataclass


@dataclass(frozen=True)
class Email:
    to: str
    subject: str
    body: str
    cc: tuple[str, ...]
    urgent: bool

    def __str__(self) -> str:
        prefix = "[GẤP] " if self.urgent else ""
        return f"{prefix}{self.subject} -> {self.to}, cc=[{', '.join(self.cc)}], body={self.body}"


class EmailBuilder:
    # Tham số bắt buộc nằm ngay ở đây, không thể quên
    def __init__(self, to: str, subject: str) -> None:
        self._to = to
        self._subject = subject
        self._body = "(trống)"  # giá trị mặc định
        self._cc: list[str] = []
        self._urgent = False

    def body(self, body: str) -> "EmailBuilder":
        self._body = body
        return self

    def cc(self, address: str) -> "EmailBuilder":
        self._cc.append(address)
        return self

    def urgent(self) -> "EmailBuilder":
        self._urgent = True
        return self

    def build(self) -> Email:
        if "@" not in self._to:
            raise ValueError(f"Địa chỉ nhận không hợp lệ: {self._to}")
        # tuple để builder không sửa được nữa
        return Email(self._to, self._subject, self._body, tuple(self._cc), self._urgent)


# Director: đóng gói một cách dựng hay dùng
class EmailTemplates:
    @staticmethod
    def welcome(to: str) -> Email:
        return EmailBuilder(to, "Chào mừng").body("Cảm ơn bạn đã đăng ký").build()


if __name__ == "__main__":
    email = (
        EmailBuilder("an@example.com", "Họp nhóm")
        .body("9 giờ sáng mai")
        .cc("binh@example.com")
        .cc("chi@example.com")
        .urgent()
        .build()
    )
    print(email)

    print(EmailTemplates.welcome("dung@example.com"))

    try:
        EmailBuilder("khong-hop-le", "Chào").build()
    except ValueError as error:
        print(f"Lỗi: {error}")
```

```text
[GẤP] Họp nhóm -> an@example.com, cc=[binh@example.com, chi@example.com], body=9 giờ sáng mai
Chào mừng -> dung@example.com, cc=[], body=Cảm ơn bạn đã đăng ký
Lỗi: Địa chỉ nhận không hợp lệ: khong-hop-le
```

```php
<?php
// builder-demo.php
declare(strict_types=1);

final readonly class Email
{
    /** @param list<string> $cc */
    public function __construct(
        public string $to,
        public string $subject,
        public string $body,
        public array $cc,
        public bool $urgent,
    ) {
    }

    public function __toString(): string
    {
        $prefix = $this->urgent ? '[GẤP] ' : '';
        $cc = implode(', ', $this->cc);

        return "{$prefix}{$this->subject} -> {$this->to}, cc=[$cc], body={$this->body}";
    }
}

final class EmailBuilder
{
    private string $body = '(trống)'; // giá trị mặc định
    /** @var list<string> */
    private array $cc = [];
    private bool $urgent = false;

    // Tham số bắt buộc nằm ngay ở đây, không thể quên
    public function __construct(private readonly string $to, private readonly string $subject)
    {
    }

    public function body(string $body): static
    {
        $this->body = $body;

        return $this;
    }

    public function cc(string $address): static
    {
        $this->cc[] = $address;

        return $this;
    }

    public function urgent(): static
    {
        $this->urgent = true;

        return $this;
    }

    public function build(): Email
    {
        if (!str_contains($this->to, '@')) {
            throw new InvalidArgumentException("Địa chỉ nhận không hợp lệ: {$this->to}");
        }

        return new Email($this->to, $this->subject, $this->body, $this->cc, $this->urgent);
    }
}

// Director: đóng gói một cách dựng hay dùng
final class EmailTemplates
{
    public static function welcome(string $to): Email
    {
        return (new EmailBuilder($to, 'Chào mừng'))->body('Cảm ơn bạn đã đăng ký')->build();
    }
}

$email = (new EmailBuilder('an@example.com', 'Họp nhóm'))
    ->body('9 giờ sáng mai')
    ->cc('binh@example.com')
    ->cc('chi@example.com')
    ->urgent()
    ->build();
echo $email, "\n";

echo EmailTemplates::welcome('dung@example.com'), "\n";

try {
    (new EmailBuilder('khong-hop-le', 'Chào'))->build();
} catch (InvalidArgumentException $e) {
    echo "Lỗi: {$e->getMessage()}\n";
}
```

```text
[GẤP] Họp nhóm -> an@example.com, cc=[binh@example.com, chi@example.com], body=9 giờ sáng mai
Chào mừng -> dung@example.com, cc=[], body=Cảm ơn bạn đã đăng ký
Lỗi: Địa chỉ nhận không hợp lệ: khong-hop-le
```

## Khi nào dùng

- Object có nhiều tham số, trong đó nhiều cái tùy chọn hoặc cùng kiểu dữ liệu.
- Muốn object bất biến nhưng vẫn dựng dần từng bước.
- Có ràng buộc giữa nhiều trường cần kiểm tra một lần trước khi tạo.

## Khi nào không nên dùng

- Object có hai, ba tham số và đều bắt buộc. Một constructor bình thường là đủ.
- Quên trường bắt buộc là lỗi nghiêm trọng mà builder lại chỉ báo lúc chạy. Hãy bắt buộc truyền trường đó ngay khi tạo builder, như ví dụ.

:::java

Với object nhỏ chỉ chứa dữ liệu, `record` gọn hơn builder rất nhiều.

:::

:::typescript

TypeScript có sẵn cách gọn hơn cho phần lớn trường hợp: nhận một object. Tên trường hiện rõ ở nơi gọi, thiếu trường bắt buộc thì báo ngay lúc biên dịch:

```typescript
interface EmailOptions {
  to: string;
  subject: string;
  body?: string;
  cc?: string[];
  urgent?: boolean;
}

createEmail({ to: 'an@example.com', subject: 'Họp nhóm', urgent: true });
```

Builder chỉ đáng dùng khi object được dựng dần qua nhiều bước hoặc nhiều nơi.

:::

:::python

Python có sẵn cách gọn hơn cho phần lớn trường hợp: tham số có tên và giá trị mặc định. Phần kiểm tra đặt trong `__post_init__`:

```python
@dataclass(frozen=True)
class Email:
    to: str
    subject: str
    body: str = "(trống)"
    cc: tuple[str, ...] = ()
    urgent: bool = False

    def __post_init__(self) -> None:
        if "@" not in self.to:
            raise ValueError(f"Địa chỉ nhận không hợp lệ: {self.to}")


Email(to="an@example.com", subject="Họp nhóm", urgent=True)
```

Builder chỉ đáng dùng khi object được dựng dần qua nhiều bước hoặc nhiều nơi.

:::

:::php

PHP có sẵn cách gọn hơn cho phần lớn trường hợp: tham số có tên và giá trị mặc định. Phần kiểm tra đặt ngay trong constructor:

```php
<?php

final readonly class Email
{
    /** @param list<string> $cc */
    public function __construct(
        public string $to,
        public string $subject,
        public string $body = '(trống)',
        public array $cc = [],
        public bool $urgent = false,
    ) {
    }
}

new Email(to: 'an@example.com', subject: 'Họp nhóm', urgent: true);
```

Builder chỉ đáng dùng khi object được dựng dần qua nhiều bước hoặc nhiều nơi.

:::

## Trong thực tế

:::java

- `java.net.http.HttpRequest.newBuilder()`: đặt URI, header, method rồi gọi `build()`.
- `java.util.Locale.Builder` và `java.util.stream.Stream.Builder`.
- Lombok `@Builder` sinh sẵn builder. Nó không tự kiểm tra trường bắt buộc, trừ khi bạn thêm ràng buộc, ví dụ `@NonNull`.
- `StringBuilder` chỉ giống Builder ở mức lỏng: có dựng từng bước và gọi nối tiếp, nhưng mục đích chính là ghép chuỗi hiệu quả, không phải tạo object nhiều cấu hình.

:::

:::typescript

- Knex: `knex('users').where('active', true).orderBy('name')` dựng dần một câu truy vấn, chỉ chạy khi bạn `await`.
- `DocumentBuilder` của NestJS Swagger: `new DocumentBuilder().setTitle('API').setVersion('1.0').build()`.

:::

:::python

- SQLAlchemy: `select(User).where(...).order_by(...)` dựng dần một câu truy vấn. Mỗi bước trả về object mới, không sửa object cũ.
- `QuerySet` của Django: `User.objects.filter(...).order_by(...)` cũng nối tiếp như vậy, và chỉ truy vấn database khi bạn dùng tới kết quả.

:::

:::php

- Query builder của Laravel: `DB::table('users')->where('active', true)->orderBy('name')->get()`.
- `QueryBuilder` của Doctrine: gọi `select()`, `where()`, `orderBy()` rồi `getQuery()`.
- `FormBuilder` của Symfony: gọi `add()` cho từng trường rồi `getForm()`.

:::

## Bài tập

1. Viết builder cho `Pizza` với kích cỡ bắt buộc, nhiều loại topping tùy chọn. `build()` từ chối pizza có hơn 5 topping.
2. Thêm cách tạo builder từ một `Email` có sẵn, để làm bản sao rồi chỉnh vài trường. Bản gốc phải giữ nguyên.
