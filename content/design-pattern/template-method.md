---
title: "Template Method"
description: "Class cha cố định thứ tự các bước, class con điền chi tiết cho từng bước."
hint: "cố định các bước, thay chi tiết"
group: "behavioral"
order: 8
stage: 2
---

## Vấn đề

Bạn nhập dữ liệu từ CSV và JSON. Cả hai đều làm: đọc, phân tích, kiểm tra, lưu. Nếu viết hai class riêng, phần kiểm tra và lưu bị chép lại. Khi thêm bước ghi log, bạn phải sửa mọi nơi và dễ quên một chỗ.

## Ý tưởng

Đặt quy trình vào một method của abstract class, và không cho class con ghi đè method đó. Bước nào giống nhau thì viết luôn ở class cha. Bước nào khác nhau thì để trừu tượng, class con tự viết.

:::java php

Từ khóa `final` khóa method chứa quy trình lại.

:::

:::typescript

TypeScript không có `final` cho method, nên việc không ghi đè chỉ là quy ước. Hãy ghi rõ bằng comment.

:::

:::python

Decorator `@final` trong `typing` đánh dấu method không được ghi đè. Chỉ công cụ kiểm tra kiểu như mypy báo lỗi, lúc chạy Python không chặn.

:::

Ngoài ra có thể có **hook**: method đã có sẵn cách làm mặc định, class con ghi đè nếu cần.

## Các vai

- **Abstract Class:** `DataImporter`, chứa template method `run()`.
- **Bước bắt buộc:** `parse()`, class con phải viết.
- **Hook:** `isValid()`, class con có thể ghi đè.
- **Concrete Class:** `CsvImporter`, `LineImporter`.

## Ví dụ

```java
// TemplateMethodDemo.java
import java.util.List;

class TemplateMethodDemo {
    public static void main(String[] args) {
        new CsvImporter().run("An,,Bình");
        new LineImporter().run("Chi\nDũng");
    }
}

abstract class DataImporter {
    // Template method: final để class con không đổi được thứ tự các bước
    public final void run(String raw) {
        System.out.println("Bắt đầu " + getClass().getSimpleName());
        for (String item : parse(raw)) {
            if (isValid(item)) {
                save(item);
            }
        }
    }

    protected abstract List<String> parse(String raw);

    // Hook: mặc định chấp nhận mọi dòng
    protected boolean isValid(String item) { return true; }

    private void save(String item) { System.out.println("  Lưu: " + item); }
}

class CsvImporter extends DataImporter {
    @Override
    protected List<String> parse(String raw) { return List.of(raw.split(",")); }

    @Override
    protected boolean isValid(String item) { return !item.isBlank(); }
}

class LineImporter extends DataImporter {
    @Override
    protected List<String> parse(String raw) { return List.of(raw.split("\n")); }
}
```

```text
Bắt đầu CsvImporter
  Lưu: An
  Lưu: Bình
Bắt đầu LineImporter
  Lưu: Chi
  Lưu: Dũng
```

```typescript
// template-method-demo.ts

abstract class DataImporter {
  // Template method: class con không ghi đè method này
  run(raw: string): void {
    console.log(`Bắt đầu ${this.constructor.name}`);
    for (const item of this.parse(raw)) {
      if (this.isValid(item)) {
        this.#save(item);
      }
    }
  }

  protected abstract parse(raw: string): string[];

  // Hook: mặc định chấp nhận mọi dòng
  protected isValid(item: string): boolean {
    return true;
  }

  #save(item: string): void {
    console.log(`  Lưu: ${item}`);
  }
}

class CsvImporter extends DataImporter {
  protected override parse(raw: string): string[] {
    return raw.split(',');
  }

  protected override isValid(item: string): boolean {
    return item.trim() !== '';
  }
}

class LineImporter extends DataImporter {
  protected override parse(raw: string): string[] {
    return raw.split('\n');
  }
}

new CsvImporter().run('An,,Bình');
new LineImporter().run('Chi\nDũng');
```

```text
Bắt đầu CsvImporter
  Lưu: An
  Lưu: Bình
Bắt đầu LineImporter
  Lưu: Chi
  Lưu: Dũng
```

```python
# template_method_demo.py
from abc import ABC, abstractmethod
from typing import final


class DataImporter(ABC):
    # Template method: class con không được đổi thứ tự các bước
    @final
    def run(self, raw: str) -> None:
        print(f"Bắt đầu {type(self).__name__}")
        for item in self.parse(raw):
            if self.is_valid(item):
                self._save(item)

    @abstractmethod
    def parse(self, raw: str) -> list[str]: ...

    # Hook: mặc định chấp nhận mọi dòng
    def is_valid(self, item: str) -> bool:
        return True

    def _save(self, item: str) -> None:
        print(f"  Lưu: {item}")


class CsvImporter(DataImporter):
    def parse(self, raw: str) -> list[str]:
        return raw.split(",")

    def is_valid(self, item: str) -> bool:
        return item.strip() != ""


class LineImporter(DataImporter):
    def parse(self, raw: str) -> list[str]:
        return raw.split("\n")


if __name__ == "__main__":
    CsvImporter().run("An,,Bình")
    LineImporter().run("Chi\nDũng")
```

