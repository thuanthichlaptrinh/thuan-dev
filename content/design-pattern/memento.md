---
title: "Memento"
description: "Lưu lại trạng thái của một object để khôi phục sau này, mà không làm lộ chi tiết bên trong nó."
hint: "lưu và khôi phục trạng thái"
group: "behavioral"
order: 19
stage: 3
---

## Vấn đề

Trình soạn thảo cần nút Undo. Cách dễ nghĩ tới là để class lịch sử đọc hết các trường của `Editor` rồi ghi ngược lại khi cần. Nhưng như vậy `Editor` phải cho bên ngoài đọc và ghi mọi trường, mất đóng gói. Thêm trường mới vào `Editor` thì class lịch sử cũng phải sửa.

## Ý tưởng

Để chính `Editor` tự tạo bản chụp (snapshot) và tự khôi phục từ bản chụp. Nơi giữ lịch sử chỉ cất bản chụp, không đọc nội dung bên trong.

## Các vai

- **Originator:** `Editor`, tạo và khôi phục bản chụp.
- **Memento:** `Snapshot`, bất biến, nội dung chỉ dành cho `Editor`.
- **Caretaker:** `History`, cất giữ bản chụp mà không mở ra xem.

## Ví dụ

```java
// MementoDemo.java
import java.util.ArrayDeque;
import java.util.Deque;

class MementoDemo {
    public static void main(String[] args) {
        Editor editor = new Editor();
        History history = new History();

        history.push(editor.save());
        editor.type("Xin chào");

        history.push(editor.save());
        editor.type(" thế giới");
        System.out.println(editor);

        editor.restore(history.pop());
        System.out.println(editor);

        editor.restore(history.pop());
        System.out.println(editor);
    }
}

class Editor {
    private String content = "";
    private int cursor = 0;

    void type(String text) {
        content = content.substring(0, cursor) + text + content.substring(cursor);
        cursor += text.length();
    }

    Snapshot save() { return new Snapshot(content, cursor); }

    void restore(Snapshot snapshot) {
        content = snapshot.content;
        cursor = snapshot.cursor;
    }

    @Override
    public String toString() { return "\"" + content + "\", con trỏ ở " + cursor; }

    // Các trường là private: Editor đọc được vì là class bao ngoài, History thì không
    static final class Snapshot {
        private final String content;
        private final int cursor;

        private Snapshot(String content, int cursor) {
            this.content = content;
            this.cursor = cursor;
        }
    }
}

class History {
    private final Deque<Editor.Snapshot> snapshots = new ArrayDeque<>();

    void push(Editor.Snapshot snapshot) { snapshots.push(snapshot); }

    Editor.Snapshot pop() { return snapshots.pop(); }
}
```

```text
"Xin chào thế giới", con trỏ ở 17
"Xin chào", con trỏ ở 8
"", con trỏ ở 0
```

```typescript
// memento-demo.ts
interface EditorState {
  readonly content: string;
  readonly cursor: number;
}

// Chỉ Editor dùng hàm này. Khi tách module, đừng export nó
let readState: (snapshot: Snapshot) => EditorState;

class Snapshot {
  readonly #state: EditorState;

  constructor(state: EditorState) {
    this.#state = state;
  }

  // Khối static nằm trong class nên đọc được #state, bên ngoài thì không
  static {
    readState = (snapshot) => snapshot.#state;
  }
}

class Editor {
  #content = '';
  #cursor = 0;

  type(text: string): void {
    this.#content = this.#content.slice(0, this.#cursor) + text + this.#content.slice(this.#cursor);
    this.#cursor += text.length;
  }

  save(): Snapshot {
    return new Snapshot({ content: this.#content, cursor: this.#cursor });
  }

  restore(snapshot: Snapshot): void {
    const { content, cursor } = readState(snapshot);
    this.#content = content;
    this.#cursor = cursor;
  }

  toString(): string {
    return `"${this.#content}", con trỏ ở ${this.#cursor}`;
  }
}

