---
title: "Decorator"
description: "Bọc một object bằng object khác có cùng interface để thêm tính năng mà không sửa class gốc."
hint: "bọc thêm tính năng"
group: "structural"
order: 5
stage: 1
---

## Vấn đề

Bạn có class gửi tin nhắn. Giờ có nơi cần ghi log, có nơi cần tự thử lại khi lỗi, có nơi cần cả hai. Dùng kế thừa thì phải tạo `LoggingSender`, `RetrySender`, `LoggingRetrySender`... Thêm một tính năng nữa là số tổ hợp lại nhân lên.

## Ý tưởng

Mỗi tính năng là một lớp vỏ. Vỏ implement cùng interface với object bên trong, làm thêm việc của mình trước hoặc sau, rồi chuyển lời gọi vào trong. Vì cùng interface nên vỏ có thể bọc vỏ khác.

## Các vai

- **Component** (interface chung): `MessageSender`
- **Concrete Component** (object gốc): `SmsSender`
- **Decorator** (vỏ cơ sở, giữ object bên trong): `SenderDecorator`
- **Concrete Decorator:** `LoggingSender`, `RetrySender`

## Ví dụ

`SmsSender` ở đây được cố ý viết để lần gửi đầu tiên luôn lỗi, nhờ đó thấy được `RetrySender` hoạt động.

```java
// DecoratorDemo.java
class DecoratorDemo {
    public static void main(String[] args) {
        System.out.println("-- Log nằm ngoài");
        MessageSender logOutside = new LoggingSender(new RetrySender(new SmsSender(), 3));
        logOutside.send("Xin chào");

        System.out.println("-- Retry nằm ngoài");
        MessageSender retryOutside = new RetrySender(new LoggingSender(new SmsSender()), 3);
        retryOutside.send("Xin chào");
    }
}

interface MessageSender {
    void send(String message);
}

class SmsSender implements MessageSender {
    private boolean firstCall = true;

    public void send(String message) {
        if (firstCall) {
            firstCall = false;
            throw new IllegalStateException("Mạng lỗi");
        }
        System.out.println("SMS: " + message);
    }
}

abstract class SenderDecorator implements MessageSender {
    protected final MessageSender inner;

    protected SenderDecorator(MessageSender inner) { this.inner = inner; }
}

class LoggingSender extends SenderDecorator {
    LoggingSender(MessageSender inner) { super(inner); }

    public void send(String message) {
        System.out.println("[log] bắt đầu gửi");
        inner.send(message);
        System.out.println("[log] gửi xong");
    }
}

class RetrySender extends SenderDecorator {
    private final int maxAttempts;

    RetrySender(MessageSender inner, int maxAttempts) {
        super(inner);
        if (maxAttempts < 1) throw new IllegalArgumentException("maxAttempts phải >= 1");
        this.maxAttempts = maxAttempts;
    }

    public void send(String message) {
        for (int attempt = 1; ; attempt++) {
            try {
                inner.send(message);
                return;
            } catch (IllegalStateException e) {
                if (attempt == maxAttempts) throw e;
                System.out.println("[retry] lần " + attempt + " lỗi: " + e.getMessage());
            }
        }
    }
}
```

```text
-- Log nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
SMS: Xin chào
[log] gửi xong
-- Retry nằm ngoài
[log] bắt đầu gửi
[retry] lần 1 lỗi: Mạng lỗi
[log] bắt đầu gửi
SMS: Xin chào
[log] gửi xong
```

**Thứ tự bọc có ý nghĩa.** Log nằm ngoài thì chỉ ghi một lần cho cả quá trình. Retry nằm ngoài thì mỗi lần thử đều được ghi. Không có thứ tự nào luôn đúng, bạn phải chọn theo điều mình cần.

**Cẩn thận khi tự thử lại.** Lỗi mạng không có nghĩa là bên kia chưa xử lý. Gửi trùng một tin nhắn thì phiền, còn trừ tiền hai lần thì nghiêm trọng. Chỉ thử lại những thao tác làm lại được an toàn, hoặc gửi kèm mã chống trùng (idempotency key) để bên nhận bỏ qua lần lặp.

## Khi nào dùng

- Cần thêm tính năng phụ như log, cache, retry, nén, mã hóa, và kết hợp chúng linh hoạt.
- Không sửa được class gốc, hoặc không muốn nó phình to.

## Khi nào không nên dùng

- Interface có quá nhiều method. Mỗi vỏ phải chuyển tiếp tất cả, rất dài dòng.
- Code cần biết kiểu thật của object, vì `instanceof SmsSender` sẽ sai khi object đã bị bọc.
- Tính năng luôn bật và chỉ dùng ở một chỗ. Viết thẳng vào class là đủ.

## Trong thực tế

- `java.io`: `new BufferedReader(new FileReader("a.txt"))` thêm bộ đệm cho một `Reader`.
- `Collections.unmodifiableList(...)` và `Collections.synchronizedList(...)` bọc một `List` có sẵn.
- `HttpServletRequestWrapper` trong Servlet API là vỏ có sẵn để bạn kế thừa và thay đổi vài hành vi của request.

## Bài tập

1. Viết `TextSource` với method `read()`. Tạo hai decorator: `TrimSource` bỏ khoảng trắng hai đầu và `BracketSource` thêm `[` và `]` vào hai đầu. Với nội dung `"  xin chào  "`, hãy đoán kết quả của từng thứ tự bọc rồi chạy thử.
2. Viết `CachingPriceService` bọc một `PriceService` chậm. Lần gọi thứ hai với cùng mã sản phẩm không được chạm tới service gốc. Bạn sẽ gặp lại cache ở [Proxy](/design-pattern/proxy), nơi giải thích vì sao hai pattern này dễ lẫn.
