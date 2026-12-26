---
title: "Observer"
description: "Khi một object có sự kiện, mọi object đã đăng ký đều được báo mà bên phát không cần biết họ là ai."
hint: "báo cho nhiều nơi khi có sự kiện"
group: "behavioral"
order: 2
stage: 1
---

## Vấn đề

Sau khi đặt hàng thành công, hệ thống phải gửi email và cộng điểm thưởng. Nếu `OrderService` gọi thẳng từng nơi, mỗi yêu cầu mới (gửi SMS, ghi thống kê) lại phải sửa nó:

```java
class OrderService {
    private final EmailSender email = new EmailSender();
    private final LoyaltyPoints points = new LoyaltyPoints();

    void placeOrder(String orderId) {
        System.out.println("Đã đặt " + orderId);
        email.sendConfirmation(orderId);
        points.add(orderId);
        // rồi gửi SMS, ghi thống kê...
    }
}

class EmailSender {
    void sendConfirmation(String orderId) { System.out.println("Email: " + orderId); }
}

class LoyaltyPoints {
    void add(String orderId) { System.out.println("Cộng điểm: " + orderId); }
}
```

## Ý tưởng

Bên phát giữ một danh sách người nghe. Ai quan tâm thì tự đăng ký. Khi có sự kiện, bên phát duyệt danh sách và báo cho từng người.

## Các vai

- **Subject** (bên phát): `OrderPublisher`
- **Observer** (interface người nghe): `OrderListener`
- **Concrete Observer:** `EmailListener`, `LoyaltyListener`
- **Event** (dữ liệu gửi đi): `OrderPlaced`

## Ví dụ

```java
// ObserverDemo.java
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

class ObserverDemo {
    public static void main(String[] args) {
        OrderPublisher publisher = new OrderPublisher();
        OrderListener email = new EmailListener();

        publisher.subscribe(email);
        publisher.subscribe(new LoyaltyListener());
        publisher.placeOrder("DH01", 200_000);

        publisher.unsubscribe(email);
        publisher.placeOrder("DH02", 500_000);
    }
}

record OrderPlaced(String orderId, long total) {}

interface OrderListener {
    void onOrderPlaced(OrderPlaced event);
}

class OrderPublisher {
    // An toàn khi có người đăng ký hoặc hủy trong lúc đang duyệt
    private final List<OrderListener> listeners = new CopyOnWriteArrayList<>();

    void subscribe(OrderListener listener) { listeners.add(listener); }

    void unsubscribe(OrderListener listener) { listeners.remove(listener); }

    void placeOrder(String orderId, long total) {
        System.out.println("Đã đặt đơn " + orderId);
        OrderPlaced event = new OrderPlaced(orderId, total);
        for (OrderListener listener : listeners) {
            listener.onOrderPlaced(event);
        }
    }
}

class EmailListener implements OrderListener {
    public void onOrderPlaced(OrderPlaced event) {
        System.out.println("  Email xác nhận " + event.orderId());
    }
}

class LoyaltyListener implements OrderListener {
    public void onOrderPlaced(OrderPlaced event) {
        System.out.println("  Cộng " + event.total() / 10_000 + " điểm");
    }
}
```

```text
Đã đặt đơn DH01
  Email xác nhận DH01
  Cộng 20 điểm
Đã đặt đơn DH02
  Cộng 50 điểm
```

Vài điểm dễ vấp:

- **Rò rỉ bộ nhớ:** bên phát giữ tham chiếu tới người nghe. Người nghe hết việc mà không `unsubscribe` thì không được thu gom khi bên phát còn sống.
- **Lỗi lan truyền:** ví dụ trên chạy đồng bộ. Một người nghe ném exception thì những người sau không được báo và `placeOrder` cũng hỏng theo. Code thật cần quyết định rõ cách xử lý lỗi.
- **Thứ tự:** đừng để người nghe này phụ thuộc vào việc người nghe kia đã chạy trước.

## Khi nào dùng

- Một thay đổi kéo theo nhiều phản ứng, và danh sách phản ứng còn thay đổi.
- Muốn thêm phản ứng mới mà không sửa nơi phát sinh sự kiện.

## Khi nào không nên dùng

- Các bước phải chạy theo thứ tự và phụ thuộc kết quả của nhau. Gọi thẳng rõ ràng hơn.
- Việc đó thất bại thì thao tác chính cũng phải thất bại. Ví dụ giữ hàng trong kho: hết hàng thì không được đặt đơn, nên hãy gọi thẳng kho và kiểm tra kết quả. Gửi email hay cộng điểm thì có thể làm lại sau.
- Chỉ có đúng một nơi nhận và không có dấu hiệu sẽ thêm.
- Luồng xử lý quan trọng cần đọc phát hiểu ngay. Sự kiện làm luồng khó lần theo hơn.

## Trong thực tế

- `java.beans.PropertyChangeListener` và các listener của Swing như `ActionListener`.
- `java.util.concurrent.Flow` (từ Java 9): chuẩn publish/subscribe có kiểm soát tốc độ nhận.
- Spring: `ApplicationEventPublisher` và `@EventListener`. Mặc định listener chạy đồng bộ, trong cùng luồng với bên phát.
- `java.util.Observer` và `Observable` bị deprecated từ Java 9. Hãy tự viết interface như ví dụ trên.

## Bài tập

1. Viết `Stock` báo cho người theo dõi khi giá cổ phiếu đổi. Chỉ báo khi giá thật sự khác giá cũ.
2. Sửa `OrderPublisher` để một listener ném lỗi không làm hỏng các listener còn lại.
