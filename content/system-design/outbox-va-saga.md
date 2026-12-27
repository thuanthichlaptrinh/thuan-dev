---
title: "Outbox và saga"
seoTitle: "Outbox pattern và saga: giữ dữ liệu khớp giữa dịch vụ"
description: "Khi một việc trải qua nhiều hệ thống, không còn transaction chung để dựa vào. Outbox giữ message không mất, saga hoàn tác khi lỗi."
hint: "nhiều hệ thống vẫn khớp nhau"
group: "reliability"
order: 21
stage: 3
---

## Vấn đề

Đặt vé xong, ứng dụng ghi đơn vào database rồi gửi message "đơn 55 đã đặt" để gửi email. Hai hệ thống khác nhau, nên không có transaction nào bao được cả hai.

```sequence
app: Ứng dụng
db: Database
mq: Hàng đợi
app -> db: COMMIT đơn 55
db --> app: xong
warn app: Ứng dụng chết ở đây
note mq: Không có message nào
caption: Đơn đã tồn tại nhưng không ai biết để gửi vé. Không có lỗi nào được báo ra.
```

Đảo thứ tự cũng không ổn: gửi message trước rồi database rollback, khách nhận email cho một đơn không có thật. Đây gọi là vấn đề **dual write**: ghi vào hai nơi thì luôn có khe hở ở giữa.

## Ý tưởng

Chỉ ghi vào **một** nơi. Ghi luôn message vào một bảng trong cùng database, cùng transaction với đơn. Hoặc có cả hai, hoặc không có gì. Một tiến trình riêng đọc bảng đó rồi gửi đi sau. Bảng này gọi là **outbox**.

```flow
app: Ứng dụng (service) @ 0,0
db*: Database (database) @ 1,0 | đơn và outbox
relay: Relay (worker) @ 2,0
mq: Hàng đợi (queue) @ 2,1
mail: Gửi email (worker) @ 1,1
app -> db: 1 transaction
relay -> db: đọc outbox
relay --> mq
mq --> mail
caption: Ứng dụng chỉ ghi database. Relay lo việc đưa message ra ngoài, và thử lại tới khi được.
```

Theo dõi một đơn qua từng bước, từ lúc ứng dụng chết giữa chừng tới khi mọi thứ được bù trừ:

```simulation
outbox-va-saga
```

## Outbox

```sql
CREATE TABLE outbox (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type         TEXT        NOT NULL,
    payload      JSONB       NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at TIMESTAMPTZ
);
CREATE INDEX idx_outbox_pending ON outbox (id) WHERE published_at IS NULL;
```

```sql
BEGIN;
UPDATE seats SET status = 'SOLD' WHERE id = 10 AND status = 'AVAILABLE';
INSERT INTO bookings (user_id, event_id, total_amount) VALUES (7, 42, 500000);
INSERT INTO outbox (type, payload) VALUES ('booking.confirmed', '{"seatId":10,"userId":7}');
COMMIT;
```

### Đưa message ra ngoài

| Cách | Hoạt động | Được | Mất |
|---|---|---|---|
| Polling | Cứ vài trăm mili giây lại đọc các dòng chưa gửi | Dễ làm, không cần thêm công cụ | Trễ một chút, thêm truy vấn đều đặn |
| CDC | Đọc nhật ký ghi của database (WAL trong PostgreSQL) | Gần như tức thì, không phải truy vấn bảng | Thêm một hệ thống phải vận hành |

CDC là viết tắt của change data capture. Với hầu hết dự án, bắt đầu bằng polling là hợp lý:

```sql
BEGIN;
SELECT id, type, payload FROM outbox
WHERE published_at IS NULL
ORDER BY id LIMIT 100
FOR UPDATE SKIP LOCKED;
-- gửi từng message, chờ broker xác nhận đã nhận
UPDATE outbox SET published_at = now() WHERE id = ANY('{901,902}');
COMMIT;
```

`SKIP LOCKED` cho phép chạy nhiều relay mà không giành nhau, đổi lại thứ tự gửi giữa các relay không còn được giữ. Cần thứ tự thì chạy một relay, hoặc chia theo mã đơn.

Lưu ý dùng `published_at IS NULL`, đừng nhớ "đã gửi tới id nào". Transaction có `id` nhỏ có thể commit sau transaction có `id` lớn, và cách nhớ số cuối sẽ bỏ sót nó.

### Vẫn có thể gửi trùng

Relay gửi xong rồi chết trước khi đánh dấu, lần sau nó gửi lại. Outbox bảo đảm message **không mất**, không bảo đảm chỉ tới một lần. Bên nhận phải tự nhận ra message trùng, xem [Idempotency và retry](/system-design/idempotency-va-retry).

## Saga

Outbox giải quyết "báo cho nơi khác biết". Còn khi nơi khác có thể **từ chối** thì sao?

Đặt vé gồm ba bước ở ba dịch vụ: giữ ghế, trừ tiền, phát vé. Trừ tiền xong mà phát vé lỗi thì không thể rollback chung. **Saga** chia việc lớn thành chuỗi transaction nhỏ, mỗi bước có một bước **bù trừ** để hoàn tác về mặt nghiệp vụ.

| Bước | Bù trừ |
|---|---|
| Giữ ghế 10 phút | Nhả ghế |
| Trừ tiền | Hoàn tiền |
| Phát vé | Hủy mã vé |

