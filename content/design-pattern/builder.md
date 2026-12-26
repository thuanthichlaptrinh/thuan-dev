---
title: "Builder"
description: "Tạo một object phức tạp theo từng bước dễ đọc, rồi kiểm tra và trả về object hoàn chỉnh ở bước cuối."
hint: "tạo object nhiều tham số"
group: "creational"
order: 4
stage: 1
---

## Vấn đề

Một email có người nhận và tiêu đề bắt buộc, còn nội dung, CC, mức ưu tiên là tùy chọn. Viết constructor cho từng tổ hợp dẫn tới *telescoping constructor*:

```java
class Email {
    Email(String to, String subject) { this(to, subject, ""); }

    Email(String to, String subject, String body) { this(to, subject, body, null); }

    Email(String to, String subject, String body, String cc) {
        this(to, subject, body, cc, false);
    }

    Email(String to, String subject, String body, String cc, boolean urgent) {
        // gán trường
    }
}
```

Nơi gọi sẽ thành `new Email("a@x.vn", "Chào", "", null, true)`. Rất khó biết từng giá trị nghĩa là gì, và đổi nhầm hai chuỗi thì trình biên dịch cũng không báo.

Dùng setter thì dễ đọc hơn, nhưng object thay đổi được và có lúc ở trạng thái thiếu dữ liệu.

## Ý tưởng

Một object `Builder` thu thập giá trị qua các method có tên rõ ràng. Mỗi method trả về chính builder để gọi nối tiếp. `build()` kiểm tra tính hợp lệ rồi tạo object bất biến.

## Các vai

- **Product** (object cần tạo): `Email`
- **Builder** (thu thập giá trị và tạo): `Email.Builder`
- **Director** (tùy chọn, đóng gói một trình tự dựng hay dùng): `EmailTemplates`

Bản GoF gốc có interface Builder với nhiều cách hiện thực và thường có Director. Trong Java, dạng phổ biến hơn là builder lồng trong class như dưới đây, được nói đến trong *Effective Java*.

## Ví dụ

```java
// BuilderDemo.java
import java.util.ArrayList;
import java.util.List;

class BuilderDemo {
    public static void main(String[] args) {
        Email email = Email.builder("an@example.com", "Họp nhóm")
                .body("9 giờ sáng mai")
                .cc("binh@example.com")
                .cc("chi@example.com")
                .urgent()
                .build();
        System.out.println(email);

        System.out.println(EmailTemplates.welcome("dung@example.com"));

        try {
            Email.builder("khong-hop-le", "Chào").build();
        } catch (IllegalStateException e) {
            System.out.println("Lỗi: " + e.getMessage());
        }
    }
}

final class Email {
    private final String to;
    private final String subject;
    private final String body;
    private final List<String> cc;
    private final boolean urgent;

    private Email(Builder builder) {
        this.to = builder.to;
        this.subject = builder.subject;
        this.body = builder.body;
        this.cc = List.copyOf(builder.cc); // sao chép để builder không sửa được nữa
        this.urgent = builder.urgent;
    }

    // Tham số bắt buộc nằm ngay ở đây, không thể quên
    static Builder builder(String to, String subject) {
        return new Builder(to, subject);
    }

    @Override
    public String toString() {
        return (urgent ? "[GẤP] " : "") + subject + " -> " + to + ", cc=" + cc + ", body=" + body;
    }

    static final class Builder {
        private final String to;
        private final String subject;
        private String body = "(trống)"; // giá trị mặc định
        private final List<String> cc = new ArrayList<>();
        private boolean urgent;

        private Builder(String to, String subject) {
            this.to = to;
            this.subject = subject;
        }

        Builder body(String body) {
            this.body = body;
            return this;
        }

        Builder cc(String address) {
            this.cc.add(address);
            return this;
        }

        Builder urgent() {
            this.urgent = true;
            return this;
        }

        Email build() {
            if (to == null || !to.contains("@")) {
                throw new IllegalStateException("Địa chỉ nhận không hợp lệ: " + to);
            }
            return new Email(this);
        }
    }
}

// Director: đóng gói một cách dựng hay dùng
class EmailTemplates {
    static Email welcome(String to) {
        return Email.builder(to, "Chào mừng").body("Cảm ơn bạn đã đăng ký").build();
    }
}
```

```text
[GẤP] Họp nhóm -> an@example.com, cc=[binh@example.com, chi@example.com], body=9 giờ sáng mai
Chào mừng -> dung@example.com, cc=[], body=Cảm ơn bạn đã đăng ký
Lỗi: Địa chỉ nhận không hợp lệ: khong-hop-le
```

## Khi nào dùng

- Object có nhiều tham số, trong đó nhiều cái tùy chọn hoặc cùng kiểu dữ liệu.
- Muốn object bất biến nhưng vẫn dựng dần từng bước.
- Có ràng buộc giữa nhiều trường cần kiểm tra một lần trước khi tạo.

## Khi nào không nên dùng

- Object có hai, ba tham số và đều bắt buộc. Constructor hoặc `record` là đủ.
- Quên trường bắt buộc là lỗi nghiêm trọng mà builder lại chỉ báo lúc chạy. Hãy đưa trường đó vào tham số của `builder(...)` như ví dụ.

## Trong thực tế

- `java.net.http.HttpRequest.newBuilder()`: đặt URI, header, method rồi gọi `build()`.
- `java.util.Locale.Builder` và `java.util.stream.Stream.Builder`.
- Lombok `@Builder` sinh sẵn builder. Nó không tự kiểm tra trường bắt buộc, trừ khi bạn thêm ràng buộc, ví dụ `@NonNull`.
- `StringBuilder` chỉ giống Builder ở mức lỏng: có dựng từng bước và gọi nối tiếp, nhưng mục đích chính là ghép chuỗi hiệu quả, không phải tạo object nhiều cấu hình.

## Bài tập

1. Viết `Pizza.Builder` với kích cỡ bắt buộc, nhiều loại topping tùy chọn. `build()` từ chối pizza có hơn 5 topping.
2. Thêm `toBuilder()` vào `Email` để tạo bản sao rồi chỉnh vài trường. Bản gốc phải giữ nguyên.
