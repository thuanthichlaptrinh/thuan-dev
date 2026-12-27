---
title: "Ứng dụng chat"
seoTitle: "Thiết kế ứng dụng chat: WebSocket, thứ tự tin nhắn"
description: "Giữ hàng trăm nghìn kết nối mở, chuyển tin gần như tức thì, đúng thứ tự và không mất tin khi rớt mạng."
hint: "giữ kết nối, không mất tin"
group: "case"
order: 29
stage: 4
---

## Yêu cầu

**Chức năng**

- Nhắn tin giữa hai người và trong nhóm tối đa 200 người.
- Người nhận đang mở ứng dụng thì thấy tin gần như ngay. Không mở thì nhận thông báo đẩy.
- Mở lại ứng dụng thì thấy đủ tin đã bỏ lỡ, trên mọi thiết bị.

**Phi chức năng**

- **Không mất tin** sau khi người gửi đã thấy dấu "đã gửi".
- Trong một cuộc trò chuyện, mọi người thấy tin theo cùng một thứ tự.
- Gửi lại khi mạng chập chờn không tạo tin trùng.

**Bỏ qua:** gọi thoại, mã hóa đầu cuối, tìm kiếm trong tin nhắn.

## Ước lượng tải

Giả định 1 triệu người dùng mỗi ngày, mỗi người gửi 40 tin, lúc cao điểm có 500.000 người đang kết nối.

| Việc | Cách tính | Kết quả |
|---|---|---|
| Tin mỗi giây | 40 triệu / 86.400 | khoảng 460 tin/giây |
| Cao điểm, giả định gấp 5 | 460 × 5 | khoảng 2.300 tin/giây |
| Dung lượng, giả định 300 byte mỗi tin | 40 triệu × 300 byte | 12 GB mỗi ngày |
| Sau một năm | 12 GB × 365 | khoảng 4,4 TB |
| Máy giữ kết nối, giả định 50.000 kết nối mỗi máy | 500.000 / 50.000 | 10 máy, cộng dự phòng |

Lượng tin không quá lớn. Điều lạ so với một web bình thường là **500.000 kết nối luôn mở**, và dung lượng tăng đều mỗi ngày.

## API

HTTP chỉ có client hỏi và server trả lời. Server không tự đẩy tin xuống được, nên cần [WebSocket](/system-design/mang-va-http): một kết nối hai chiều giữ mở.

Gửi tin, qua WebSocket:

```json
{ "type": "send", "conversationId": 8, "clientMsgId": "a1f0-17", "body": "7 giờ nhé" }
```

Server xác nhận đã lưu:

```json
{ "type": "ack", "clientMsgId": "a1f0-17", "seq": 105 }
```

Những việc còn lại vẫn dùng HTTP bình thường:

| Method | Đường dẫn | Việc |
|---|---|---|
| GET | `/api/conversations` | Danh sách cuộc trò chuyện |
| GET | `/api/conversations/8/messages?after=101` | Tin sau số 101 |
| PUT | `/api/conversations/8/read` | Đã đọc tới số nào |

## Mô hình dữ liệu

```sql
CREATE TABLE conversations (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    last_seq BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE members (
    conversation_id BIGINT NOT NULL REFERENCES conversations (id),
    user_id         BIGINT NOT NULL REFERENCES users (id),
    last_read_seq   BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
    conversation_id BIGINT      NOT NULL REFERENCES conversations (id),
    seq             BIGINT      NOT NULL,
    sender_id       BIGINT      NOT NULL REFERENCES users (id),
    client_msg_id   VARCHAR(64) NOT NULL,
    body            TEXT        NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (conversation_id, seq),
    UNIQUE (conversation_id, sender_id, client_msg_id)
);
```

`seq` là số thứ tự **trong từng cuộc trò chuyện**: 1, 2, 3... Gần như mọi thứ khó của đề này được giải bằng con số đó. Khóa chính `(conversation_id, seq)` cũng khớp với cách đọc: "các tin sau số 101 của cuộc trò chuyện 8". Số tin chưa đọc là `last_seq - last_read_seq`.

