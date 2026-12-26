---
title: "Command"
description: "Đóng gói một hành động thành object, để có thể lưu lại, xếp hàng, hoàn tác hay chạy sau."
hint: "biến hành động thành object"
group: "behavioral"
order: 10
stage: 2
---

## Vấn đề

Trình soạn thảo cần undo và redo. Nếu nút bấm gọi thẳng `editor.append("abc")` thì sau đó không còn dấu vết gì để biết phải hoàn tác điều gì.

## Ý tưởng

Mỗi hành động là một object có `execute()` và `undo()`, tự nhớ thông tin cần để hoàn tác. Nơi kích hoạt chỉ cần giữ danh sách các command, không cần biết bên trong chúng làm gì.

## Các vai

- **Command:** interface `Command`.
- **Concrete Command:** `AppendCommand`, `ClearCommand`.
- **Receiver:** `TextEditor`, nơi làm việc thật.
- **Invoker:** `CommandHistory`, chạy và ghi nhớ command.

## Ví dụ

```java
// CommandDemo.java
import java.util.ArrayDeque;
import java.util.Deque;

class CommandDemo {
    public static void main(String[] args) {
        TextEditor editor = new TextEditor();
        CommandHistory history = new CommandHistory();

        history.run(new AppendCommand(editor, "Xin "));
        history.run(new AppendCommand(editor, "chào"));
        System.out.println("Sau khi gõ: [" + editor.text() + "]");

        history.run(new ClearCommand(editor));
        System.out.println("Sau khi xóa: [" + editor.text() + "]");

        history.undo();
        System.out.println("Undo: [" + editor.text() + "]");
        history.undo();
        System.out.println("Undo: [" + editor.text() + "]");
        history.redo();
        System.out.println("Redo: [" + editor.text() + "]");
    }
}

interface Command {
    void execute();

    void undo();
}

class TextEditor {
    private final StringBuilder content = new StringBuilder();

    void append(String text) { content.append(text); }

    void removeLast(int count) { content.setLength(content.length() - count); }

    void clear() { content.setLength(0); }

    String text() { return content.toString(); }
}

class AppendCommand implements Command {
    private final TextEditor editor;
    private final String text;

    AppendCommand(TextEditor editor, String text) {
        this.editor = editor;
        this.text = text;
    }

    public void execute() { editor.append(text); }

    public void undo() { editor.removeLast(text.length()); }
}

class ClearCommand implements Command {
    private final TextEditor editor;
    private String backup = ""; // nhớ nội dung cũ để hoàn tác

    ClearCommand(TextEditor editor) { this.editor = editor; }

    public void execute() {
        backup = editor.text();
        editor.clear();
    }

    public void undo() { editor.append(backup); }
}

class CommandHistory {
    private final Deque<Command> undoStack = new ArrayDeque<>();
    private final Deque<Command> redoStack = new ArrayDeque<>();

    void run(Command command) {
        command.execute();
        undoStack.push(command);
        redoStack.clear(); // có hành động mới thì không redo nhánh cũ nữa
    }

    void undo() {
        if (undoStack.isEmpty()) return;
        Command command = undoStack.pop();
        command.undo();
        redoStack.push(command);
    }

    void redo() {
        if (redoStack.isEmpty()) return;
        Command command = redoStack.pop();
        command.execute();
        undoStack.push(command);
    }
}
```

```text
Sau khi gõ: [Xin chào]
Sau khi xóa: []
Undo: [Xin chào]
Undo: [Xin ]
Redo: [Xin chào]
```

```typescript
// command-demo.ts

interface Command {
  execute(): void;
  undo(): void;
}

class TextEditor {
  #content = '';

  get text(): string {
    return this.#content;
  }

  append(text: string): void {
    this.#content += text;
  }

  removeLast(count: number): void {
    this.#content = this.#content.slice(0, this.#content.length - count);
  }

  clear(): void {
    this.#content = '';
  }
}

class AppendCommand implements Command {
  readonly #editor: TextEditor;
  readonly #text: string;

  constructor(editor: TextEditor, text: string) {
    this.#editor = editor;
    this.#text = text;
  }

  execute(): void {
    this.#editor.append(this.#text);
  }

  undo(): void {
    this.#editor.removeLast(this.#text.length);
  }
}

class ClearCommand implements Command {
  readonly #editor: TextEditor;
  #backup = ''; // nhớ nội dung cũ để hoàn tác

  constructor(editor: TextEditor) {
    this.#editor = editor;
  }

  execute(): void {
    this.#backup = this.#editor.text;
    this.#editor.clear();
  }

  undo(): void {
    this.#editor.append(this.#backup);
  }
}

class CommandHistory {
  readonly #undoStack: Command[] = [];
  #redoStack: Command[] = [];

  run(command: Command): void {
    command.execute();
    this.#undoStack.push(command);
    this.#redoStack = []; // có hành động mới thì không redo nhánh cũ nữa
  }

  undo(): void {
    const command = this.#undoStack.pop();
    if (!command) return;
    command.undo();
    this.#redoStack.push(command);
  }

  redo(): void {
    const command = this.#redoStack.pop();
    if (!command) return;
    command.execute();
    this.#undoStack.push(command);
  }
}

const editor = new TextEditor();
const history = new CommandHistory();

history.run(new AppendCommand(editor, 'Xin '));
history.run(new AppendCommand(editor, 'chào'));
console.log(`Sau khi gõ: [${editor.text}]`);

history.run(new ClearCommand(editor));
console.log(`Sau khi xóa: [${editor.text}]`);

history.undo();
console.log(`Undo: [${editor.text}]`);
history.undo();
console.log(`Undo: [${editor.text}]`);
history.redo();
console.log(`Redo: [${editor.text}]`);
```

