---
title: "Visitor"
description: "Thêm thao tác mới cho một họ class mà không phải sửa các class đó."
hint: "thêm thao tác mới cho một họ class"
group: "behavioral"
order: 22
stage: 3
---

## Vấn đề

Tài liệu gồm nhiều loại node: đoạn văn, hình ảnh. Bạn cần xuất HTML, đếm từ, rồi sau này xuất Markdown, kiểm tra chính tả...

Nếu mỗi thao tác là một method trong từng node, mọi node sẽ phình ra với những việc không liên quan nhau. Mỗi thao tác mới lại buộc bạn sửa tất cả các node.

## Ý tưởng

Đưa mỗi thao tác ra một class riêng gọi là visitor, có một method cho từng loại node. Node chỉ cần một method `accept(visitor)`, gọi ngược lại đúng method dành cho mình.

Kỹ thuật này gọi là **double dispatch**. Method được chạy phụ thuộc vào *hai* kiểu thật lúc chạy:

1. `node.accept(visitor)`: chọn theo kiểu thật của `node`.
2. Bên trong `accept`, node gọi `visitParagraph` hoặc `visitImage`: chọn theo kiểu thật của `visitor`.

:::java

Cần làm vậy vì Java chỉ chọn method theo kiểu thật của object được gọi. Với tham số, method nạp chồng được chọn theo kiểu khai báo, ngay lúc biên dịch.

:::

:::typescript

Cần làm vậy vì lúc chạy, JavaScript chỉ chọn method theo object được gọi. TypeScript cho khai báo nhiều chữ ký cho một method, nhưng phía sau vẫn chỉ có một hàm, nên không thể viết hai hàm `visit` riêng cho `Paragraph` và `Image`.

:::

:::python

Cần làm vậy vì Python chỉ chọn method theo object được gọi. Trong một class, viết hai method cùng tên `visit` thì cái sau đè lên cái trước.

:::

:::php

Cần làm vậy vì PHP chỉ chọn method theo object được gọi. PHP không cho khai báo hai method cùng tên `visit` với kiểu tham số khác nhau.

:::

## Các vai

- **Visitor:** `NodeVisitor`, có một method cho mỗi loại node.
- **Concrete Visitor:** `HtmlExporter`, `WordCounter`, mỗi class là một thao tác.
- **Element:** `Node`, khai báo `accept`.
- **Concrete Element:** `Paragraph`, `Image`.

## Ví dụ

```java
// VisitorDemo.java
import java.util.List;

class VisitorDemo {
    public static void main(String[] args) {
        List<Node> document = List.of(
                new Paragraph("Học pattern rất vui"),
                new Image("uml.png", "Sơ đồ lớp"));

        HtmlExporter exporter = new HtmlExporter();
        WordCounter counter = new WordCounter();

        int words = 0;
        for (Node node : document) {
            System.out.println(node.accept(exporter));
            words += node.accept(counter);
        }
        System.out.println("Số từ: " + words);
    }
}

interface NodeVisitor<R> {
    R visitParagraph(Paragraph paragraph);

    R visitImage(Image image);
}

interface Node {
    <R> R accept(NodeVisitor<R> visitor);
}

record Paragraph(String text) implements Node {
    public <R> R accept(NodeVisitor<R> visitor) { return visitor.visitParagraph(this); }
}

record Image(String url, String caption) implements Node {
    public <R> R accept(NodeVisitor<R> visitor) { return visitor.visitImage(this); }
}

class HtmlExporter implements NodeVisitor<String> {
    public String visitParagraph(Paragraph paragraph) { return "<p>" + paragraph.text() + "</p>"; }

    public String visitImage(Image image) {
        return "<img src=\"" + image.url() + "\" alt=\"" + image.caption() + "\">";
    }
}

class WordCounter implements NodeVisitor<Integer> {
    public Integer visitParagraph(Paragraph paragraph) { return count(paragraph.text()); }

    public Integer visitImage(Image image) { return count(image.caption()); }

    private int count(String text) { return text.split("\\s+").length; }
}
```

```text
<p>Học pattern rất vui</p>
<img src="uml.png" alt="Sơ đồ lớp">
Số từ: 7
```