## Sơ đồ tổng thể

```flow
a: An (client) @ 0,0
b: Bình (client) @ 0,2
g1*: Máy kết nối 1 (service) @ 1,0 | WebSocket
g2*: Máy kết nối 2 (service) @ 1,2 | WebSocket
bus: Redis Pub/Sub (queue) @ 1,1
chat: Dịch vụ chat (service) @ 2,0
db: PostgreSQL (database) @ 3,0 | tin nhắn
push: Gửi push (worker) @ 2,2 | khi vắng mặt
a <-> g1
b <-> g2
g1 -> chat
chat -> db
chat.bottom --> bus.right
bus --> g2
chat --> push
caption: An và Bình nối vào hai máy khác nhau. Redis chuyển tin giữa các máy, còn PostgreSQL giữ bản chính.
```

Bấm qua từng bước để theo một tin nhắn đi từ An tới Bình, kể cả khi có thứ bị hỏng:

```simulation
chat
```

Máy kết nối chỉ giữ WebSocket và chuyển tin, không chứa quy tắc nghiệp vụ. Nhờ vậy phần nghiệp vụ được cập nhật thường xuyên mà không làm 500.000 người rớt mạng.

## Gửi một tin

```sequence
a: An
chat: Dịch vụ chat
db: PostgreSQL
bus: Redis
b: Bình
a -> chat: tin a1f0-17
chat -> db: lưu, lấy seq
db --> chat: seq 105
chat --> a: đã gửi, 105
chat -> bus: PUBLISH
bus --> b: tin 105
note bus,b: Bình rớt mạng thì tin này mất, nhưng database vẫn còn
caption: Lưu vào database xong mới báo đã gửi. Phần đẩy ngay chỉ để cho nhanh.
```

Dịch vụ chat cấp số thứ tự và lưu tin trong cùng một transaction:

```sql
BEGIN;
UPDATE conversations SET last_seq = last_seq + 1
WHERE id = 8
RETURNING last_seq;  -- 105

INSERT INTO messages (conversation_id, seq, sender_id, client_msg_id, body)
VALUES (8, 105, 1, 'a1f0-17', '7 giờ nhé');
COMMIT;
```

Hai người gửi cùng lúc thì `UPDATE` xếp họ thành hàng ở đúng một dòng. Vì vậy số không trùng, không nhảy cóc, và thứ tự giống nhau với mọi người. Đừng sắp xếp theo đồng hồ của điện thoại, vì đồng hồ các máy lệch nhau.

**Gửi lại không tạo tin trùng.** An gửi xong thì mất mạng trước khi nhận xác nhận, nên ứng dụng gửi lại với cùng `clientMsgId`. Ràng buộc `UNIQUE` từ chối dòng thứ hai, transaction rollback, và server trả lại `seq` đã cấp lần trước. Đây là một ví dụ của [idempotency](/system-design/idempotency-va-retry).

## Tìm đúng máy của người nhận

An nối vào máy 1, Bình nối vào máy 2. Máy 1 không có kết nối nào tới Bình.

Với Redis Pub/Sub, khi Bình kết nối, máy 2 đăng ký kênh của Bình. Ai muốn gửi cho Bình chỉ cần phát vào kênh đó:

```bash
SUBSCRIBE user:2                        # máy 2, khi Bình kết nối
SET online:2 1 EX 60                    # gia hạn mỗi lần có tín hiệu còn sống
PUBLISH user:2 '{"conversationId":8,"seq":105}'
```

Bình mở ứng dụng trên hai thiết bị thì cả hai máy đều đăng ký kênh `user:2`, nên cả hai đều nhận.

Pub/Sub không lưu lại gì: không ai nghe đúng lúc đó thì tin trôi mất. Ở đây chấp nhận được, vì bản chính nằm trong database và client biết cách tự lấy bù. Thấy khóa `online:2` đã hết hạn thì gửi thêm thông báo đẩy, xem [Hệ thống thông báo](/system-design/thong-bao).