class History {
  readonly #snapshots: Snapshot[] = [];

  push(snapshot: Snapshot): void {
    this.#snapshots.push(snapshot);
  }

  pop(): Snapshot | undefined {
    return this.#snapshots.pop();
  }
}

const editor = new Editor();
const history = new History();

function undo(): void {
  const snapshot = history.pop();
  if (snapshot) editor.restore(snapshot);
}

history.push(editor.save());
editor.type('Xin chào');

history.push(editor.save());
editor.type(' thế giới');
console.log(editor.toString());

undo();
console.log(editor.toString());

undo();
console.log(editor.toString());
```

```text
"Xin chào thế giới", con trỏ ở 17
"Xin chào", con trỏ ở 8
"", con trỏ ở 0
```

```python
# memento_demo.py
from dataclasses import dataclass


# Dấu _ ở đầu tên là quy ước: chỉ Editor được đọc các trường này
@dataclass(frozen=True)
class Snapshot:
    _content: str
    _cursor: int


class Editor:
    def __init__(self) -> None:
        self._content = ""
        self._cursor = 0

    def type(self, text: str) -> None:
        self._content = self._content[:self._cursor] + text + self._content[self._cursor:]
        self._cursor += len(text)

    def save(self) -> Snapshot:
        return Snapshot(self._content, self._cursor)

    def restore(self, snapshot: Snapshot) -> None:
        self._content = snapshot._content
        self._cursor = snapshot._cursor

    def __str__(self) -> str:
        return f'"{self._content}", con trỏ ở {self._cursor}'


class History:
    def __init__(self) -> None:
        self._snapshots: list[Snapshot] = []

    def push(self, snapshot: Snapshot) -> None:
        self._snapshots.append(snapshot)

    def pop(self) -> Snapshot:
        return self._snapshots.pop()


editor = Editor()
history = History()

history.push(editor.save())
editor.type("Xin chào")

history.push(editor.save())
editor.type(" thế giới")
print(editor)

editor.restore(history.pop())
print(editor)

editor.restore(history.pop())
print(editor)
```

```text
"Xin chào thế giới", con trỏ ở 17
"Xin chào", con trỏ ở 8
"", con trỏ ở 0
```

```php
<?php
// memento-demo.php
declare(strict_types=1);

/** @internal Chỉ Editor nên đọc các trường này */
final readonly class Snapshot
{
    public function __construct(
        public string $content,
        public int $cursor,
    ) {}
}

final class Editor
{
    private string $content = '';
    private int $cursor = 0;

    public function type(string $text): void
    {
        $this->content = mb_substr($this->content, 0, $this->cursor)
            . $text
            . mb_substr($this->content, $this->cursor);
        $this->cursor += mb_strlen($text);
    }

    public function save(): Snapshot
    {
        return new Snapshot($this->content, $this->cursor);
    }

    public function restore(Snapshot $snapshot): void
    {
        $this->content = $snapshot->content;
        $this->cursor = $snapshot->cursor;
    }

    public function __toString(): string
    {
        return "\"{$this->content}\", con trỏ ở {$this->cursor}";
    }
}

final class History
{
    /** @var Snapshot[] */
    private array $snapshots = [];

    public function push(Snapshot $snapshot): void
    {
        $this->snapshots[] = $snapshot;
    }

    public function pop(): ?Snapshot
    {
        return array_pop($this->snapshots);
    }
}

$editor = new Editor();
$history = new History();

$history->push($editor->save());
$editor->type('Xin chào');

$history->push($editor->save());
$editor->type(' thế giới');
echo $editor, "\n";

$editor->restore($history->pop());
echo $editor, "\n";

$editor->restore($history->pop());
echo $editor, "\n";
```

```text
"Xin chào thế giới", con trỏ ở 17
"Xin chào", con trỏ ở 8
"", con trỏ ở 0
```

:::typescript

Class bao ngoài trong Java đọc được trường riêng của class bên trong. TypeScript không có điều đó, nên ví dụ phải nhờ tới hàm `readState`. Trường `#state` được bảo vệ cả lúc chạy, còn từ khóa `private` chỉ được kiểm tra lúc biên dịch.