```typescript
// visitor-demo.ts
interface NodeVisitor<R> {
  visitParagraph(paragraph: Paragraph): R;
  visitImage(image: Image): R;
}

interface Node {
  accept<R>(visitor: NodeVisitor<R>): R;
}

class Paragraph implements Node {
  readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  accept<R>(visitor: NodeVisitor<R>): R {
    return visitor.visitParagraph(this);
  }
}

class Image implements Node {
  readonly url: string;
  readonly caption: string;

  constructor(url: string, caption: string) {
    this.url = url;
    this.caption = caption;
  }

  accept<R>(visitor: NodeVisitor<R>): R {
    return visitor.visitImage(this);
  }
}

class HtmlExporter implements NodeVisitor<string> {
  visitParagraph(paragraph: Paragraph): string {
    return `<p>${paragraph.text}</p>`;
  }

  visitImage(image: Image): string {
    return `<img src="${image.url}" alt="${image.caption}">`;
  }
}

class WordCounter implements NodeVisitor<number> {
  visitParagraph(paragraph: Paragraph): number {
    return this.#count(paragraph.text);
  }

  visitImage(image: Image): number {
    return this.#count(image.caption);
  }

  #count(text: string): number {
    return text.split(/\s+/).length;
  }
}

const nodes: Node[] = [new Paragraph('Học pattern rất vui'), new Image('uml.png', 'Sơ đồ lớp')];

const exporter = new HtmlExporter();
const counter = new WordCounter();

let words = 0;
for (const node of nodes) {
  console.log(node.accept(exporter));
  words += node.accept(counter);
}
console.log(`Số từ: ${words}`);
```

```text
<p>Học pattern rất vui</p>
<img src="uml.png" alt="Sơ đồ lớp">
Số từ: 7
```

```python
# visitor_demo.py
from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, TypeVar

R = TypeVar("R")
R_co = TypeVar("R_co", covariant=True)


class NodeVisitor(Protocol[R_co]):
    def visit_paragraph(self, paragraph: Paragraph) -> R_co: ...

    def visit_image(self, image: Image) -> R_co: ...


class Node(Protocol):
    def accept(self, visitor: NodeVisitor[R]) -> R: ...


@dataclass(frozen=True)
class Paragraph:
    text: str

    def accept(self, visitor: NodeVisitor[R]) -> R:
        return visitor.visit_paragraph(self)


@dataclass(frozen=True)
class Image:
    url: str
    caption: str

    def accept(self, visitor: NodeVisitor[R]) -> R:
        return visitor.visit_image(self)


# Có đủ hai method nên khớp với NodeVisitor[str], không cần kế thừa
class HtmlExporter:
    def visit_paragraph(self, paragraph: Paragraph) -> str:
        return f"<p>{paragraph.text}</p>"

    def visit_image(self, image: Image) -> str:
        return f'<img src="{image.url}" alt="{image.caption}">'


class WordCounter:
    def visit_paragraph(self, paragraph: Paragraph) -> int:
        return len(paragraph.text.split())

    def visit_image(self, image: Image) -> int:
        return len(image.caption.split())


document: list[Node] = [Paragraph("Học pattern rất vui"), Image("uml.png", "Sơ đồ lớp")]

exporter = HtmlExporter()
counter = WordCounter()

words = 0
for node in document:
    print(node.accept(exporter))
    words += node.accept(counter)
print(f"Số từ: {words}")
```

```text
<p>Học pattern rất vui</p>
<img src="uml.png" alt="Sơ đồ lớp">
Số từ: 7
```

```php
<?php
// visitor-demo.php
declare(strict_types=1);

interface NodeVisitor
{
    public function visitParagraph(Paragraph $paragraph): mixed;

    public function visitImage(Image $image): mixed;
}

interface Node
{
    public function accept(NodeVisitor $visitor): mixed;
}

final readonly class Paragraph implements Node
{
    public function __construct(public string $text) {}

    public function accept(NodeVisitor $visitor): mixed
    {
        return $visitor->visitParagraph($this);
    }
}

final readonly class Image implements Node
{
    public function __construct(
        public string $url,
        public string $caption,
    ) {}

    public function accept(NodeVisitor $visitor): mixed
    {
        return $visitor->visitImage($this);
    }
}

// PHP không có generic, nhưng class hiện thực được khai báo kiểu trả về hẹp hơn mixed
final class HtmlExporter implements NodeVisitor
{
    public function visitParagraph(Paragraph $paragraph): string
    {
        return "<p>{$paragraph->text}</p>";
    }

    public function visitImage(Image $image): string
    {
        return "<img src=\"{$image->url}\" alt=\"{$image->caption}\">";
    }
}

final class WordCounter implements NodeVisitor
{
    public function visitParagraph(Paragraph $paragraph): int
    {
        return $this->countWords($paragraph->text);
    }

    public function visitImage(Image $image): int
    {
        return $this->countWords($image->caption);
    }

    private function countWords(string $text): int
    {
        return count(explode(' ', $text));
    }
}

$document = [new Paragraph('Học pattern rất vui'), new Image('uml.png', 'Sơ đồ lớp')];

$exporter = new HtmlExporter();
$counter = new WordCounter();

$words = 0;
foreach ($document as $node) {
    echo $node->accept($exporter), "\n";
    $words += $node->accept($counter);
}
echo "Số từ: {$words}\n";
```

```text
<p>Học pattern rất vui</p>
<img src="uml.png" alt="Sơ đồ lớp">
Số từ: 7
```

## Khi nào dùng

- Các loại node **ổn định**, còn thao tác thì **hay thêm mới**. Cây cú pháp của trình biên dịch là ví dụ điển hình.
- Muốn gom code của một thao tác về một chỗ, thay vì rải khắp các node.