## Lấy bù tin bỏ lỡ

Client luôn nhớ số lớn nhất đã nhận liền mạch trong mỗi cuộc trò chuyện.

```sequence
b: Bình
g: Máy kết nối
chat: Dịch vụ chat
db: PostgreSQL
warn b,g: Bình vào thang máy, mất kết nối
b -> g: nối lại
b -> chat: tin sau số 101?
chat -> db: seq > 101
db --> chat: 102 đến 105
chat --> b: 102 đến 105
g --> b: tin 107
note b: Thiếu 106 nên hỏi lại từ 105
caption: Số thứ tự liền nhau giúp client tự phát hiện chỗ thiếu, server không phải nhớ ai đã nhận gì.
```

Đây là lý do `seq` phải liền nhau. Nếu chỉ dùng thời gian hoặc mã ngẫu nhiên, client thấy tin 107 cũng không biết mình đang thiếu 106.

## Điểm nghẽn

- **Một máy kết nối chết,** 50.000 người cùng nối lại một lúc. Client phải chờ một khoảng ngẫu nhiên tăng dần trước khi thử lại. [Load balancer](/system-design/load-balancer) chia họ sang các máy còn sống.
- **Tín hiệu còn sống:** 500.000 kết nối, 30 giây một lần, là khoảng 16.700 tín hiệu mỗi giây. Xử lý ngay ở máy kết nối, gom lại rồi mới cập nhật Redis.
- **Nhóm đông người:** một tin trong nhóm 200 người thành 200 lượt phát. Tin vẫn chỉ lưu một lần. Đây là lý do đề giới hạn cỡ nhóm.
- **Bảng `messages` tăng 4,4 TB mỗi năm.** Đây là phần phải chia nhỏ sớm nhất. Chia theo `conversation_id` thì mọi truy vấn vẫn nằm gọn trong một shard, xem [Sharding](/system-design/sharding). Kiểu truy cập này cũng hợp với database dạng wide-column như Cassandra, xem [SQL và NoSQL](/system-design/sql-va-nosql).

## Đánh đổi

| Chọn | Được | Mất |
|---|---|---|
| WebSocket | Tin tới gần như tức thì | Server giữ trạng thái kết nối, cập nhật và chia tải khó hơn |
| Lưu xong mới báo đã gửi | Không mất tin | Chậm thêm một lượt ghi database |
| Pub/Sub không lưu | Đơn giản, nhanh | Client phải biết tự lấy bù |
| Thứ tự theo từng cuộc trò chuyện | Không cần thứ tự chung cho cả hệ thống | Mỗi cuộc trò chuyện chỉ ghi tuần tự được |

## Câu hỏi mở rộng

<details>
<summary>1. Vì sao không dùng một bộ đếm chung cho mọi cuộc trò chuyện?</summary>

Mọi tin trong hệ thống sẽ phải xếp hàng ở một chỗ, và client không còn biết mình thiếu tin nào: thấy số 107 rồi 112 có thể chỉ vì các số ở giữa thuộc cuộc trò chuyện khác.
</details>

<details>
<summary>2. Hiện "đã xem" trong nhóm 200 người có tốn không?</summary>

Lưu thì rẻ: mỗi người chỉ có một số `last_read_seq`. Phát thì tốn, vì mỗi người đọc lại tạo một thông báo tới 199 người còn lại. Nên gom vài giây một lần, và chỉ gửi cho người đang mở đúng cuộc trò chuyện đó.
</details>

<details>
<summary>3. Hệ thống nhỏ có bắt buộc dùng WebSocket không?</summary>

Không. Client hỏi lại vài giây một lần bằng `GET .../messages?after=101` là đủ cho vài trăm người, và dùng lại đúng cơ chế lấy bù. Thêm WebSocket sau mà không phải đổi mô hình dữ liệu.
</details>
