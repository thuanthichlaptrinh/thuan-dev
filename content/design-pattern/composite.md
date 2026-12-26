---
title: "Composite"
description: "Xếp các object thành cây, và xử lý một phần tử đơn lẻ hay cả nhóm theo cùng một cách."
hint: "cấu trúc cây"
group: "structural"
order: 13
stage: 2
---

## Vấn đề

Bạn cần tính dung lượng thư mục. Thư mục chứa file và chứa cả thư mục khác, lồng nhau không biết bao nhiêu tầng. Nếu tách hai kiểu riêng, code phải liên tục hỏi "đây là file hay thư mục?".

## Ý tưởng

Cho file và thư mục cùng implement một interface có `size()`. File trả về dung lượng của nó. Thư mục cộng `size()` của các phần tử con. Đệ quy tự diễn ra nhờ đa hình.

## Các vai

- **Component:** `FileSystemItem`.
- **Leaf:** `FileItem`, không có con.
- **Composite:** `Folder`, chứa các component khác.

## Ví dụ

```java
// CompositeDemo.java
import java.util.ArrayList;
import java.util.List;

class CompositeDemo {
    public static void main(String[] args) {
        Folder images = new Folder("images")
                .add(new FileItem("logo.png", 30))
                .add(new FileItem("banner.png", 70));
        Folder root = new Folder("project")
                .add(new FileItem("readme.md", 5))
                .add(images);

        root.print("");
        System.out.println("Tổng: " + root.size() + " KB");
    }
}

interface FileSystemItem {
    int size();

    void print(String indent);
}

class FileItem implements FileSystemItem {
    private final String name;
    private final int size;

    FileItem(String name, int size) {
        this.name = name;
        this.size = size;
    }

    public int size() { return size; }

    public void print(String indent) { System.out.println(indent + name + " (" + size + ")"); }
}

class Folder implements FileSystemItem {
    private final String name;
    private final List<FileSystemItem> children = new ArrayList<>();

    Folder(String name) { this.name = name; }

    Folder add(FileSystemItem item) {
        children.add(item);
        return this;
    }

    public int size() { return children.stream().mapToInt(FileSystemItem::size).sum(); }

    public void print(String indent) {
        System.out.println(indent + name + "/ (" + size() + ")");
        children.forEach(child -> child.print(indent + "  "));
    }
}
```

```text
project/ (105)
  readme.md (5)
  images/ (100)
    logo.png (30)
    banner.png (70)
Tổng: 105 KB
```

```typescript
// composite-demo.ts
interface FileSystemItem {
  size(): number;
  print(indent?: string): void;
}

class FileItem implements FileSystemItem {
  readonly #name: string;
  readonly #size: number;

  constructor(name: string, size: number) {
    this.#name = name;
    this.#size = size;
  }

  size(): number {
    return this.#size;
  }

  print(indent = ''): void {
    console.log(`${indent}${this.#name} (${this.#size})`);
  }
}

class Folder implements FileSystemItem {
  readonly #name: string;
  readonly #children: FileSystemItem[] = [];

  constructor(name: string) {
    this.#name = name;
  }

  add(...items: FileSystemItem[]): this {
    this.#children.push(...items);
    return this;
  }

  size(): number {
    return this.#children.reduce((total, child) => total + child.size(), 0);
  }

  print(indent = ''): void {
    console.log(`${indent}${this.#name}/ (${this.size()})`);
    for (const child of this.#children) child.print(`${indent}  `);
  }
}

const images = new Folder('images').add(new FileItem('logo.png', 30), new FileItem('banner.png', 70));
const root = new Folder('project').add(new FileItem('readme.md', 5), images);

root.print();
console.log(`Tổng: ${root.size()} KB`);
```

```text
project/ (105)
  readme.md (5)
  images/ (100)
    logo.png (30)
    banner.png (70)
Tổng: 105 KB
```

```python
# composite_demo.py
from __future__ import annotations

from typing import Protocol


class FileSystemItem(Protocol):
    def size(self) -> int: ...

    def print(self, indent: str = "") -> None: ...


# Có đủ method là khớp Protocol, không cần khai báo kế thừa
class FileItem:
    def __init__(self, name: str, size: int) -> None:
        self._name = name
        self._size = size

    def size(self) -> int:
        return self._size

    def print(self, indent: str = "") -> None:
        print(f"{indent}{self._name} ({self._size})")


class Folder:
    def __init__(self, name: str) -> None:
        self._name = name
        self._children: list[FileSystemItem] = []

    def add(self, *items: FileSystemItem) -> Folder:
        self._children.extend(items)
        return self

    def size(self) -> int:
        return sum(child.size() for child in self._children)