:::

:::python

Python không chặn việc đọc `snapshot._content` từ bên ngoài. Đóng gói ở đây dựa vào quy ước, và thường vậy là đủ. `frozen=True` lo phần còn lại: bản chụp không bị gán lại trường do sơ ý.

:::

:::php

PHP không có cách mở trường cho riêng một class khác đọc, nên các trường của `Snapshot` là `public`. Bù lại, `readonly` bảo đảm không ai sửa được bản chụp, còn `@internal` nhắc rằng chỉ `Editor` nên đọc nó.

:::

## Khi nào dùng

- Cần undo, checkpoint, hoặc quay lại trạng thái cũ khi thao tác thất bại.
- Muốn lưu trạng thái mà vẫn giữ đóng gói.

## Khi nào không nên dùng

- Trạng thái lớn và chụp thường xuyên, vì tốn bộ nhớ. Nên giới hạn số bản chụp hoặc chỉ lưu phần thay đổi.
- Object vốn đã bất biến. Chỉ cần giữ tham chiếu tới bản cũ là xong.

Lưu ý: nếu trạng thái chứa object sửa được, chẳng hạn một danh sách, bản chụp phải sao chép nó. Nếu không, sửa bản hiện tại sẽ làm hỏng luôn bản chụp.

**Khác undo bằng Command thế nào?** Command lưu *thao tác* và chạy thao tác ngược lại, tốn ít bộ nhớ nhưng phải viết được phép đảo ngược. Memento lưu *trạng thái*, dễ viết hơn nhưng tốn bộ nhớ hơn. Hai pattern hay đi cùng nhau: mỗi command giữ một memento để hoàn tác.

## Trong thực tế

:::java

- **`java.sql.Savepoint`:** đánh dấu một điểm trong transaction để `rollback` về. Ý tưởng tương tự Memento, còn trạng thái do database giữ.
- **`StateEditable` và `StateEdit` trong Swing** (`javax.swing.undo`): object tự ghi và tự khôi phục trạng thái của mình để phục vụ undo.

:::

:::typescript

- **`history.pushState(state, ...)` của trình duyệt:** trình duyệt cất giữ `state` và trả lại qua sự kiện `popstate` khi người dùng bấm Back. Nó không cần hiểu bên trong có gì.
- **Redux DevTools:** quay lại trạng thái cũ được vì Redux không sửa state tại chỗ. Mỗi state cũ tự nó đã là một bản chụp.

:::

:::python

- **`random.getstate()` và `random.setstate()`:** lấy ra rồi khôi phục trạng thái của bộ sinh số ngẫu nhiên. Tài liệu chỉ gọi đó là một object, bạn không cần biết bên trong.
- **`__getstate__()` và `__setstate__()`:** object tự quyết định `pickle` sẽ lưu gì và khôi phục ra sao.

:::

:::php

- **`__serialize()` và `__unserialize()`:** object tự quyết định `serialize()` sẽ lưu gì và khôi phục ra sao.
- **Transaction lồng nhau của Laravel:** `DB::transaction()` bên trong một transaction khác dùng savepoint để quay về đúng điểm đó. Ý tưởng tương tự Memento, còn trạng thái do database giữ.

:::

## Bài tập

1. Giới hạn `History` còn tối đa 10 bản chụp, bỏ bản cũ nhất khi đầy.
2. Thêm Redo bằng một stack thứ hai.
   - Trước khi undo, hãy `save()` trạng thái hiện tại vào stack redo. Nếu không, bạn không còn gì để quay lại.
   - Khi redo thì làm ngược lại: lưu trạng thái hiện tại vào stack undo.
   - Khi người dùng gõ nội dung mới sau khi undo, stack redo phải bị xóa.
