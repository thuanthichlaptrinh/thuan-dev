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

## Khi nào dùng

- Cần undo/redo, hoặc cần lịch sử thao tác.
- Cần xếp hàng, lên lịch, thử lại một hành động.
- Nơi kích hoạt (nút bấm, phím tắt, menu) cần tách khỏi nơi thực hiện.

## Khi nào không nên dùng

- Chỉ cần gọi một method ngay lập tức. Gọi thẳng là đủ.
- Hành động không cần undo hay dữ liệu đi kèm: một `Runnable` hoặc lambda là đủ, không cần tạo class riêng.

## Trong thực tế

- `Runnable` và `Callable`: đóng gói công việc để `ExecutorService` chạy sau.
- `javax.swing.Action`: một hành động dùng chung cho nút, menu và phím tắt.

## Bài tập

1. Viết điều khiển nhà thông minh: bật/tắt đèn, chỉnh nhiệt độ, có undo. Lệnh chỉnh nhiệt độ phải khôi phục đúng nhiệt độ cũ.
2. Thêm `MacroCommand` chạy nhiều lệnh một lần. Khi undo thì phải đi theo thứ tự nào?