    def print(self, indent: str = "") -> None:
        print(f"{indent}{self._name}/ ({self.size()})")
        for child in self._children:
            child.print(indent + "  ")


if __name__ == "__main__":
    images = Folder("images").add(FileItem("logo.png", 30), FileItem("banner.png", 70))
    root = Folder("project").add(FileItem("readme.md", 5), images)

    root.print()
    print(f"Tổng: {root.size()} KB")
```

```text
project/ (105)
  readme.md (5)
  images/ (100)
    logo.png (30)
    banner.png (70)
Tổng: 105 KB
```

```php
<?php
// composite-demo.php
declare(strict_types=1);

interface FileSystemItem
{
    public function size(): int;

    public function print(string $indent = ''): void;
}

final class FileItem implements FileSystemItem
{
    public function __construct(
        private readonly string $name,
        private readonly int $size,
    ) {
    }

    public function size(): int
    {
        return $this->size;
    }

    public function print(string $indent = ''): void
    {
        echo "{$indent}{$this->name} ({$this->size})\n";
    }
}

final class Folder implements FileSystemItem
{
    /** @var FileSystemItem[] */
    private array $children = [];

    public function __construct(private readonly string $name)
    {
    }

    public function add(FileSystemItem ...$items): static
    {
        array_push($this->children, ...$items);

        return $this;
    }

    public function size(): int
    {
        return array_sum(array_map(fn (FileSystemItem $child): int => $child->size(), $this->children));
    }

    public function print(string $indent = ''): void
    {
        echo "{$indent}{$this->name}/ ({$this->size()})\n";
        foreach ($this->children as $child) {
            $child->print($indent . '  ');
        }
    }
}

$images = (new Folder('images'))->add(new FileItem('logo.png', 30), new FileItem('banner.png', 70));
$root = (new Folder('project'))->add(new FileItem('readme.md', 5), $images);

$root->print();
echo "Tổng: {$root->size()} KB\n";
```

```text
project/ (105)
  readme.md (5)
  images/ (100)
    logo.png (30)
    banner.png (70)
Tổng: 105 KB
```

**Đặt `add()` ở đâu?** Ở đây `add()` chỉ có trong `Folder`, nên không thể gọi nhầm trên file. Nếu đưa lên interface chung, bên gọi khỏi cần phân biệt kiểu, nhưng `FileItem` sẽ phải có một `add()` vô nghĩa.

:::typescript

Khi cây chỉ là dữ liệu thuần, chẳng hạn JSON lấy từ API, code TypeScript thường dùng union kèm một hàm đệ quy thay cho class:

```typescript
type Item =
  | { kind: 'file'; name: string; size: number }
  | { kind: 'folder'; name: string; children: Item[] };

function sizeOf(item: Item): number {
  if (item.kind === 'file') return item.size;
  return item.children.reduce((total, child) => total + sizeOf(child), 0);
}
```

Cách này dễ thêm hàm mới, còn class dễ thêm loại phần tử mới.

:::

## Khi nào dùng

- Dữ liệu vốn có dạng cây: danh mục, menu, sơ đồ tổ chức, giao diện.
- Muốn bên gọi xử lý một phần tử và cả nhóm như nhau.

## Khi nào không nên dùng

- Dữ liệu chỉ có một tầng. Một danh sách là đủ.
- Các phần tử khác nhau quá nhiều, ép chung một interface sẽ gượng.
- Lưu ý: cần tránh tạo vòng lặp trong cây, nếu không đệ quy sẽ không dừng.

## Trong thực tế

:::java

- `java.awt.Container` vừa là một `Component`, vừa chứa các `Component` khác.
- Cây DOM của HTML/XML cũng có cấu trúc này.

:::

:::typescript

- **DOM:** phần tử và đoạn chữ đều là `Node`. Đọc `textContent` của một phần tử sẽ gom chữ của mọi node bên trong.
- **React:** một component có thể chứa component khác qua `children`, và cả cây được render theo cùng một cách.

:::

:::python

- `unittest.TestSuite` chứa các `TestCase` và cả `TestSuite` khác. Gọi `run()` trên một test hay cả bộ đều như nhau.
- `xml.etree.ElementTree.Element` vừa là một phần tử, vừa chứa các `Element` con.

:::

:::php

- **Symfony Form:** cả form lẫn từng ô nhập đều là `FormInterface`, nên một form có thể chứa form khác.
- **DOM extension:** phần tử và đoạn chữ đều là `DOMNode`. Đọc `textContent` của một phần tử sẽ gom chữ của mọi node bên trong.

:::

## Bài tập

1. Viết sơ đồ tổ chức: nhân viên và trưởng nhóm. Tính tổng lương của cả một nhánh.
2. Làm giỏ hàng có sản phẩm lẻ và combo. Combo được giảm 10% trên tổng giá các món bên trong, và có thể chứa combo khác.