```sequence
saga: Điều phối
seat: Dịch vụ ghế
pay: Thanh toán
ticket: Phát vé
saga -> seat: giữ ghế 10
seat --> saga: đã giữ
saga -> pay: trừ 500.000 đồng
pay --> saga: đã trừ
saga -> ticket: phát vé
warn ticket: Không phát được vé
saga -> pay: hoàn 500.000 đồng
saga -> seat: nhả ghế 10
caption: Bước ba lỗi thì chạy bù trừ cho các bước đã xong, theo thứ tự ngược lại.
```

### Ai điều khiển

| | Choreography | Orchestration |
|---|---|---|
| Cách làm | Mỗi dịch vụ nghe sự kiện của bước trước rồi tự làm bước của mình | Một nơi điều phối ra lệnh từng bước |
| Được | Ít phụ thuộc, không có điểm trung tâm | Nhìn một chỗ thấy cả quy trình và đang ở bước nào |
| Mất | Quy trình nằm rải rác, khó biết đơn đang kẹt ở đâu | Nơi điều phối phải được xây và vận hành |
| Hợp với | Hai, ba bước đơn giản | Nhiều bước, có rẽ nhánh, có tiền |

Cách thứ hai giống [Mediator](/design-pattern/mediator) ở quy mô nhiều dịch vụ. Dù chọn cách nào, trạng thái của saga phải được **lưu lại sau mỗi bước**. Nơi điều phối chết giữa chừng thì khởi động lại phải biết làm tiếp từ đâu.

### Giới hạn của bù trừ

- **Người khác thấy được trạng thái dở dang.** Giữa lúc trừ tiền và phát vé, khách đã thấy bị trừ tiền. Hãy có trạng thái rõ ràng như `PENDING`, đừng giả vờ mọi thứ xảy ra cùng lúc.
- **Có việc không hoàn tác được.** Email đã gửi không thu lại được. Đặt những việc như vậy ở cuối, sau khi mọi thứ có thể thất bại đã xong.
- **Bù trừ cũng có thể lỗi.** Hoàn tiền phải thử lại tới khi được, nên nó cũng cần idempotent. Thử mãi không xong thì phải có cảnh báo để người xử lý.

## So với 2PC

**Two-phase commit** cho phép commit trên nhiều database như một transaction. Một nơi điều phối hỏi tất cả "sẵn sàng chưa", mọi bên đồng ý thì ra lệnh commit.

| | 2PC | Saga |
|---|---|---|
| Người ngoài thấy trạng thái dở dang | Hầu như không | Có |
| Khi nơi điều phối chết giữa chừng | Các bên giữ khóa và chờ | Các bước đã xong vẫn yên, làm tiếp sau |
| Yêu cầu | Mọi bên phải hỗ trợ cùng giao thức | Chỉ cần gọi được API và có bước bù trừ |

Cổng thanh toán hay dịch vụ email không tham gia 2PC, nên với quy trình có bên thứ ba, saga thường là lựa chọn duy nhất.

## Đánh đổi

| Được | Mất |
|---|---|
| Không mất sự kiện khi ứng dụng chết | Thêm bảng, thêm tiến trình, phải dọn dữ liệu cũ |
| Quy trình dài qua nhiều dịch vụ vẫn về được trạng thái đúng | Dữ liệu có lúc chưa khớp nhau |
| Không phải giữ khóa qua mạng | Mỗi bước phải viết và kiểm thử thêm bước bù trừ |

## Khi nào dùng

- **Outbox:** ghi database rồi phải báo cho hệ thống khác, và mất thông báo là có hại.
- **Saga:** nghiệp vụ đi qua nhiều dịch vụ hoặc bên thứ ba, mỗi bước đều có thể bị từ chối.

## Khi nào chưa cần

- Mọi dữ liệu nằm trong một database. Dùng một transaction, đơn giản và chắc chắn hơn nhiều. Xem [Transaction và lock](/system-design/transaction-va-lock).
- Mất vài sự kiện không sao, ví dụ đếm lượt xem.
- Bạn đang tách dịch vụ rồi mới thấy cần saga ở khắp nơi. Có thể ranh giới dịch vụ đang sai, xem [Microservices](/system-design/microservices).

## Trong thực tế

- **Debezium** đọc nhật ký của PostgreSQL, MySQL và nhiều database khác rồi đưa thay đổi sang Kafka. Nó có sẵn phần hỗ trợ bảng outbox.
- **Temporal** và **AWS Step Functions** lưu trạng thái từng bước của quy trình dài, làm thay phần khó nhất của nơi điều phối.
- **PostgreSQL** hỗ trợ 2PC qua `PREPARE TRANSACTION`, nhưng mặc định tắt vì `max_prepared_transactions` bằng 0. Transaction đã chuẩn bị mà bị bỏ quên sẽ giữ khóa mãi.

## Tự kiểm tra

<details>
<summary>1. Gửi message ngay bên trong transaction, trước khi commit, có giải quyết được dual write không?</summary>

Không. Message đã đi rồi mà commit vẫn có thể thất bại. Bên nhận còn có thể xử lý message trước khi đơn kịp xuất hiện trong database.
</details>

<details>
<summary>2. Outbox có bảo đảm email chỉ gửi một lần không?</summary>

Không. Nó bảo đảm sự kiện không bị mất. Relay chết trước khi đánh dấu thì sẽ gửi lại, nên bên nhận phải tự bỏ qua message trùng.
</details>

<details>
<summary>3. Vì sao gửi email xác nhận nên là bước cuối của saga?</summary>

Vì không thu hồi được. Đặt nó trước bước còn có thể thất bại thì khách nhận email cho một đơn bị hủy.
</details>
