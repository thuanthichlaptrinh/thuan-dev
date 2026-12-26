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

1. `node.accept(visitor)`: Java chọn theo kiểu thật của `node`.
2. `visitor.visitParagraph(this)`: Java chọn theo kiểu thật của `visitor`.

Cần làm vậy vì Java chỉ chọn method theo kiểu thật của object được gọi. Với tham số, method nạp chồng được chọn theo kiểu khai báo, ngay lúc biên dịch.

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

**Cách hiện đại:** từ Java 21, pattern matching cho `switch` là tính năng chính thức. Bạn khai báo `Node` là `sealed interface`, rồi viết mỗi thao tác là một method chứa `switch` theo kiểu của node. Trình biên dịch sẽ báo lỗi nếu bạn quên một loại, nên không cần `accept` nữa. Java 17 đã có `sealed`, nhưng `switch` theo kiểu mới chỉ ở dạng thử nghiệm (preview).

## Trong thực tế

- **`FileVisitor` với `Files.walkFileTree()`:** bạn viết việc cần làm với mỗi file và thư mục, JDK lo phần duyệt cây. Nó không dùng double dispatch đầy đủ như bản GoF.
- **`ElementVisitor` trong `javax.lang.model.element`:** dùng khi viết annotation processor, có đúng cặp `accept` và `visit`.

## Bài tập

1. Thêm visitor `MarkdownExporter`. Xác nhận bạn không phải sửa `Paragraph` hay `Image`.
2. Thêm loại node `Heading`. Đếm số class phải sửa, rồi đối chiếu với bảng đánh đổi ở trên.
