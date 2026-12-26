---
title: "Factory Method"
description: "Class cha định nghĩa quy trình và một method tạo object, class con quyết định tạo object cụ thể nào."
hint: "để class con quyết định tạo gì"
group: "creational"
order: 3
stage: 1
---

## Vấn đề

Chức năng xuất báo cáo luôn gồm các bước giống nhau: tạo file, ghi nội dung, báo kết quả. Chỉ loại file là khác. Nếu quy trình tự tạo từng loại, nó bị buộc chặt vào các class cụ thể:

```java
class ReportExporter {
    void export(String type, String content) {
        String result;
        if (type.equals("PDF")) {
            result = new PdfFile().render(content);
        } else {
            result = new CsvFile().render(content);
        }
        System.out.println("Đã xuất " + result);
    }
}

class PdfFile {
    String render(String content) { return "[PDF] " + content; }
}

class CsvFile {
    String render(String content) { return "[CSV] " + content; }
}
```

```typescript
class ReportExporter {
  export(type: string, content: string): void {
    let result: string;
    if (type === 'PDF') {
      result = new PdfFile().render(content);
    } else {
      result = new CsvFile().render(content);
    }
    console.log(`Đã xuất ${result}`);
  }
}

class PdfFile {
  render(content: string): string {
    return `[PDF] ${content}`;
  }
}

class CsvFile {
  render(content: string): string {
    return `[CSV] ${content}`;
  }
}
```

```python
class ReportExporter:
    def export(self, kind: str, content: str) -> None:
        if kind == "PDF":
            result = PdfFile().render(content)
        else:
            result = CsvFile().render(content)
        print(f"Đã xuất {result}")


class PdfFile:
    def render(self, content: str) -> str:
        return f"[PDF] {content}"


class CsvFile:
    def render(self, content: str) -> str:
        return f"[CSV] {content}"
```

```php
<?php

class ReportExporter
{
    public function export(string $type, string $content): void
    {
        if ($type === 'PDF') {
            $result = (new PdfFile())->render($content);
        } else {
            $result = (new CsvFile())->render($content);
        }
        echo "Đã xuất $result\n";
    }
}

class PdfFile
{
    public function render(string $content): string
    {
        return "[PDF] $content";
    }
}

class CsvFile
{
    public function render(string $content): string
    {
        return "[CSV] $content";
    }
}
```

## Ý tưởng

Thay việc tạo object trực tiếp bằng lời gọi tới một method trừu tượng, ví dụ `createDocument()`. Quy trình chung nằm ở class cha. Mỗi class con override method đó để trả về loại sản phẩm của mình.

## Các vai

- **Product** (interface sản phẩm): `Document`
- **Concrete Product:** `PdfDocument`, `CsvDocument`
- **Creator** (chứa quy trình và factory method): `ReportExporter`
- **Concrete Creator:** `PdfExporter`, `CsvExporter`

## Ví dụ

```java
// FactoryMethodDemo.java
import java.util.List;

class FactoryMethodDemo {
    public static void main(String[] args) {
        List<ReportExporter> exporters = List.of(new PdfExporter(), new CsvExporter());
        for (ReportExporter exporter : exporters) {
            exporter.export("Doanh thu");
        }
    }
}

interface Document {
    String render(String content);
}

class PdfDocument implements Document {
    public String render(String content) { return "[PDF] " + content; }
}

class CsvDocument implements Document {
    public String render(String content) { return "[CSV] " + content; }
}

abstract class ReportExporter {
    // Quy trình chung, không biết đang dùng loại Document nào
    void export(String content) {
        Document document = createDocument();
        System.out.println("Đã xuất " + document.render(content));
    }

    // Đây là factory method
    protected abstract Document createDocument();
}

class PdfExporter extends ReportExporter {
    protected Document createDocument() { return new PdfDocument(); }
}

class CsvExporter extends ReportExporter {
    protected Document createDocument() { return new CsvDocument(); }
}
```

```text
Đã xuất [PDF] Doanh thu
Đã xuất [CSV] Doanh thu
```

```typescript
// factory-method-demo.ts
interface Document {
  render(content: string): string;
}

class PdfDocument implements Document {
  render(content: string): string {
    return `[PDF] ${content}`;
  }
}

class CsvDocument implements Document {
  render(content: string): string {
    return `[CSV] ${content}`;
  }
}

abstract class ReportExporter {
  // Quy trình chung, không biết đang dùng loại Document nào
  export(content: string): void {
    const document = this.createDocument();
    console.log(`Đã xuất ${document.render(content)}`);
  }

  // Đây là factory method
  protected abstract createDocument(): Document;
}

class PdfExporter extends ReportExporter {
  protected createDocument(): Document {
    return new PdfDocument();
  }
}

class CsvExporter extends ReportExporter {
  protected createDocument(): Document {
    return new CsvDocument();
  }
}

const exporters: ReportExporter[] = [new PdfExporter(), new CsvExporter()];
for (const exporter of exporters) {
  exporter.export('Doanh thu');
}
```

