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

**Đặt `add()` ở đâu?** Ở đây `add()` chỉ có trong `Folder`, nên không thể gọi nhầm trên file. Nếu đưa lên interface chung, bên gọi khỏi cần phân biệt kiểu, nhưng `FileItem` sẽ phải có một `add()` vô nghĩa.

## Khi nào dùng

- Dữ liệu vốn có dạng cây: danh mục, menu, sơ đồ tổ chức, giao diện.
- Muốn bên gọi xử lý một phần tử và cả nhóm như nhau.

## Khi nào không nên dùng

- Dữ liệu chỉ có một tầng. Một `List` là đủ.
- Các phần tử khác nhau quá nhiều, ép chung một interface sẽ gượng.
- Lưu ý: cần tránh tạo vòng lặp trong cây, nếu không đệ quy sẽ không dừng.

## Trong thực tế

- `java.awt.Container` vừa là một `Component`, vừa chứa các `Component` khác.
- Cây DOM của HTML/XML cũng có cấu trúc này.

## Bài tập

1. Viết sơ đồ tổ chức: nhân viên và trưởng nhóm. Tính tổng lương của cả một nhánh.
2. Làm giỏ hàng có sản phẩm lẻ và combo. Combo được giảm 10% trên tổng giá các món bên trong, và có thể chứa combo khác.
