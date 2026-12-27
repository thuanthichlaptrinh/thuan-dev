---
title: "Hệ thống đặt vé"
seoTitle: "Thiết kế hệ thống đặt vé: chống bán trùng ghế"
description: "Từ một ứng dụng và một database tới hệ thống chịu được 10.000 người giành 500 ghế mà không bán trùng ghế nào."
hint: "nhiều người giành một ghế"
group: "case"
order: 26
stage: 4
---

## Yêu cầu

**Chức năng**

- Xem sự kiện và sơ đồ ghế.
- Chọn 1 đến 4 ghế của một sự kiện, giữ trong 10 phút để thanh toán.
- Thanh toán xong thì nhận vé qua email. Không thanh toán thì ghế được nhả ra bán tiếp.

**Phi chức năng**

- **Không bao giờ bán một ghế cho hai người.** Đây là yêu cầu quan trọng nhất.
- Đặt nhiều ghế là tất cả hoặc không: một ghế đã có người lấy thì cả đơn thất bại.
- Chịu được lúc mở bán: 10.000 người cùng giành 500 ghế.
- Sơ đồ ghế được phép cũ vài giây. Quyết định bán thì không.

**Bỏ qua:** bán lại vé, chọn ghế tự động, gợi ý sự kiện.

## Ước lượng tải

Ngày thường, giả định 100.000 lượt xem sự kiện mỗi ngày: 100.000 / 86.400, chỉ khoảng 1,2 request/giây. Một máy là thừa.

Lúc mở bán thì khác hẳn. Giả định 10.000 người vào cùng lúc, trang sơ đồ ghế tự làm mới 2 giây một lần, và ai cũng bấm đặt trong 10 giây đầu:

| Việc | Cách tính | Kết quả |
|---|---|---|
| Đọc sơ đồ ghế | 10.000 người / 2 giây | 5.000 request/giây |
| Bấm giữ ghế | 10.000 lần / 10 giây | 1.000 request/giây |
| Đơn thành công | 500 ghế / 2 ghế mỗi đơn | 250 đơn |

Hai điều rút ra:

- Tải không đều. Hệ thống rảnh gần như cả năm và căng trong vài phút.
- 10.000 người chỉ có 250 đơn thành công, tức là 97,5% sẽ về tay không. Phần lớn công sức là **từ chối thật nhanh và đúng**.

Dung lượng không đáng lo: cả năm 1.000 sự kiện, mỗi sự kiện 500 ghế, cũng chỉ 500.000 dòng ghế.

## API

| Method | Đường dẫn | Việc |
|---|---|---|
| GET | `/api/events/1/seats` | Sơ đồ ghế |
| POST | `/api/bookings` | Giữ ghế, trả về đơn `PENDING` và hạn giữ |
| POST | `/api/bookings/55/payments` | Bắt đầu thanh toán |
| GET | `/api/bookings/55` | Xem trạng thái đơn |

```http
POST /api/bookings
Idempotency-Key: 7f3c9a

{ "eventId": 1, "seatIds": [10, 11] }
```

```http
201 Created

{ "id": 55, "status": "PENDING", "totalAmount": 1000000, "expiresAt": "2027-01-10T13:10:00Z" }
```

Ghế đã có người giữ thì trả `409 Conflict`. Tổng tiền do server tính từ giá trong database, không nhận từ client. `Idempotency-Key` giúp client gửi lại khi mất mạng mà không tạo đơn thứ hai, xem [Idempotency và retry](/system-design/idempotency-va-retry).

## Mô hình dữ liệu

```sql
CREATE TABLE bookings (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT      NOT NULL REFERENCES users (id),
    event_id     BIGINT      NOT NULL REFERENCES events (id),
    status       VARCHAR(20) NOT NULL
                 CHECK (status IN ('PENDING', 'CONFIRMED', 'EXPIRED', 'CANCELLED')),
    total_amount BIGINT      NOT NULL CHECK (total_amount >= 0),
    expires_at   TIMESTAMPTZ NOT NULL
);

CREATE TABLE seats (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id   BIGINT      NOT NULL REFERENCES events (id),
    label      VARCHAR(20) NOT NULL,
    price      BIGINT      NOT NULL CHECK (price >= 0),
    status     VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
               CHECK (status IN ('AVAILABLE', 'HELD', 'SOLD')),
    booking_id BIGINT      REFERENCES bookings (id),
    held_until TIMESTAMPTZ,
    UNIQUE (event_id, label)
);
```

Mỗi ghế là một dòng, và dòng đó nói rõ ghế đang thuộc đơn nào. Đơn còn có bảng `booking_items` chép lại giá từng ghế lúc mua, để đổi giá về sau không ảnh hưởng đơn cũ. Tiền lưu bằng số nguyên, đơn vị đồng.

## Sơ đồ tổng thể

Bắt đầu bằng bản nhỏ nhất: một ứng dụng, một PostgreSQL. Bản này đã đúng, chỉ chưa chịu được lúc mở bán. Mỗi thành phần thêm vào sau đó giải quyết một vấn đề cụ thể:

| Vấn đề | Thêm gì |
|---|---|
| Một máy ứng dụng chết là cả hệ thống dừng | Nhiều instance sau [load balancer](/system-design/load-balancer) |
| 5.000 lượt đọc sơ đồ ghế mỗi giây | [Cache](/system-design/cache) với TTL 1 giây, ảnh và file tĩnh qua [CDN](/system-design/cdn-va-object-storage) |
| 10.000 người cùng xông vào | Phòng chờ, cho vào từng đợt |
| Gửi email chậm hoặc lỗi | [Message queue](/system-design/message-queue) và worker |

```flow
user: Người mua (client) @ 0,1
wait*: Phòng chờ (service) @ 1,0 | cho vào từng đợt
lb: Load balancer (balancer) @ 1,1
app: Ứng dụng (service) @ 2,1 | nhiều instance
redis: Redis (cache) @ 2,0 | cache, hàng chờ
db*: PostgreSQL (database) @ 3,1 | quyết định bán
pay: Cổng thanh toán (external) @ 3,0
queue: Hàng đợi (queue) @ 2,2
mail: Gửi vé (worker) @ 3,2
user.top -> wait.left
user -> lb
lb -> app
wait -> redis
app -> redis
app -> db
app.right -> pay.left
app --> queue
queue --> mail
caption: Mọi thứ xung quanh chỉ để giảm tải. Quyết định ghế thuộc về ai luôn nằm ở một chỗ duy nhất là PostgreSQL.
```

Bấm qua từng bước để xem hệ thống lớn dần ra sao trong lúc mở bán:

```simulation
dat-ve
```

## Giữ ghế mà không bán trùng

Cách viết đầu tiên thường là: đọc ghế, thấy còn trống thì cập nhật. Hai request có thể cùng đọc thấy trống trước khi bên nào kịp ghi, và cả hai đều bán. Đặt hai lệnh đó trong một transaction cũng không cứu được, lý do ở [Transaction và lock](/system-design/transaction-va-lock).

Cách sửa là gộp kiểm tra và ghi vào **một câu lệnh**, rồi đếm số dòng đổi được:

```sql
BEGIN;

INSERT INTO bookings (user_id, event_id, status, total_amount, expires_at)
VALUES (7, 1, 'PENDING', 1000000, now() + interval '10 minutes')
RETURNING id;  -- 55

-- Khóa theo id tăng dần để hai đơn chọn chéo ghế không chờ nhau mãi
SELECT id FROM seats WHERE id IN (10, 11) ORDER BY id FOR UPDATE;

UPDATE seats
SET status = 'HELD', booking_id = 55, held_until = now() + interval '10 minutes'
WHERE id IN (10, 11)
  AND event_id = 1
  AND (status = 'AVAILABLE' OR (status = 'HELD' AND held_until < now()));
-- Phải đổi đúng 2 dòng. Ít hơn thì ROLLBACK và trả 409

COMMIT;
```

```sequence
a: Khách A
b: Khách B
app: Ứng dụng
db: PostgreSQL
a -> app: giữ ghế 10
b -> app: giữ ghế 10
app -> db: UPDATE cho A
app -> db: UPDATE cho B
note db: B chờ A commit
db --> app: A đổi 1 dòng
app --> a: 201, giữ 10 phút
db --> app: B đổi 0 dòng
app --> b: 409, đã có người
caption: Database xếp hai lệnh ghi cùng một dòng thành hàng. Người sau thấy điều kiện không còn đúng nên không đổi được dòng nào.
```

Khách chọn trùng ghế nhận câu trả lời gần như ngay, vì transaction rất ngắn. Tuyệt đối không gọi cổng thanh toán bên trong transaction này: khóa sẽ bị giữ suốt thời gian chờ mạng.

## Hết 10 phút thì sao

Điều kiện `held_until < now()` ở trên đã cho phép người sau lấy ghế quá hạn ngay, không cần chờ ai dọn. Một worker chạy định kỳ chỉ để dữ liệu gọn và sơ đồ ghế hiện đúng: chuyển đơn quá hạn thành `EXPIRED`, trả ghế về `AVAILABLE`.

Nhờ vậy, worker chết vài phút cũng không làm kẹt ghế nào.

## Khi thanh toán về muộn

Đây là tình huống khó nhất. Khách trả tiền ở phút 9:59, thông báo từ cổng thanh toán tới nơi ở phút 10:05, và ghế đã có người khác giữ.

```sql
BEGIN;
UPDATE bookings SET status = 'CONFIRMED'
WHERE id = 55 AND status = 'PENDING';      -- phải đổi 1 dòng

UPDATE seats SET status = 'SOLD', held_until = NULL
WHERE booking_id = 55 AND status = 'HELD'; -- phải đổi đủ số ghế của đơn
COMMIT;
```

Đủ ghế thì xác nhận. Đơn không còn `PENDING` hoặc thiếu dù chỉ một ghế thì rollback, đánh dấu đơn `EXPIRED`, trả lại các ghế đơn còn giữ và **hoàn tiền**. Để chuyện này hiếm xảy ra, đặt hạn của phiên thanh toán ngắn hơn hạn giữ ghế, ví dụ 8 phút.

