---
title: "Memento"
description: "Lưu lại trạng thái của một object để khôi phục sau này, mà không làm lộ chi tiết bên trong nó."
hint: "lưu và khôi phục trạng thái"
group: "behavioral"
order: 19
stage: 3
---

## Vấn đề

Trình soạn thảo cần nút Undo. Cách dễ nghĩ tới là để class lịch sử đọc hết các trường của `Editor` rồi ghi ngược lại khi cần. Nhưng như vậy `Editor` phải mở getter và setter cho mọi trường, mất đóng gói. Thêm trường mới vào `Editor` thì class lịch sử cũng phải sửa.

## Ý tưởng

Để chính `Editor` tự tạo bản chụp (snapshot) và tự khôi phục từ bản chụp. Nơi giữ lịch sử chỉ cất bản chụp, không đọc nội dung bên trong.

## Các vai

- **Originator:** `Editor`, tạo và khôi phục bản chụp.
- **Memento:** `Editor.Snapshot`, bất biến, nội dung chỉ `Editor` đọc được.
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

## Khi nào dùng

- Cần undo, checkpoint, hoặc quay lại trạng thái cũ khi thao tác thất bại.
- Muốn lưu trạng thái mà vẫn giữ đóng gói.

## Khi nào không nên dùng

- Trạng thái lớn và chụp thường xuyên, vì tốn bộ nhớ. Nên giới hạn số bản chụp hoặc chỉ lưu phần thay đổi.
- Object vốn đã bất biến. Chỉ cần giữ tham chiếu tới bản cũ là xong.

Lưu ý: nếu trạng thái chứa object sửa được, chẳng hạn một `List`, bản chụp phải sao chép nó. Nếu không, sửa bản hiện tại sẽ làm hỏng luôn bản chụp.

**Khác undo bằng Command thế nào?** Command lưu *thao tác* và chạy thao tác ngược lại, tốn ít bộ nhớ nhưng phải viết được phép đảo ngược. Memento lưu *trạng thái*, dễ viết hơn nhưng tốn bộ nhớ hơn. Hai pattern hay đi cùng nhau: mỗi command giữ một memento để hoàn tác.

## Trong thực tế

- **`java.sql.Savepoint`:** đánh dấu một điểm trong transaction để `rollback` về. Ý tưởng tương tự Memento, còn trạng thái do database giữ.
- **`StateEditable` và `StateEdit` trong Swing** (`javax.swing.undo`): object tự ghi và tự khôi phục trạng thái của mình để phục vụ undo.

## Bài tập

1. Giới hạn `History` còn tối đa 10 bản chụp, bỏ bản cũ nhất khi đầy.
2. Thêm Redo bằng một stack thứ hai.
   - Trước khi undo, hãy `save()` trạng thái hiện tại vào stack redo. Nếu không, bạn không còn gì để quay lại.
   - Khi redo thì làm ngược lại: lưu trạng thái hiện tại vào stack undo.
   - Khi người dùng gõ nội dung mới sau khi undo, stack redo phải bị xóa.