```text
Bắt đầu CsvImporter
  Lưu: An
  Lưu: Bình
Bắt đầu LineImporter
  Lưu: Chi
  Lưu: Dũng
```

```php
<?php
// template-method-demo.php
declare(strict_types=1);

abstract class DataImporter
{
    // Template method: final để class con không đổi được thứ tự các bước
    final public function run(string $raw): void
    {
        echo 'Bắt đầu ' . static::class . "\n";
        foreach ($this->parse($raw) as $item) {
            if ($this->isValid($item)) {
                $this->save($item);
            }
        }
    }

    /** @return list<string> */
    abstract protected function parse(string $raw): array;

    // Hook: mặc định chấp nhận mọi dòng
    protected function isValid(string $item): bool
    {
        return true;
    }

    private function save(string $item): void
    {
        echo "  Lưu: {$item}\n";
    }
}

final class CsvImporter extends DataImporter
{
    protected function parse(string $raw): array
    {
        return explode(',', $raw);
    }

    protected function isValid(string $item): bool
    {
        return trim($item) !== '';
    }
}

final class LineImporter extends DataImporter
{
    protected function parse(string $raw): array
    {
        return explode("\n", $raw);
    }
}

(new CsvImporter())->run('An,,Bình');
(new LineImporter())->run("Chi\nDũng");
```

```text
Bắt đầu CsvImporter
  Lưu: An
  Lưu: Bình
Bắt đầu LineImporter
  Lưu: Chi
  Lưu: Dũng
```

:::typescript

**Dạng ngắn.** Khi chỉ khác vài bước, code TypeScript thường truyền hàm vào thay vì tạo class con:

```typescript
interface ImportSteps {
  parse(raw: string): string[];
  isValid?(item: string): boolean;
}

function runImport(raw: string, { parse, isValid = () => true }: ImportSteps): void {
  for (const item of parse(raw)) {
    if (isValid(item)) console.log(`  Lưu: ${item}`);
  }
}

runImport('Chi\nDũng', { parse: (raw) => raw.split('\n') });
```

:::

:::python

**Dạng ngắn.** Khi chỉ khác vài bước, code Python thường truyền hàm vào thay vì tạo class con:

```python
def run_import(raw, parse, is_valid=lambda item: True):
    for item in parse(raw):
        if is_valid(item):
            print(f"  Lưu: {item}")


run_import("Chi\nDũng", parse=str.splitlines)
```

:::

**So với Strategy:** cả hai đều thay được một phần của thuật toán. Template Method dùng kế thừa, chọn cách làm qua class con. Strategy dùng composition, truyền cách làm từ ngoài vào và đổi được lúc chạy.

## Khi nào dùng

- Nhiều class có cùng quy trình, chỉ khác vài bước.
- Bạn viết framework và muốn người dùng chỉ điền vào những chỗ cho phép.

## Khi nào không nên dùng

- Chỉ khác một bước: truyền một hàm vào (Strategy) gọn hơn.
- Các bước thay đổi độc lập với nhau: kế thừa sẽ sinh ra quá nhiều class con.
- Class con phải ghi đè gần hết các bước: quy trình thật ra không chung.

## Trong thực tế

:::java

- `java.util.AbstractList`: bạn viết `get()` và `size()`, các method như `indexOf()`, `iterator()` đã có sẵn.
- `HttpServlet`: `service()` điều phối tới `doGet()`, `doPost()`.
- `JdbcTemplate` của Spring lo mở kết nối, xử lý lỗi, đóng tài nguyên. Phần thay đổi được truyền vào bằng callback thay vì kế thừa.

:::

:::typescript

- `stream.Transform` của Node: bạn viết `_transform()`, phần đệm dữ liệu và điều phối đã có sẵn. `_flush()` là hook.
- Class component của React: bạn viết `render()`, React gọi các hook như `componentDidMount()` đúng thời điểm.
- Custom element của trình duyệt: `connectedCallback()` và `disconnectedCallback()` là hook do trình duyệt gọi.

:::

:::python

- `unittest.TestCase`: với mỗi test, khung chạy `setUp()`, test, rồi `tearDown()`. Bạn chỉ điền các bước đó.
- `collections.abc.Sequence`: bạn viết `__getitem__()` và `__len__()`, các method như `index()`, `count()` đã có sẵn.
- Class-based view của Django: `dispatch()` điều phối tới `get()`, `post()`.

:::

:::php

- `TestCase` của PHPUnit: với mỗi test, khung chạy `setUp()`, test, rồi `tearDown()`. Bạn chỉ điền các bước đó.
- `Command` của Symfony Console: bạn viết `execute()`, còn `run()` lo đọc tham số và gọi các bước theo thứ tự.
- `FormRequest` của Laravel: bạn viết `rules()`, có thể thêm `authorize()`. Phần kiểm tra và trả lỗi đã có sẵn.

:::

## Bài tập

1. Viết `BeverageMaker` với các bước đun nước, pha, rót, thêm topping. Topping là hook. Tạo trà và cà phê.
2. Viết lại bài trên bằng Strategy, truyền các bước khác nhau vào dưới dạng hàm. So sánh hai bản.
