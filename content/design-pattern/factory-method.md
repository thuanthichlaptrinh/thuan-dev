---
title: "Factory Method"
description: "Class cha định nghĩa quy trình và một method tạo object, class con quyết định tạo object cụ thể nào."
hint: "để class con quyết định tạo gì"
group: "creational"
order: 3
stage: 1
---

## Vấn đề

Chức năng xuất báo cáo luôn gồm các bước giống nhau: tạo file, ghi nội dung, báo kết quả. Chỉ loại file là khác. Nếu quy trình tự `new` từng loại, nó bị buộc chặt vào các class cụ thể:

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

## Ý tưởng

Thay lệnh `new` bằng lời gọi tới một method trừu tượng, ví dụ `createDocument()`. Quy trình chung nằm ở class cha. Mỗi class con override method đó để trả về loại sản phẩm của mình.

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

Thêm định dạng Excel nghĩa là thêm `ExcelDocument` và `ExcelExporter`. `ReportExporter` giữ nguyên.

## Ba thứ cùng có chữ "factory"

| Tên | Là gì | Ví dụ |
|---|---|---|
| **Factory Method** (GoF) | Method được class con override để chọn loại object | `createDocument()` ở trên |
| **Simple Factory** | Một class có method chứa `switch` để tạo object. Không thuộc 23 pattern GoF nhưng rất hay dùng | `DocumentFactory.create("PDF")` |
| **Static factory method** | Method static trả về instance, thay cho constructor | `List.of(...)`, `Integer.valueOf(5)` |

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

Thêm loại mới vẫn phải sửa `switch`, nhưng chỉ ở một chỗ. Với nhiều dự án, vậy là đủ.

## Khi nào dùng

- Class cha có quy trình chung nhưng chưa biết trước phải tạo loại object nào.
- Viết thư viện hoặc framework và muốn người dùng cắm loại object của họ vào bằng kế thừa.

## Khi nào không nên dùng

- Chỉ cần gom lệnh `new` về một chỗ. Simple Factory gọn hơn.
- Phải tạo cả một nhánh class con chỉ để đổi một object. Truyền object đó, hoặc một `Supplier<Document>`, qua constructor thường đơn giản hơn.

## Trong thực tế

- `Collection.iterator()`: mỗi loại collection trả về loại `Iterator` riêng của nó.
- `java.util.concurrent.ThreadFactory.newThread(...)`: cho phép tự quyết định cách tạo thread. Biến thể này dùng composition, không dùng kế thừa.
- Spring: `FactoryBean<T>.getObject()` cho phép bạn tự viết cách tạo một bean.

## Bài tập

1. Viết `Dialog` có method `show()` và factory method `createButton()`. Tạo `WindowsDialog` và `MacDialog`.
2. Viết lại ví dụ xuất báo cáo bằng cách truyền `Supplier<Document>` vào `ReportExporter`. So sánh số class và cho biết bạn thích cách nào hơn, vì sao.