```text
Sau khi gõ: [Xin chào]
Sau khi xóa: []
Undo: [Xin chào]
Undo: [Xin ]
Redo: [Xin chào]
```

```python
# command_demo.py
from typing import Protocol


class Command(Protocol):
    def execute(self) -> None: ...

    def undo(self) -> None: ...


class TextEditor:
    def __init__(self) -> None:
        self._content = ""

    @property
    def text(self) -> str:
        return self._content

    def append(self, text: str) -> None:
        self._content += text

    def remove_last(self, count: int) -> None:
        self._content = self._content[: len(self._content) - count]

    def clear(self) -> None:
        self._content = ""


class AppendCommand(Command):
    def __init__(self, editor: TextEditor, text: str) -> None:
        self._editor = editor
        self._text = text

    def execute(self) -> None:
        self._editor.append(self._text)

    def undo(self) -> None:
        self._editor.remove_last(len(self._text))


class ClearCommand(Command):
    def __init__(self, editor: TextEditor) -> None:
        self._editor = editor
        self._backup = ""  # nhớ nội dung cũ để hoàn tác

    def execute(self) -> None:
        self._backup = self._editor.text
        self._editor.clear()

    def undo(self) -> None:
        self._editor.append(self._backup)


class CommandHistory:
    def __init__(self) -> None:
        self._undo_stack: list[Command] = []
        self._redo_stack: list[Command] = []

    def run(self, command: Command) -> None:
        command.execute()
        self._undo_stack.append(command)
        self._redo_stack.clear()  # có hành động mới thì không redo nhánh cũ nữa

    def undo(self) -> None:
        if not self._undo_stack:
            return
        command = self._undo_stack.pop()
        command.undo()
        self._redo_stack.append(command)

    def redo(self) -> None:
        if not self._redo_stack:
            return
        command = self._redo_stack.pop()
        command.execute()
        self._undo_stack.append(command)


if __name__ == "__main__":
    editor = TextEditor()
    history = CommandHistory()

    history.run(AppendCommand(editor, "Xin "))
    history.run(AppendCommand(editor, "chào"))
    print(f"Sau khi gõ: [{editor.text}]")

    history.run(ClearCommand(editor))
    print(f"Sau khi xóa: [{editor.text}]")

    history.undo()
    print(f"Undo: [{editor.text}]")
    history.undo()
    print(f"Undo: [{editor.text}]")
    history.redo()
    print(f"Redo: [{editor.text}]")
```

```text
Sau khi gõ: [Xin chào]
Sau khi xóa: []
Undo: [Xin chào]
Undo: [Xin ]
Redo: [Xin chào]
```

