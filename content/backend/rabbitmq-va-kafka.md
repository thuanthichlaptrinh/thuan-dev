---
title: "RabbitMQ và Kafka"
seoTitle: "RabbitMQ và Kafka là gì, khác nhau thế nào? Nên chọn cái nào"
description: "RabbitMQ giao từng việc rồi xóa đi, Kafka ghi lại mọi sự kiện để nhiều nơi cùng đọc. Các thành phần của mỗi bên và cách chọn."
hint: "giao việc hay ghi nhật ký"
group: "operations"
order: 41
stage: 3
---

## Khái niệm

**RabbitMQ** là chương trình giữ các hàng đợi việc: nhận việc từ nơi này, giao cho nơi khác làm, làm xong thì xóa.

**Kafka** là chương trình ghi nhật ký sự kiện: ghi lại những chuyện đã xảy ra theo thứ tự, và giữ đó để nhiều nơi cùng đọc.

Cả hai đều dùng để **chuyển dữ liệu giữa các chương trình mà không bắt nhau chờ**. Ví dụ người dùng đăng ký tài khoản, hệ thống trả lời ngay, còn email chào mừng được gửi sau. Phần làm sau đó gọi là **việc chạy nền**.

## Những từ dùng chung

| Từ | Nghĩa |
|---|---|
| **Message** | Một mẩu dữ liệu được gửi đi, ví dụ "gửi email cho người dùng 7" |
| **Producer** | Chương trình gửi message |
| **Consumer** (hay worker) | Chương trình nhận message và xử lý |
| **Queue** (hàng đợi) | Nơi message nằm chờ tới lượt |
| **Broker** | Chương trình đứng giữa, giữ message. RabbitMQ và Kafka đều là broker |

Vì sao cần hàng đợi, và phải lo thêm những gì, có ở bài [Message queue](/system-design/message-queue).

## RabbitMQ hoạt động ra sao

RabbitMQ có ba phần:

- **Exchange** là bộ phận phân loại. Producer gửi message vào đây, kèm một nhãn.
- **Queue** giữ message cho tới khi có consumer xử lý xong.
- **Binding** là quy tắc nối hai phần trên: nhãn nào thì vào queue nào.

```flow
app: Producer (service) @ 0,0.5
ex*: Exchange (balancer) @ 1,0.5 | xem nhãn
q1: Queue email (queue) @ 2,0
q2: Queue ảnh (queue) @ 2,1
w1: Gửi email (worker) @ 3,0
w2: Thu nhỏ ảnh (worker) @ 3,1
app --> ex: gửi
ex --> q1
ex --> q2
q1 --> w1
q2 --> w2
caption: Producer chỉ biết exchange. Thêm queue mới không phải sửa producer.
```

Làm xong, consumer báo lại cho RabbitMQ. Lời báo đó gọi là **ack**, và lúc này message mới bị xóa. Consumer chết khi chưa kịp ack thì message được giao lại. Vì vậy một việc **có thể được làm hai lần**, và consumer phải chịu được điều đó.

Nhiều consumer cùng đọc một queue thì chia nhau việc, mỗi message giao cho một consumer.

## Kafka hoạt động ra sao

- **Topic** là một cuốn nhật ký có tên, ví dụ `posts`. Message mới được ghi nối vào cuối.
- **Consumer group** (nhóm) là các consumer cùng lo một việc. Kafka nhớ riêng từng nhóm đã đọc tới đâu.

```flow
app: Producer (service) @ 0,1
topic*: Topic posts (queue) @ 1,1 | giữ 7 ngày
mail: Nhóm email (worker) @ 2,0 | đọc tới 105
search: Nhóm tìm kiếm (worker) @ 2,1 | đọc tới 98
stat: Nhóm thống kê (worker) @ 2,2 | đọc từ đầu
app --> topic: bài mới
topic.right --> mail.left
topic.right --> search.left
topic.right --> stat.left
caption: Ba nhóm đọc cùng một topic, nhanh chậm khác nhau mà không ảnh hưởng nhau.
```

Đọc xong, message **vẫn nằm đó**. Nhờ vậy, một nhóm mới tạo sau này vẫn đọc lại được các message cũ. Mặc định Kafka giữ message 7 ngày rồi xóa, dù đã có ai đọc hay chưa.

## Khác nhau ở đâu

| | RabbitMQ | Kafka |
|---|---|---|
| Message thường là | Việc cần làm: "gửi email cho người 7" | Chuyện đã xảy ra: "người 7 vừa đăng bài" |
| Xử lý xong thì | Xóa | Vẫn giữ tới hết hạn |
| Đọc lại | Không, với queue thông thường | Được |
| Nhiều nơi cùng nhận | Mỗi nơi cần một queue riêng | Mỗi nơi là một nhóm, đọc chung topic |