Email vé cũng cần cẩn thận: xác nhận đơn xong mà ứng dụng chết trước khi gửi thì khách mất vé. Ghi việc "gửi email" vào database trong cùng transaction rồi mới đẩy ra hàng đợi, xem [Outbox và saga](/system-design/outbox-va-saga). Phần tiền bạc nằm ở bài [Thanh toán](/system-design/thanh-toan).

## Phòng chờ lúc mở bán

Cho cả 10.000 người vào thì 9.750 người chỉ tạo thêm tải rồi ra về. Phòng chờ giữ họ ở ngoài và cho vào từng đợt vừa sức.

Cỡ mỗi đợt tính ngược từ sức chứa. Giả định hệ thống chạy thoải mái với 1.000 người bên trong, mỗi người ở lại trung bình 5 phút, vậy mỗi phút cho vào 1.000 / 5 = 200 người.

Hàng chờ có thể dùng sorted set của Redis, điểm số là thời điểm vào hàng:

```bash
ZADD waiting:event:1 NX 1799586000123 user:42   # vào hàng, gọi lại không mất chỗ
ZRANK waiting:event:1 user:42                   # còn bao nhiêu người phía trước
ZPOPMIN waiting:event:1 200                     # mỗi phút lấy ra 200 người
SET admitted:1:user:42 1 EX 900                 # được vào trong 15 phút
```

Ứng dụng chỉ nhận request đặt ghế từ người có `admitted`. Trang chờ chỉ hỏi "tới lượt chưa" vài giây một lần, là một lệnh đọc rất rẻ. Khi 500 ghế đã bán hết, báo ngay cho những người còn chờ thay vì để họ đợi vô ích.

Phòng chờ chỉ là lớp giảm tải. Redis mất dữ liệu thì hàng chờ xáo trộn, nhưng không ghế nào bị bán trùng, vì chốt chặn vẫn nằm ở PostgreSQL. Kết hợp thêm [rate limiting](/system-design/rate-limiting) để chặn công cụ mua tự động.

## Điểm nghẽn

- **PostgreSQL là nơi duy nhất ghi.** Với 200 người vào mỗi phút, lượng ghi rất nhỏ. Phần đọc đã có cache đỡ. Database này cần bản sao để chuyển sang khi hỏng, xem [Replication](/system-design/replication).
- **Một ghế rất nhiều người muốn** thành hàng chờ khóa ở đúng một dòng. Transaction ngắn và phòng chờ giữ cho hàng đó không dài.
- **Cache sơ đồ ghế hết hạn mỗi giây,** hàng nghìn request có thể cùng dồn xuống database. Chỉ cho một request đi tính lại, số còn lại dùng bản cũ.
- **Cổng thanh toán chậm** làm request treo dây chuyền. Đặt timeout và ngắt khi lỗi liên tục, xem [Timeout và circuit breaker](/system-design/timeout-va-circuit-breaker).

## Đánh đổi

| Chọn | Được | Mất |
|---|---|---|
| Giữ ghế trong PostgreSQL thay vì Redis | Ghế và đơn nằm trong một transaction | Database chịu mọi lượt ghi |
| Giữ ghế 10 phút | Khách yên tâm thanh toán | Ghế có thể bị giữ rồi bỏ, người khác lỡ mất |
| Sơ đồ ghế cũ tối đa 1 giây | Giảm gần hết lượt đọc | Đôi khi bấm vào ghế vừa bị lấy |
| Phòng chờ | Hệ thống luôn ở mức tải biết trước | Khách phải đợi, thêm một phần phải vận hành |

## Câu hỏi mở rộng

<details>
<summary>1. Admin hủy sự kiện đúng lúc có người đang đặt thì sao?</summary>

Khóa trên bảng `seats` không ngăn được, vì hai bên sửa hai bảng khác nhau. Khi giữ ghế, đọc sự kiện bằng `SELECT ... FOR SHARE` và kiểm tra trạng thái. Lệnh hủy sự kiện phải chờ các đơn đang dở xong, và đơn đến sau sẽ thấy sự kiện đã hủy. Nhiều đơn vẫn cùng giữ được khóa `FOR SHARE` nên không chặn nhau.
</details>

<details>
<summary>2. Làm sao để một người không giữ hết ghế đẹp rồi bỏ?</summary>

Giới hạn số đơn `PENDING` của mỗi tài khoản cho một sự kiện, ví dụ một đơn. Muốn đúng cả khi gửi nhiều request cùng lúc thì đặt ràng buộc ở database: unique index trên `(user_id, event_id)` với điều kiện `status = 'PENDING'`.
</details>

<details>
<summary>3. Khi nào mới cần chia nhỏ database?</summary>

Khi nhiều sự kiện lớn mở bán cùng lúc vượt quá sức ghi của một máy. Chia theo `event_id` rất tự nhiên, vì mỗi đơn chỉ thuộc một sự kiện nên transaction không phải chạy qua nhiều shard. Xem [Sharding](/system-design/sharding).
</details>