## Khi nào không nên dùng

- Loại node hay thay đổi. Thêm một loại node là phải sửa *mọi* visitor.
- Chỉ có một hai thao tác. Method đa hình thông thường đơn giản hơn.

Đây là sự đánh đổi cốt lõi:

| | Thêm loại node | Thêm thao tác |
|---|---|---|
| Method đa hình | Dễ: thêm một class | Khó: sửa mọi node |
| Visitor | Khó: sửa mọi visitor | Dễ: thêm một class |

:::java

**Cách hiện đại:** từ Java 21, pattern matching cho `switch` là tính năng chính thức. Bạn khai báo `Node` là `sealed interface`, rồi viết mỗi thao tác là một method chứa `switch` theo kiểu của node. Trình biên dịch sẽ báo lỗi nếu bạn quên một loại, nên không cần `accept` nữa. Java 17 đã có `sealed`, nhưng `switch` theo kiểu mới chỉ ở dạng thử nghiệm (preview).

:::

:::typescript

**Cách gọn hơn:** trong TypeScript, người ta thường dùng discriminated union. Node chỉ là dữ liệu, mỗi thao tác là một hàm chứa `switch`:

```typescript
type DocNode =
  | { kind: 'paragraph'; text: string }
  | { kind: 'image'; url: string; caption: string };

function toHtml(node: DocNode): string {
  switch (node.kind) {
    case 'paragraph':
      return `<p>${node.text}</p>`;
    case 'image':
      return `<img src="${node.url}" alt="${node.caption}">`;
  }
}
```

Vì hàm khai báo trả về `string`, trình biên dịch ở chế độ `strict` sẽ báo lỗi nếu bạn quên một loại node. Không cần `accept` nữa.

:::

:::python

**Cách gọn hơn:** `functools.singledispatch` chọn hàm theo kiểu của tham số đầu tiên, nên node không cần `accept`:

```python
from functools import singledispatch


@singledispatch
def to_html(node: object) -> str:
    raise TypeError(f"Chưa hỗ trợ {type(node).__name__}")


@to_html.register
def _(node: Paragraph) -> str:
    return f"<p>{node.text}</p>"


@to_html.register
def _(node: Image) -> str:
    return f'<img src="{node.url}" alt="{node.caption}">'
```

Từ Python 3.10, bạn cũng có thể viết mỗi thao tác là một hàm chứa `match`.

:::

:::php

**Cách gọn hơn:** mỗi thao tác là một hàm chứa `match (true)`, node không cần `accept`:

```php
<?php
function toHtml(Node $node): string
{
    return match (true) {
        $node instanceof Paragraph => "<p>{$node->text}</p>",
        $node instanceof Image => "<img src=\"{$node->url}\" alt=\"{$node->caption}\">",
    };
}
```

Quên một loại node thì `match` ném `UnhandledMatchError`, nhưng chỉ khi chạy tới. Muốn biết sớm hơn thì viết test hoặc dùng Visitor: thiếu một method là PHP báo lỗi ngay khi nạp class.

:::

## Trong thực tế

:::java

- **`FileVisitor` với `Files.walkFileTree()`:** bạn viết việc cần làm với mỗi file và thư mục, JDK lo phần duyệt cây. Nó không dùng double dispatch đầy đủ như bản GoF.
- **`ElementVisitor` trong `javax.lang.model.element`:** dùng khi viết annotation processor, có đúng cặp `accept` và `visit`.

:::

:::typescript

- **Plugin của Babel:** trả về một object `visitor`, mỗi method mang tên một loại node như `Identifier`. Babel lo phần duyệt cây.
- **Rule của ESLint:** cũng là một object có method theo tên loại node. Cả hai chọn method theo tên trong `node.type`, không dùng `accept`.

:::

:::python

- **`ast.NodeVisitor`:** bạn viết `visit_FunctionDef`, `visit_Call`... cho loại node mình quan tâm. Nó tìm method theo tên class của node, nên node không cần `accept`.
- **`ast.NodeTransformer`:** giống trên, nhưng giá trị trả về sẽ thay thế node cũ trong cây.

:::

:::php

- **`NodeVisitor` của thư viện `nikic/php-parser`:** bạn viết `enterNode()` và `leaveNode()`, còn `NodeTraverser` lo phần duyệt cây cú pháp. Nhiều công cụ phân tích code PHP dùng thư viện này, như PHPStan.
- **`NodeVisitorInterface` của Twig:** cho phép extension đọc hoặc sửa cây cú pháp của template trước khi biên dịch.

:::

## Bài tập

1. Thêm visitor `MarkdownExporter`. Xác nhận bạn không phải sửa `Paragraph` hay `Image`.
2. Thêm loại node `Heading`. Đếm số class phải sửa, rồi đối chiếu với bảng đánh đổi ở trên.
