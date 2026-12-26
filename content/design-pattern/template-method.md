---
title: "Template Method"
description: "Class cha cố định thứ tự các bước, class con điền chi tiết cho từng bước."
hint: "cố định các bước, thay chi tiết"
group: "behavioral"
order: 8
stage: 2
---

## Vấn đề

Bạn nhập dữ liệu từ CSV và JSON. Cả hai đều làm: đọc, phân tích, kiểm tra, lưu. Nếu viết hai class riêng, phần kiểm tra và lưu bị chép lại. Khi thêm bước ghi log, bạn phải sửa mọi nơi và dễ quên một chỗ.

## Ý tưởng

Đặt quy trình vào một method `final` của abstract class. Bước nào giống nhau thì viết luôn ở class cha. Bước nào khác nhau thì để `abstract`.

Ngoài ra có thể có **hook**: method đã có sẵn cách làm mặc định, class con ghi đè nếu cần.

## Các vai

- **Abstract Class:** `DataImporter`, chứa template method `run()`.
- **Bước bắt buộc:** `parse()`, class con phải viết.
- **Hook:** `isValid()`, class con có thể ghi đè.
- **Concrete Class:** `CsvImporter`, `LineImporter`.

## Ví dụ

```java
// TemplateMethodDemo.java
import java.util.List;

class TemplateMethodDemo {
    public static void main(String[] args) {
        new CsvImporter().run("An,,Bình");
        new LineImporter().run("Chi\nDũng");
    }
}

abstract class DataImporter {
    // Template method: final để class con không đổi được thứ tự các bước
    public final void run(String raw) {
        System.out.println("Bắt đầu " + getClass().getSimpleName());
        for (String item : parse(raw)) {
            if (isValid(item)) {
                save(item);
            }
        }
    }

    protected abstract List<String> parse(String raw);

    // Hook: mặc định chấp nhận mọi dòng
    protected boolean isValid(String item) { return true; }

    private void save(String item) { System.out.println("  Lưu: " + item); }
}

class CsvImporter extends DataImporter {
    @Override
    protected List<String> parse(String raw) { return List.of(raw.split(",")); }

    @Override
    protected boolean isValid(String item) { return !item.isBlank(); }
}

class LineImporter extends DataImporter {
    @Override
    protected List<String> parse(String raw) { return List.of(raw.split("\n")); }
}
```

```text
Bắt đầu CsvImporter
  Lưu: An
  Lưu: Bình
Bắt đầu LineImporter
  Lưu: Chi
  Lưu: Dũng
```

**So với Strategy:** cả hai đều thay được một phần của thuật toán. Template Method dùng kế thừa, chọn cách làm qua class con. Strategy dùng composition, truyền cách làm từ ngoài vào và đổi được lúc chạy.

## Khi nào dùng

- Nhiều class có cùng quy trình, chỉ khác vài bước.
- Bạn viết framework và muốn người dùng chỉ điền vào những chỗ cho phép.

## Khi nào không nên dùng

- Chỉ khác một bước: truyền một lambda (Strategy) gọn hơn.
- Các bước thay đổi độc lập với nhau: kế thừa sẽ sinh ra quá nhiều class con.
- Class con phải ghi đè gần hết các bước: quy trình thật ra không chung.

## Trong thực tế

- `java.util.AbstractList`: bạn viết `get()` và `size()`, các method như `indexOf()`, `iterator()` đã có sẵn.
- `HttpServlet`: `service()` điều phối tới `doGet()`, `doPost()`.
- `JdbcTemplate` của Spring lo mở kết nối, xử lý lỗi, đóng tài nguyên. Phần thay đổi được truyền vào bằng callback thay vì kế thừa.

## Bài tập

1. Viết `BeverageMaker` với các bước đun nước, pha, rót, thêm topping. Topping là hook. Tạo trà và cà phê.
2. Viết lại bài trên bằng Strategy với lambda. So sánh hai bản.