```text
Đã xuất [PDF] Doanh thu
Đã xuất [CSV] Doanh thu
```

```python
# factory_method_demo.py
from abc import ABC, abstractmethod
from typing import Protocol


class Document(Protocol):
    def render(self, content: str) -> str: ...


class PdfDocument:
    def render(self, content: str) -> str:
        return f"[PDF] {content}"


class CsvDocument:
    def render(self, content: str) -> str:
        return f"[CSV] {content}"


class ReportExporter(ABC):
    # Quy trình chung, không biết đang dùng loại Document nào
    def export(self, content: str) -> None:
        document = self.create_document()
        print(f"Đã xuất {document.render(content)}")

    # Đây là factory method
    @abstractmethod
    def create_document(self) -> Document: ...


class PdfExporter(ReportExporter):
    def create_document(self) -> Document:
        return PdfDocument()


class CsvExporter(ReportExporter):
    def create_document(self) -> Document:
        return CsvDocument()


if __name__ == "__main__":
    for exporter in (PdfExporter(), CsvExporter()):
        exporter.export("Doanh thu")
```

```text
Đã xuất [PDF] Doanh thu
Đã xuất [CSV] Doanh thu
```

```php
<?php
// factory-method-demo.php
declare(strict_types=1);

interface Document
{
    public function render(string $content): string;
}

class PdfDocument implements Document
{
    public function render(string $content): string
    {
        return "[PDF] $content";
    }
}

class CsvDocument implements Document
{
    public function render(string $content): string
    {
        return "[CSV] $content";
    }
}

abstract class ReportExporter
{
    // Quy trình chung, không biết đang dùng loại Document nào
    public function export(string $content): void
    {
        $document = $this->createDocument();
        echo "Đã xuất {$document->render($content)}\n";
    }

    // Đây là factory method
    abstract protected function createDocument(): Document;
}

class PdfExporter extends ReportExporter
{
    protected function createDocument(): Document
    {
        return new PdfDocument();
    }
}

class CsvExporter extends ReportExporter
{
    protected function createDocument(): Document
    {
        return new CsvDocument();
    }
}

foreach ([new PdfExporter(), new CsvExporter()] as $exporter) {
    $exporter->export('Doanh thu');
}
```

```text
Đã xuất [PDF] Doanh thu
Đã xuất [CSV] Doanh thu
```

Thêm định dạng Excel nghĩa là thêm `ExcelDocument` và `ExcelExporter`. `ReportExporter` giữ nguyên.

## Ba thứ cùng có chữ "factory"

:::java

| Tên | Là gì | Ví dụ |
|---|---|---|
| **Factory Method** (GoF) | Method được class con override để chọn loại object | `createDocument()` ở trên |
| **Simple Factory** | Một class có method chứa `switch` để tạo object. Không thuộc 23 pattern GoF nhưng rất hay dùng | `DocumentFactory.create("PDF")` |
| **Static factory method** | Method static trả về instance, thay cho constructor | `List.of(...)`, `Integer.valueOf(5)` |

:::

:::typescript

| Tên | Là gì | Ví dụ |
|---|---|---|
| **Factory Method** (GoF) | Method được class con override để chọn loại object | `createDocument()` ở trên |
| **Simple Factory** | Một hàm nhận tên loại rồi tạo object tương ứng. Không thuộc 23 pattern GoF nhưng rất hay dùng | `makeDocument('PDF')` |
| **Static factory method** | Method static trả về instance, thay cho constructor | `Array.from(...)`, `Promise.resolve(5)` |

:::

:::python

| Tên | Là gì | Ví dụ |
|---|---|---|
| **Factory Method** (GoF) | Method được class con override để chọn loại object | `create_document()` ở trên |
| **Simple Factory** | Một hàm nhận tên loại rồi tạo object tương ứng. Không thuộc 23 pattern GoF nhưng rất hay dùng | `make_document("PDF")` |
| **Static factory method** | `@classmethod` trả về instance, là một cách tạo khác bên cạnh `__init__` | `dict.fromkeys(...)`, `datetime.fromtimestamp(...)` |

:::

:::php

| Tên | Là gì | Ví dụ |
|---|---|---|
| **Factory Method** (GoF) | Method được class con override để chọn loại object | `createDocument()` ở trên |
| **Simple Factory** | Một hàm nhận tên loại rồi tạo object tương ứng. Không thuộc 23 pattern GoF nhưng rất hay dùng | `makeDocument('PDF')` |
| **Static factory method** | Method static trả về instance, thay cho constructor | `DateTimeImmutable::createFromFormat(...)` |

:::

Simple Factory trông như thế này:

```java
class DocumentFactory {
    static Document create(String type) {
        return switch (type) {
            case "PDF" -> content -> "[PDF] " + content;
            case "CSV" -> content -> "[CSV] " + content;
            default -> throw new IllegalArgumentException("Không hỗ trợ: " + type);
        };
    }
}

interface Document {
    String render(String content);
}
```

```typescript
function makeDocument(type: 'PDF' | 'CSV'): Document {
  switch (type) {
    case 'PDF':
      return new PdfDocument();
    case 'CSV':
      return new CsvDocument();
  }
}
```

```python
DOCUMENTS = {"PDF": PdfDocument, "CSV": CsvDocument}


def make_document(kind: str) -> Document:
    if kind not in DOCUMENTS:
        raise ValueError(f"Không hỗ trợ: {kind}")
    return DOCUMENTS[kind]()
```

```php
<?php

function makeDocument(string $type): Document
{
    return match ($type) {
        'PDF' => new PdfDocument(),
        'CSV' => new CsvDocument(),
        default => throw new InvalidArgumentException("Không hỗ trợ: $type"),
    };
}
```

Thêm loại mới vẫn phải sửa factory này, nhưng chỉ ở một chỗ. Với nhiều dự án, vậy là đủ.

## Khi nào dùng

- Class cha có quy trình chung nhưng chưa biết trước phải tạo loại object nào.
- Viết thư viện hoặc framework và muốn người dùng cắm loại object của họ vào bằng kế thừa.

## Khi nào không nên dùng

- Chỉ cần gom việc tạo object về một chỗ. Simple Factory gọn hơn.
- Phải tạo cả một nhánh class con chỉ để đổi một object. Truyền object đó, hoặc một hàm tạo ra nó, qua constructor thường đơn giản hơn.

:::java

Trong Java, hàm tạo đó là một `Supplier<Document>`, ví dụ `new ReportExporter(PdfDocument::new)`. Khi đó không cần `PdfExporter` và `CsvExporter` nữa.

:::

:::typescript

Trong TypeScript, hàm là giá trị bình thường nên cách này rất hay gặp. Khi đó không cần `PdfExporter` và `CsvExporter` nữa:

```typescript
function exportReport(content: string, createDocument: () => Document): void {
  console.log(`Đã xuất ${createDocument().render(content)}`);
}

exportReport('Doanh thu', () => new PdfDocument());
```

:::

:::python

Trong Python, bản thân class đã gọi được như hàm nên truyền thẳng class là xong. Khi đó không cần `PdfExporter` và `CsvExporter` nữa:

```python
def export_report(content: str, create_document: Callable[[], Document]) -> None:
    print(f"Đã xuất {create_document().render(content)}")


export_report("Doanh thu", PdfDocument)
```

:::

:::php

Trong PHP, hàm tạo đó là một `Closure`. Khi đó không cần `PdfExporter` và `CsvExporter` nữa:

```php
<?php

function exportReport(string $content, Closure $createDocument): void
{
    echo "Đã xuất {$createDocument()->render($content)}\n";
}

exportReport('Doanh thu', fn (): Document => new PdfDocument());
```

:::

## Trong thực tế

:::java

- `Collection.iterator()`: mỗi loại collection trả về loại `Iterator` riêng của nó.
- `java.util.concurrent.ThreadFactory.newThread(...)`: cho phép tự quyết định cách tạo thread. Biến thể này dùng composition, không dùng kế thừa.
- Spring: `FactoryBean<T>.getObject()` cho phép bạn tự viết cách tạo một bean.

:::

:::typescript

- `[Symbol.iterator]()`: `Array`, `Map`, `Set` đều có method này, mỗi loại trả về iterator riêng của nó.
- `http.Agent` của Node.js: kế thừa và ghi đè `createConnection()` để tự quyết định loại kết nối, phần còn lại của agent giữ nguyên.

:::

:::python

- `__iter__()`: mỗi loại collection trả về loại iterator riêng của nó.
- `FormView` của Django: ghi đè `get_form()` để tự quyết định form nào được tạo, phần xử lý request giữ nguyên.
- `logging.setLogRecordFactory(...)`: cho phép tự quyết định cách tạo `LogRecord`. Biến thể này truyền vào một hàm, không dùng kế thừa.

:::

:::php

- `IteratorAggregate::getIterator()`: mỗi class tự quyết định trả về loại iterator nào.
- Eloquent của Laravel: ghi đè `newCollection()` trong model để kết quả truy vấn dùng loại collection của riêng bạn.

:::

## Bài tập

1. Viết `Dialog` có method `show()` và factory method `createButton()`. Tạo `WindowsDialog` và `MacDialog`.
2. Viết lại ví dụ xuất báo cáo bằng cách truyền một hàm tạo `Document` vào `ReportExporter`. So sánh số class và cho biết bạn thích cách nào hơn, vì sao.