```php
<?php
// command-demo.php
declare(strict_types=1);

interface Command
{
    public function execute(): void;

    public function undo(): void;
}

final class TextEditor
{
    private string $content = '';

    public function append(string $text): void
    {
        $this->content .= $text;
    }

    public function removeLast(int $count): void
    {
        $this->content = mb_substr($this->content, 0, mb_strlen($this->content) - $count);
    }

    public function clear(): void
    {
        $this->content = '';
    }

    public function text(): string
    {
        return $this->content;
    }
}

final class AppendCommand implements Command
{
    public function __construct(
        private readonly TextEditor $editor,
        private readonly string $text,
    ) {
    }

    public function execute(): void
    {
        $this->editor->append($this->text);
    }

    public function undo(): void
    {
        $this->editor->removeLast(mb_strlen($this->text));
    }
}

final class ClearCommand implements Command
{
    private string $backup = ''; // nhớ nội dung cũ để hoàn tác

    public function __construct(private readonly TextEditor $editor)
    {
    }

    public function execute(): void
    {
        $this->backup = $this->editor->text();
        $this->editor->clear();
    }

    public function undo(): void
    {
        $this->editor->append($this->backup);
    }
}

final class CommandHistory
{
    /** @var list<Command> */
    private array $undoStack = [];

    /** @var list<Command> */
    private array $redoStack = [];

    public function run(Command $command): void
    {
        $command->execute();
        $this->undoStack[] = $command;
        $this->redoStack = []; // có hành động mới thì không redo nhánh cũ nữa
    }

    public function undo(): void
    {
        $command = array_pop($this->undoStack);
        if ($command === null) {
            return;
        }
        $command->undo();
        $this->redoStack[] = $command;
    }

    public function redo(): void
    {
        $command = array_pop($this->redoStack);
        if ($command === null) {
            return;
        }
        $command->execute();
        $this->undoStack[] = $command;
    }
}

$editor = new TextEditor();
$history = new CommandHistory();

$history->run(new AppendCommand($editor, 'Xin '));
$history->run(new AppendCommand($editor, 'chào'));
echo "Sau khi gõ: [{$editor->text()}]\n";

$history->run(new ClearCommand($editor));
echo "Sau khi xóa: [{$editor->text()}]\n";

$history->undo();
echo "Undo: [{$editor->text()}]\n";
$history->undo();
echo "Undo: [{$editor->text()}]\n";
$history->redo();
echo "Redo: [{$editor->text()}]\n";
```

```text
Sau khi gõ: [Xin chào]
Sau khi xóa: []
Undo: [Xin chào]
Undo: [Xin ]
Redo: [Xin chào]
```

:::typescript

**Dạng ngắn.** Command không bắt buộc là class. TypeScript so kiểu theo cấu trúc, nên một object có hai hàm cũng là một `Command`:

```typescript
function append(editor: TextEditor, text: string): Command {
  return {
    execute: () => editor.append(text),
    undo: () => editor.removeLast(text.length),
  };
}

history.run(append(editor, 'chào'));
```

:::

:::python

**Dạng ngắn.** Nếu không cần undo, một hàm kèm sẵn tham số đã là một command. `functools.partial` tạo ra đúng thứ đó:

```python
from functools import partial

queue = [partial(editor.append, "Xin "), partial(editor.append, "chào")]
for command in queue:
    command()
```

:::

:::php

**Dạng ngắn.** Nếu không cần undo, một closure đã là một command:

```php
<?php
$queue = [
    fn () => $editor->append('Xin '),
    fn () => $editor->append('chào'),
];
foreach ($queue as $command) {
    $command();
}
```

:::

## Khi nào dùng

- Cần undo/redo, hoặc cần lịch sử thao tác.
- Cần xếp hàng, lên lịch, thử lại một hành động.
- Nơi kích hoạt (nút bấm, phím tắt, menu) cần tách khỏi nơi thực hiện.

## Khi nào không nên dùng

- Chỉ cần gọi một method ngay lập tức. Gọi thẳng là đủ.
- Hành động không cần undo hay dữ liệu đi kèm: một hàm là đủ, không cần tạo class riêng.

## Trong thực tế

:::java

- `Runnable` và `Callable`: đóng gói công việc để `ExecutorService` chạy sau.
- `javax.swing.Action`: một hành động dùng chung cho nút, menu và phím tắt.

:::

:::typescript

- `commands.registerCommand` của VS Code: một lệnh dùng chung cho bảng lệnh, menu và phím tắt.
- Redux: mỗi action là một object mô tả việc xảy ra, nên lưu được lịch sử và tua lại bằng Redux DevTools. Khác với ví dụ trên, action không tự chạy, reducer mới xử lý nó.
- BullMQ: công việc được đưa vào hàng đợi dưới dạng dữ liệu, worker lấy ra chạy sau và có thể thử lại.

:::

:::python

- `Executor.submit(fn, *args)` trong `concurrent.futures`: đóng gói một lời gọi hàm để luồng hoặc tiến trình khác chạy sau.
- Celery: lời gọi task được đưa vào hàng đợi, worker lấy ra chạy sau và có thể thử lại.
- Tham số `command` của các nút trong `tkinter`: nhận một hàm để chạy khi người dùng bấm.

:::

:::php

- Job của Laravel: một object có `handle()`, được đưa vào hàng đợi để worker chạy sau và có thể thử lại.
- Migration của Laravel: mỗi thay đổi database là một object có `up()` để chạy và `down()` để hoàn tác.
- Symfony Messenger: message chỉ chứa dữ liệu, một handler riêng thực hiện công việc.

:::

## Bài tập

1. Viết điều khiển nhà thông minh: bật/tắt đèn, chỉnh nhiệt độ, có undo. Lệnh chỉnh nhiệt độ phải khôi phục đúng nhiệt độ cũ.
2. Thêm `MacroCommand` chạy nhiều lệnh một lần. Khi undo thì phải đi theo thứ tự nào?