## Ví dụ

Nhóm thống kê bị lỗi, đếm sai số bài viết mấy ngày qua. Với Kafka, bạn sửa lỗi, dừng nhóm đó, rồi đưa vị trí đọc về đầu. Lệnh này làm bước cuối:

```bash
bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 \
  --group stats --topic posts \
  --reset-offsets --to-earliest --execute
```

Bật nhóm lại là nó đếm lại từ message cũ nhất còn lưu. Các nhóm khác không bị ảnh hưởng. Bỏ `--execute` thì lệnh chỉ cho xem trước, chưa đổi gì.

Với RabbitMQ, message đã xử lý thì không còn để đọc lại.

## Khi nào dùng

| Tình huống | Chọn |
|---|---|
| Ít việc nền, một ứng dụng | Một bảng trong database, hoặc [Redis](/backend/redis-can-biet) |
| Nhiều loại việc, cần phân loại và thử lại từng việc | RabbitMQ |
| Nhiều hệ thống cùng cần một dòng sự kiện | Kafka |
| Cần đọc lại dữ liệu đã qua | Kafka |

Hệ thống nhỏ nên bắt đầu ở dòng đầu tiên. Nhiều framework có sẵn phần này, như Laravel Queue. Chỉ đổi khi việc quá nhiều, hoặc nhiều hệ thống cùng cần nhận.

## Khi đã quen

Phần này dành cho lúc bạn bắt tay cài đặt. Mặc định tra theo tài liệu RabbitMQ 4.4 và Kafka 4.4, tháng 12/2026.

| | Được | Mất |
|---|---|---|
| RabbitMQ | Phân loại linh hoạt, theo dõi từng message | Xử lý xong là hết |
| Kafka | Đọc lại được, nhiều nơi dùng chung | Nhiều khái niệm hơn, vận hành nặng hơn |

### RabbitMQ

**Ba loại exchange hay dùng:**

| Loại | Chuyển vào queue nào |
|---|---|
| `direct` | Queue có nhãn giống hệt, như `user.created` |
| `topic` | Queue có mẫu khớp, như `user.*` |
| `fanout` | Mọi queue đã nối vào, không xem nhãn |

Không queue nào khớp thì mặc định message **bị bỏ đi** mà producer không hay biết.

**Prefetch** là số message một consumer được cầm cùng lúc khi chưa ack. Không đặt thì một consumer có thể ôm hết việc trong khi consumer khác ngồi không. Việc chậm thì đặt số nhỏ, ví dụ 1.

**Dead letter exchange** là nơi nhận message bị từ chối hoặc hết hạn. Không có nó, chúng mất luôn. Lệnh này áp dụng cho các queue có tên bắt đầu bằng `email`. Bạn phải tạo sẵn exchange `failed` và một queue nối vào nó:

```bash
rabbitmqctl set_policy email-dlx "^email" \
  '{"dead-letter-exchange":"failed"}' --apply-to queues
```

### Kafka

**Partition** là một phần của topic. Producer gắn cho message một key, ví dụ mã người dùng. Message cùng key vào cùng một partition và được đọc đúng thứ tự.

Trong một nhóm, mỗi partition chỉ do một consumer đọc. Mặc định topic mới chỉ có **một** partition, nên thêm consumer cũng không nhanh hơn. Hãy chọn số partition từ đầu, vì tăng về sau có thể làm cùng một key sang partition khác.

**Offset** là số thứ tự của message trong một partition. "Đọc tới đâu" của mỗi nhóm chính là con số này.

**Nhóm mới mặc định chỉ thấy message đến sau.** Muốn đọc cả message cũ, đặt `auto.offset.reset` thành `earliest`.

Đọc tiếp: [Outbox và saga](/system-design/outbox-va-saga) để không mất message giữa database và broker, [Hệ thống thông báo](/system-design/thong-bao) để xem một thiết kế trọn vẹn.

## Tự kiểm tra

<details>
<summary>1. Xử lý xong một message, RabbitMQ và Kafka làm gì với nó?</summary>

RabbitMQ xóa khỏi queue sau khi nhận ack. Kafka vẫn giữ tới hết thời gian lưu, mặc định 7 ngày.
</details>

<details>
<summary>2. Consumer gửi email xong nhưng chết trước khi ack. Chuyện gì xảy ra?</summary>

RabbitMQ không biết việc đã xong nên giao lại message. Người dùng có thể nhận hai email. Vì vậy consumer phải chịu được việc làm trùng.
</details>

<details>
<summary>3. Một trang blog nhỏ chỉ cần gửi email chào mừng. Chọn gì?</summary>

Một bảng trong database hoặc Redis là đủ. Chỉ có một loại việc và một nơi nhận, thêm RabbitMQ hay Kafka là thêm thứ phải trông coi.
</details>
