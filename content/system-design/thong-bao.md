---
title: "Hệ thống thông báo"
seoTitle: "Thiết kế hệ thống thông báo: push, email, SMS"
description: "Gửi hàng triệu push, email và SMS qua dịch vụ bên ngoài mà không mất, không làm phiền và ít gửi trùng nhất có thể."
hint: "gửi qua dịch vụ ngoài"
group: "case"
order: 30
stage: 4
---

## Yêu cầu

**Chức năng**

- Dịch vụ khác gọi một API để gửi thông báo qua push, email hoặc SMS.
- Hai loại: **giao dịch** (vé đã mua, mã đăng nhập) và **quảng bá** (sự kiện mới mở bán).
- Người dùng tắt được từng loại, từng kênh.

**Phi chức năng**

- Thông báo giao dịch gửi đi trong vài giây và không được mất.
- Quảng bá được phép chậm, và không được làm chậm thông báo giao dịch.
- Hạn chế gửi trùng tới mức thấp nhất.

**Bỏ qua:** trình soạn thảo mẫu, phân tích hiệu quả chiến dịch.

## Ước lượng tải

Giả định 2 triệu người dùng, mỗi người nhận trung bình 5 thông báo mỗi ngày.

| Việc | Cách tính | Kết quả |
|---|---|---|
| Trung bình | 10 triệu / 86.400 | khoảng 116 thông báo/giây |
| Một chiến dịch gửi hết trong 10 phút | 2 triệu / 600 giây | khoảng 3.300 thông báo/giây |
| Cùng chiến dịch qua email, giả định nhà cung cấp cho 500 email/giây | 2 triệu / 500 | 4.000 giây, khoảng 67 phút |
| Lịch sử, giả định 200 byte mỗi dòng | 10 triệu × 200 byte | 2 GB mỗi ngày |

Tải rất gồ ghề, và tốc độ thật do **nhà cung cấp bên ngoài** quyết định. Phần việc chính là giữ những gì chưa gửi được ở một chỗ an toàn, rồi gửi dần.

## API

```http
POST /api/notifications

{
  "eventKey": "booking:55:confirmed",
  "type": "TRANSACTIONAL",
  "userId": 7,
  "template": "booking_confirmed",
  "data": { "eventName": "Đêm nhạc mùa đông", "seats": "A10, A11" }
}
```

```http
202 Accepted
```

`202` nghĩa là đã nhận, chưa gửi. Bên gọi không phải chờ nhà cung cấp email.

`eventKey` do bên gọi đặt, mô tả **sự việc**, không phải lần gọi. Gọi lại với cùng key thì không tạo thông báo mới.

Bên gọi chỉ nói "chuyện gì xảy ra, với ai". Chọn kênh nào, bằng ngôn ngữ nào, người dùng có tắt không là việc của hệ thống thông báo.

## Mô hình dữ liệu

```sql
CREATE TABLE preferences (
    user_id BIGINT      NOT NULL REFERENCES users (id),
    type    VARCHAR(20) NOT NULL,
    channel VARCHAR(10) NOT NULL CHECK (channel IN ('PUSH', 'EMAIL', 'SMS')),
    enabled BOOLEAN     NOT NULL,
    PRIMARY KEY (user_id, type, channel)
);

CREATE TABLE deliveries (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_key  VARCHAR(100) NOT NULL,
    user_id    BIGINT       NOT NULL REFERENCES users (id),
    channel    VARCHAR(10)  NOT NULL,
    status     VARCHAR(20)  NOT NULL DEFAULT 'QUEUED'
               CHECK (status IN ('QUEUED', 'SENT', 'FAILED')),
    attempts   INT          NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (event_key, user_id, channel)
);
```

Một dòng `deliveries` là một lần gửi tới một người qua một kênh. Ràng buộc `UNIQUE` là chốt chống tạo trùng.

## Sơ đồ tổng thể

```flow
src: Dịch vụ đặt vé (service) @ 0,1
api: Thông báo (service) @ 1,1 | chọn kênh
db: PostgreSQL (database) @ 1,0 | cài đặt, lịch sử
q1*: Hàng gấp (queue) @ 2,0 | giao dịch
q2: Hàng thường (queue) @ 2,2 | quảng bá
w: Worker (worker) @ 3,1 | từng kênh một
out: Nhà cung cấp (external) @ 3,2 | push, email, SMS
src -> api
api -> db
api.right --> q1.left
api.right --> q2.left
q1.right --> w.left
q2.right --> w.left
w -> out
caption: Hai hàng đợi riêng để một chiến dịch 2 triệu tin không chặn đường của mã đăng nhập.
```

Bấm qua từng bước để xem vì sao cần tới hàng đợi, rồi vì sao một hàng đợi lại chưa đủ:

```simulation
thong-bao
```

Mỗi kênh có hàng đợi và worker riêng. Nhà cung cấp SMS chết thì chỉ SMS bị dồn lại, email và push vẫn chạy. Vì sao hàng đợi giúp được ở đây: [Message queue](/system-design/message-queue).

## Vì sao tách hàng gấp và hàng thường

Dùng một hàng đợi chung, chiến dịch 2 triệu email cần 67 phút. Người bấm "quên mật khẩu" ngay sau đó phải chờ hết 67 phút mới nhận được mã.

Tách hai hàng, và để dành worker cho hàng gấp. Nếu cả hai dùng chung giới hạn 500 email mỗi giây của nhà cung cấp thì cũng phải chia phần, ví dụ quảng bá chỉ được dùng tối đa 400.

## Gửi lại và nguy cơ gửi trùng

Gọi ra ngoài thì lỗi là chuyện thường. Chia lỗi làm hai loại:

| Lỗi | Ví dụ | Xử lý |
|---|---|---|
| Tạm thời | Timeout, 429, 503 | Thử lại sau, mỗi lần chờ lâu hơn |
| Vĩnh viễn | Địa chỉ email sai, thiết bị đã gỡ ứng dụng | Không thử lại, đánh dấu địa chỉ hỏng |

Thử quá số lần cho phép thì chuyển sang dead letter queue để người vận hành xem.

Khó nhất là **timeout**: không biết bên kia đã gửi hay chưa.

```sequence
w: Worker
db: PostgreSQL
mail: Dịch vụ email
w -> mail: gửi, key delivery-901
warn w,mail: Mất mạng, không nhận được trả lời
note w: Đã gửi hay chưa? Không biết
w -> mail: gửi lại, cùng key
mail --> w: đã nhận trước đó
w -> db: đánh dấu SENT
caption: Gửi lại chỉ an toàn khi nhà cung cấp nhận ra hai lần gửi là một.
```

Nếu nhà cung cấp hỗ trợ khóa chống trùng, gửi kèm `id` của dòng `deliveries` làm khóa. Nếu không, bạn phải chọn:

- **Gửi lại:** có thể trùng, nhưng không mất. Hợp với vé và mã đăng nhập.
- **Không gửi lại:** có thể mất, nhưng không trùng. Hợp với quảng bá.

Không có cách nào tránh được cả hai khi bên kia không giúp. Nói thẳng điều này ra tốt hơn là hứa "gửi đúng một lần". Xem [Idempotency và retry](/system-design/idempotency-va-retry).

## Không làm phiền người dùng

- **Kiểm tra cài đặt ngay trước khi gửi,** không chỉ lúc nhận yêu cầu. Tin nằm trong hàng đợi một giờ, người dùng có thể đã tắt.
- **Giới hạn số tin quảng bá** mỗi người mỗi ngày, cùng cách làm với [rate limiting](/system-design/rate-limiting).
- **Giờ yên lặng:** tin quảng bá rơi vào ban đêm thì dời tới sáng, theo múi giờ của người nhận.
- **Hạn dùng:** mã đăng nhập sống 5 phút thì gửi sau 10 phút là vô nghĩa. Ghi hạn vào tin, quá hạn thì bỏ.

## Gửi tới 2 triệu người

Đừng nhận một request rồi tạo 2 triệu dòng trong một transaction. Chia thành hai bước:

1. Request tạo chiến dịch chỉ ghi một dòng rồi trả `202`.
2. Worker đọc người dùng theo lô 1.000 người, tạo `deliveries` và đẩy vào hàng đợi, nhớ lại đã làm tới người nào.

2 triệu người là 2.000 lô. Worker chết giữa chừng thì chạy lại từ lô đang dở. Vài người trong lô đó có thể được xử lý lần hai, nhưng ràng buộc `UNIQUE` chặn việc tạo trùng.

## Điểm nghẽn

- **Nhà cung cấp chậm hoặc chết:** hàng đợi dài ra nhưng không mất gì. Đặt [timeout và circuit breaker](/system-design/timeout-va-circuit-breaker) để worker không treo. Kênh quan trọng nên có nhà cung cấp thứ hai.
- **Bảng `deliveries` tăng 2 GB mỗi ngày.** Chia bảng theo ngày và bỏ dữ liệu quá 90 ngày: 2 × 90 = 180 GB, vẫn vừa một máy.
- **Hỏng mà không ai biết:** không có người dùng nào báo "tôi không nhận được email quảng cáo". Phải theo dõi tuổi của tin cũ nhất trong hàng gấp và tỉ lệ gửi thất bại, xem [SLO và giám sát](/system-design/slo-va-giam-sat).

## Đánh đổi

| Chọn | Được | Mất |
|---|---|---|
| Nhận trước, gửi sau | Bên gọi nhanh, chịu được nhà cung cấp chết | Bên gọi không biết ngay tin có tới không |
| Hàng riêng cho từng loại và kênh | Lỗi và tải không lây sang nhau | Nhiều hàng đợi và worker để vận hành |
| Gửi lại tin giao dịch | Không mất | Đôi khi trùng |
| Một dịch vụ thông báo chung | Cài đặt và giới hạn ở một chỗ | Dịch vụ đó hỏng là mọi thông báo dừng |

## Câu hỏi mở rộng

<details>
<summary>1. Dịch vụ đặt vé lưu đơn xong thì chết trước khi gọi API thông báo. Làm sao không mất email?</summary>

Ghi việc "cần thông báo" vào một bảng trong cùng transaction với đơn hàng, rồi một tiến trình khác đọc bảng đó và gọi API. Đây là pattern outbox, xem [Outbox và saga](/system-design/outbox-va-saga). `eventKey` lo phần gọi trùng.
</details>

<details>
<summary>2. "SENT" có nghĩa là người dùng đã nhận được chưa?</summary>

Chưa. Nó chỉ nghĩa là nhà cung cấp đã nhận. Email có thể bị trả lại hoặc vào thư rác. Muốn biết thêm, nhận webhook của nhà cung cấp để cập nhật trạng thái và đánh dấu địa chỉ hỏng.
</details>

<details>
<summary>3. Sự kiện bị hủy, phải báo cho 500 người đã mua vé. Đây là loại nào?</summary>

Giao dịch, vì nó ảnh hưởng tới thứ họ đã trả tiền. Đi hàng gấp, và không bị tắt bởi cài đặt quảng bá. Nên gửi qua hơn một kênh vì hậu quả của việc bỏ lỡ là lớn.
</details>
