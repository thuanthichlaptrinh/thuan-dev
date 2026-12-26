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

```typescript
// bridge-demo.ts
interface Channel {
  send(text: string): void;
}

class EmailChannel implements Channel {
  send(text: string): void { console.log(`[Email] ${text}`); }
}

class SmsChannel implements Channel {
  send(text: string): void { console.log(`[SMS] ${text}`); }
}

abstract class Notification {
  protected readonly channel: Channel; // cây cầu nối hai hệ class

  constructor(channel: Channel) {
    this.channel = channel;
  }

  abstract notifyUser(message: string): void;
}

class NormalNotification extends Notification {
  override notifyUser(message: string): void {
    this.channel.send(message);
  }
}

class UrgentNotification extends Notification {
  override notifyUser(message: string): void {
    this.channel.send(`KHẨN: ${message}`);
    this.channel.send(`Nhắc lại: ${message}`);
  }
}

const email = new EmailChannel();
const sms = new SmsChannel();

new NormalNotification(email).notifyUser('Đơn hàng đã giao');
new UrgentNotification(sms).notifyUser('Phát hiện đăng nhập lạ');
new UrgentNotification(email).notifyUser('Máy chủ quá tải');

// Biến file thành module, để không trùng tên với Notification có sẵn của trình duyệt
export {};
```

```text
[Email] Đơn hàng đã giao
[SMS] KHẨN: Phát hiện đăng nhập lạ
[SMS] Nhắc lại: Phát hiện đăng nhập lạ
[Email] KHẨN: Máy chủ quá tải
[Email] Nhắc lại: Máy chủ quá tải
```

```python
# bridge_demo.py
from abc import ABC, abstractmethod
from typing import Protocol


class Channel(Protocol):
    def send(self, text: str) -> None: ...


class EmailChannel:
    def send(self, text: str) -> None:
        print(f"[Email] {text}")


class SmsChannel:
    def send(self, text: str) -> None:
        print(f"[SMS] {text}")


class Notification(ABC):
    def __init__(self, channel: Channel) -> None:
        self._channel = channel  # cây cầu nối hai hệ class

    @abstractmethod
    def notify_user(self, message: str) -> None: ...


class NormalNotification(Notification):
    def notify_user(self, message: str) -> None:
        self._channel.send(message)


class UrgentNotification(Notification):
    def notify_user(self, message: str) -> None:
        self._channel.send(f"KHẨN: {message}")
        self._channel.send(f"Nhắc lại: {message}")


if __name__ == "__main__":
    email = EmailChannel()
    sms = SmsChannel()

    NormalNotification(email).notify_user("Đơn hàng đã giao")
    UrgentNotification(sms).notify_user("Phát hiện đăng nhập lạ")
    UrgentNotification(email).notify_user("Máy chủ quá tải")
```

```text
[Email] Đơn hàng đã giao
[SMS] KHẨN: Phát hiện đăng nhập lạ
[SMS] Nhắc lại: Phát hiện đăng nhập lạ
[Email] KHẨN: Máy chủ quá tải
[Email] Nhắc lại: Máy chủ quá tải
```

```php
<?php
// bridge-demo.php
declare(strict_types=1);

interface Channel
{
    public function send(string $text): void;
}

final class EmailChannel implements Channel
{
    public function send(string $text): void
    {
        echo "[Email] {$text}\n";
    }
}

final class SmsChannel implements Channel
{
    public function send(string $text): void
    {
        echo "[SMS] {$text}\n";
    }
}

abstract class Notification
{
    // $channel là cây cầu nối hai hệ class
    public function __construct(protected readonly Channel $channel)
    {
    }

    abstract public function notifyUser(string $message): void;
}

final class NormalNotification extends Notification
{
    public function notifyUser(string $message): void
    {
        $this->channel->send($message);
    }
}

final class UrgentNotification extends Notification
{
    public function notifyUser(string $message): void
    {
        $this->channel->send("KHẨN: {$message}");
        $this->channel->send("Nhắc lại: {$message}");
    }
}

$email = new EmailChannel();
$sms = new SmsChannel();

(new NormalNotification($email))->notifyUser('Đơn hàng đã giao');
(new UrgentNotification($sms))->notifyUser('Phát hiện đăng nhập lạ');
(new UrgentNotification($email))->notifyUser('Máy chủ quá tải');
```

```text
[Email] Đơn hàng đã giao
[SMS] KHẨN: Phát hiện đăng nhập lạ
[SMS] Nhắc lại: Phát hiện đăng nhập lạ
[Email] KHẨN: Máy chủ quá tải
[Email] Nhắc lại: Máy chủ quá tải
```

:::typescript

Ở đây mỗi bên chỉ có một method, nên hàm nhận hàm cũng giữ được hai chiều tách rời:

```typescript
type Send = (text: string) => void;

function notifyUrgent(send: Send, message: string): void {
  send(`KHẨN: ${message}`);
  send(`Nhắc lại: ${message}`);
}
```

Class đáng dùng khi mỗi bên có nhiều method hoặc giữ cấu hình riêng.

:::

:::python

Ở đây mỗi bên chỉ có một method, nên hàm nhận hàm cũng giữ được hai chiều tách rời:

```python
def notify_urgent(send, message):
    send(f"KHẨN: {message}")
    send(f"Nhắc lại: {message}")
```

Class đáng dùng khi mỗi bên có nhiều method hoặc giữ cấu hình riêng.

:::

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

:::java

- **JDBC:** code của bạn dùng API `java.sql`, còn driver của từng hãng database hiện thực phần bên dưới. Đây là ví dụ thường được nêu cho Bridge.
- **SLF4J:** API ghi log tách khỏi thư viện thực thi như Logback. Nhiều người cũng xem đây là Facade, tùy góc nhìn.

:::

:::typescript

- **React:** package `react` lo component và state, còn `react-dom` hay `react-native` lo việc hiển thị trên từng nền tảng.
- **Knex, Sequelize:** code truy vấn của bạn dùng một API chung, phần nói chuyện với từng loại database nằm ở driver như `pg` hay `mysql2`.

:::

:::python

- **`logging`:** `Logger` lo ghi gì và ở mức nào, `Handler` lo đưa log ra màn hình, file hay mạng. Thêm nơi nhận log không phải sửa `Logger`.
- **SQLAlchemy:** code truy vấn dùng một API chung, còn `Dialect` lo khác biệt của từng loại database.

:::

:::php

- **PDO:** code của bạn dùng một API chung, còn driver như `pdo_mysql` hay `pdo_pgsql` nói chuyện với từng loại database.
- **Monolog:** `Logger` lo ghi gì và ở mức nào, các handler lo đưa log ra file, email hay Slack.

:::

## Bài tập

1. Thêm `SlackChannel` và `ScheduledNotification` (in thêm giờ gửi). Đếm xem bạn phải sửa bao nhiêu class cũ. Đáp án đúng là 0.
2. Thiết kế điều khiển từ xa (cơ bản, nâng cao) và thiết bị (TV, radio) theo Bridge.
