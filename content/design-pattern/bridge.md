---
title: "Bridge"
description: "Tách một khái niệm có hai chiều thay đổi thành hai hệ class độc lập, nối với nhau bằng composition."
hint: "tách hai chiều thay đổi"
group: "structural"
order: 17
stage: 3
---

## Vấn đề

Hệ thống gửi thông báo có hai chiều thay đổi:

- Mức độ: thường, khẩn cấp.
- Kênh gửi: email, SMS.

Nếu dùng kế thừa cho cả hai, mỗi tổ hợp là một class:

```text
Notification
├── NormalEmailNotification
├── NormalSmsNotification
├── UrgentEmailNotification
└── UrgentSmsNotification
```

2 mức độ × 2 kênh = 4 class. Thêm kênh Slack là phải thêm 2 class nữa. Với 4 mức độ và 5 kênh, bạn cần 20 class.

## Ý tưởng

Chia thành hai hệ class: `Notification` lo *nội dung và cách xử lý theo mức độ*, `Channel` lo *gửi đi bằng đường nào*. `Notification` giữ một tham chiếu tới `Channel`, và tham chiếu đó là "cây cầu".

Số class giờ là phép cộng thay vì phép nhân: 4 mức độ và 5 kênh chỉ cần 9 class.

## Các vai

- **Abstraction:** `Notification`, tầng mà code bên ngoài sử dụng.
- **Refined Abstraction:** `NormalNotification`, `UrgentNotification`.
- **Implementor:** `Channel`, tầng thao tác cơ bản.
- **Concrete Implementor:** `EmailChannel`, `SmsChannel`.

## Ví dụ

```java
// BridgeDemo.java
class BridgeDemo {
    public static void main(String[] args) {
        Channel email = new EmailChannel();
        Channel sms = new SmsChannel();

        new NormalNotification(email).notifyUser("Đơn hàng đã giao");
        new UrgentNotification(sms).notifyUser("Phát hiện đăng nhập lạ");
        new UrgentNotification(email).notifyUser("Máy chủ quá tải");
    }
}

interface Channel {
    void send(String text);
}

class EmailChannel implements Channel {
    public void send(String text) { System.out.println("[Email] " + text); }
}

class SmsChannel implements Channel {
    public void send(String text) { System.out.println("[SMS] " + text); }
}

abstract class Notification {
    protected final Channel channel; // cây cầu nối hai hệ class

    protected Notification(Channel channel) { this.channel = channel; }

    abstract void notifyUser(String message);
}

class NormalNotification extends Notification {
    NormalNotification(Channel channel) { super(channel); }

    void notifyUser(String message) { channel.send(message); }
}

class UrgentNotification extends Notification {
    UrgentNotification(Channel channel) { super(channel); }

    void notifyUser(String message) {
        channel.send("KHẨN: " + message);
        channel.send("Nhắc lại: " + message);
    }
}
```

```text
[Email] Đơn hàng đã giao
[SMS] KHẨN: Phát hiện đăng nhập lạ
[SMS] Nhắc lại: Phát hiện đăng nhập lạ
[Email] KHẨN: Máy chủ quá tải
[Email] Nhắc lại: Máy chủ quá tải
```

## Khi nào dùng

- Một khái niệm có từ hai chiều thay đổi độc lập, và tên class bắt đầu ghép kiểu `UrgentEmail...`, `NormalSms...`.
- Cần đổi phần hiện thực lúc chạy mà không ảnh hưởng tới phần trừu tượng.

## Khi nào không nên dùng

- Chỉ có một chiều thay đổi. Khi đó một interface là đủ.
- Hai chiều phụ thuộc chặt vào nhau, ví dụ mức khẩn cấp chỉ gửi được qua SMS.

**Phân biệt với pattern gần giống:**

- **Strategy** có cấu trúc rất giống, nhưng mục đích là thay một *thuật toán* trong một class. Bridge tách *cả hai hệ class* để mỗi bên tự phát triển.
- **Adapter** thường được thêm *về sau* để nối hai thứ có sẵn mà không khớp. Bridge được thiết kế *từ đầu* để hai bên tách rời.

## Trong thực tế

- **JDBC:** code của bạn dùng API `java.sql`, còn driver của từng hãng database hiện thực phần bên dưới. Đây là ví dụ thường được nêu cho Bridge.
- **SLF4J:** API ghi log tách khỏi thư viện thực thi như Logback. Nhiều người cũng xem đây là Facade, tùy góc nhìn.

## Bài tập

1. Thêm `SlackChannel` và `ScheduledNotification` (in thêm giờ gửi). Đếm xem bạn phải sửa bao nhiêu class cũ. Đáp án đúng là 0.
2. Thiết kế điều khiển từ xa (cơ bản, nâng cao) và thiết bị (TV, radio) theo Bridge.
