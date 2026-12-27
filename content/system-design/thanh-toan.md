---
title: "Thanh toán"
seoTitle: "Thiết kế hệ thống thanh toán: không trừ tiền hai lần"
description: "Nối đơn hàng với cổng thanh toán sao cho không trừ tiền hai lần, không mất dấu giao dịch nào, kể cả khi mạng đứt giữa chừng."
hint: "không trừ tiền hai lần"
group: "case"
order: 31
stage: 4
---

## Yêu cầu

**Chức năng**

- Khách trả tiền cho một đơn đặt vé qua cổng thanh toán bên ngoài.
- Đơn được xác nhận khi tiền đã trả.
- Hoàn tiền toàn bộ hoặc một phần.

**Phi chức năng**

- **Không trừ tiền hai lần** cho một đơn, dù khách bấm nhiều lần hay hệ thống gửi lại.
- Mọi giao dịch đều có kết quả cuối cùng. Không có khoản tiền nào "không rõ".
- Tra lại được mọi thay đổi về tiền: lúc nào, bao nhiêu, vì sao.

**Bỏ qua:** tự xử lý thẻ. Khách nhập số thẻ trên trang của cổng thanh toán, hệ thống của bạn không bao giờ nhìn thấy số thẻ. Tự nhận và lưu số thẻ kéo theo rất nhiều yêu cầu bảo mật của chuẩn PCI DSS.

## Ước lượng tải

Giả định 100.000 đơn mỗi ngày.

| Việc | Cách tính | Kết quả |
|---|---|---|
| Trung bình | 100.000 / 86.400 | khoảng 1,2 giao dịch/giây |
| Cao điểm, giả định gấp 50 | 1,2 × 50 | khoảng 60 giao dịch/giây |
| Dung lượng, giả định 2 KB mỗi giao dịch | 100.000 × 2 KB | 200 MB mỗi ngày, 73 GB mỗi năm |

Một PostgreSQL xử lý thoải mái. Bài này không khó vì tải. Nó khó vì **sai một giao dịch cũng là sai**, và một nửa hệ thống nằm ở công ty khác.

## API

```http
POST /api/bookings/55/payments
Idempotency-Key: 7f3c9a
```

```http
201 Created

{ "paymentId": 901, "status": "PENDING", "redirectUrl": "https://pay.example/s/abc" }
```

| Method | Đường dẫn | Ai gọi |
|---|---|---|
| POST | `/api/bookings/55/payments` | Client, bắt đầu trả tiền |
| GET | `/api/payments/901` | Client, xem kết quả |
| POST | `/api/webhooks/payment` | Cổng thanh toán, báo kết quả |
| POST | `/api/payments/901/refunds` | Nhân viên hoặc hệ thống |

Request không có số tiền. Server lấy từ đơn hàng, vì client có thể sửa mọi thứ nó gửi lên.

## Mô hình dữ liệu

```sql
CREATE TABLE payments (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id      BIGINT       NOT NULL REFERENCES bookings (id),
    idempotency_key VARCHAR(64)  NOT NULL UNIQUE,
    amount          BIGINT       NOT NULL CHECK (amount > 0),
    status          VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
    provider_ref    VARCHAR(100) UNIQUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Mỗi đơn chỉ có một lần thanh toán đang chờ hoặc đã thành công
CREATE UNIQUE INDEX uq_payments_active
    ON payments (booking_id) WHERE status IN ('PENDING', 'SUCCEEDED');

CREATE TABLE ledger_entries (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transaction_id UUID         NOT NULL,
    payment_id     BIGINT       NOT NULL REFERENCES payments (id),
    account        VARCHAR(50)  NOT NULL,
    amount         BIGINT       NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
```

Tiền lưu bằng số nguyên theo đơn vị nhỏ nhất, vì số thực cộng dồn sẽ lệch.

Trạng thái chỉ đi một chiều: `PENDING` tới `SUCCEEDED` hoặc `FAILED`. Hoàn tiền là một giao dịch mới, không sửa giao dịch cũ.

## Sơ đồ tổng thể

```flow
user: Khách (client) @ 0,0
app*: Thanh toán (service) @ 1,0 | dịch vụ của bạn
psp: Cổng thanh toán (external) @ 2,0
db: PostgreSQL (database) @ 1,1 | payments, sổ cái
queue: Hàng đợi (queue) @ 0,1 | đã trả tiền
job: Đối soát (worker) @ 2,1 | tìm chỗ lệch
user -> app: trả tiền
app <-> psp: tạo, báo về
app -> db
db --> queue: outbox
job -> db
job -> psp: hỏi lại
caption: Kết quả tới từ hai đường: cổng thanh toán báo về, và việc đối soát tự đi hỏi lại. Hỏng một đường vẫn còn đường kia.
```

Bấm qua từng bước để xem mỗi chỗ có thể hỏng và chốt chặn tương ứng:

```simulation
thanh-toan
```

## Luồng trả tiền

```sequence
user: Khách
app: Thanh toán
db: PostgreSQL
psp: Cổng thanh toán
user -> app: trả tiền đơn 55
app -> db: lưu PENDING
app -> psp: tạo phiên, mã 901
psp --> app: đường dẫn
app --> user: chuyển trang
user -> psp: xác nhận trả tiền
psp -> app: webhook: thành công
app -> db: SUCCEEDED
caption: Ghi PENDING trước khi gọi ra ngoài, nên dù ứng dụng chết ngay sau đó vẫn biết có một giao dịch cần theo dõi.
```

Ba điểm cần giữ đúng:

- **Ghi trước, gọi sau.** Gọi cổng thanh toán rồi mới ghi database thì ứng dụng chết ở giữa là mất dấu giao dịch.
- **Không gọi ra ngoài trong transaction.** Khóa và kết nối database sẽ bị giữ suốt thời gian chờ mạng.
- **Trang "cảm ơn" không phải bằng chứng.** Khách có thể đóng trình duyệt trước khi quay lại, hoặc tự gõ địa chỉ trang đó. Chỉ tin webhook đã kiểm tra chữ ký, hoặc kết quả bạn chủ động hỏi cổng thanh toán.

## Chống trừ tiền hai lần

Có ba chỗ có thể trùng, mỗi chỗ một chốt chặn:

| Chỗ trùng | Chốt chặn |
|---|---|
| Khách bấm hai lần, client gửi lại | `idempotency_key` là `UNIQUE`, lần sau nhận lại kết quả lần trước |
| Khách mở hai tab, hai key khác nhau | `uq_payments_active` chỉ cho một giao dịch đang chờ mỗi đơn |
| Bạn gửi lại request tới cổng thanh toán | Gửi kèm mã `901` cố định để bên kia nhận ra là một |

Dòng cuối phụ thuộc vào cổng thanh toán. Phần lớn cổng có cách nhận mã giao dịch hoặc khóa chống trùng, nhưng phải đọc tài liệu và thử thật trước khi tin. Xem [Idempotency và retry](/system-design/idempotency-va-retry).

## Khi không biết kết quả

Gọi cổng thanh toán và bị timeout. Tiền có thể đã trừ, có thể chưa.

```sequence
app: Thanh toán
psp: Cổng thanh toán
job: Đối soát
app -> psp: tạo giao dịch 901
warn app,psp: Timeout, không có trả lời
note app: Giữ nguyên PENDING, không đoán
job -> psp: giao dịch 901 thế nào?
psp --> job: đã thành công
job -> app: cập nhật SUCCEEDED
caption: Timeout nghĩa là chưa biết, không phải thất bại. Đánh dấu FAILED rồi cho khách trả lại là cách trừ tiền hai lần.
```

Một việc chạy vài phút một lần tìm các giao dịch `PENDING` quá lâu và hỏi lại cổng thanh toán. Chỉ chuyển sang `FAILED` khi bên kia khẳng định là không thành công hoặc phiên đã hết hạn.

## Nhận webhook

Cổng thanh toán gọi vào hệ thống của bạn, nên phải coi đó là dữ liệu từ bên ngoài:

1. **Kiểm tra chữ ký** trên đúng nội dung gốc nhận được, trước khi đọc JSON. Không có bước này thì ai cũng báo "đã trả tiền" được.
2. **So lại số tiền và mã đơn** với database.
3. **Chấp nhận nhận trùng và sai thứ tự.** Webhook thường được gửi lại khi bạn trả lời chậm.
4. **Trả 200 sớm.** Lưu kết quả xong là trả lời, việc gửi vé để cho hàng đợi.

Cập nhật có điều kiện giải quyết luôn việc nhận trùng:

```sql
UPDATE payments
SET status = 'SUCCEEDED', provider_ref = 'txn_8842'
WHERE id = 901 AND status = 'PENDING';
-- 0 dòng: đã xử lý trước đó, bỏ qua và vẫn trả 200
```

Đổi được 1 dòng thì trong cùng transaction ghi sổ cái, và ghi sự kiện "đã trả tiền" vào bảng outbox. Dịch vụ đặt vé nhận sự kiện đó để xác nhận đơn. Nếu ghế không còn thì phát sinh hoàn tiền, đây là một saga nhỏ, xem [Outbox và saga](/system-design/outbox-va-saga) và [Hệ thống đặt vé](/system-design/dat-ve).

## Sổ cái

Bảng `payments` cho biết trạng thái hiện tại. **Sổ cái** cho biết tiền đã đi đâu. Mỗi giao dịch ghi ít nhất hai dòng, tổng luôn bằng 0:

| Việc | Tài khoản | Số tiền |
|---|---|---|
| Khách trả 1.000.000 | `cong_thanh_toan` | +1.000.000 |
| | `phai_tra_ban_to_chuc` | -950.000 |
| | `phi_dich_vu` | -50.000 |
| Hoàn toàn bộ | `cong_thanh_toan` | -1.000.000 |
| | `phai_tra_ban_to_chuc` | +950.000 |
| | `phi_dich_vu` | +50.000 |

Sổ cái **chỉ thêm, không sửa, không xóa**. Ghi sai thì thêm một bút toán ngược lại. Nhờ vậy lúc nào cũng dựng lại được số dư, và tổng khác 0 là biết ngay có lỗi.

## Đối soát

Mỗi ngày, tải danh sách giao dịch của cổng thanh toán về và so từng dòng với database.

| Lệch kiểu gì | Thường do | Xử lý |
|---|---|---|
| Bên kia thành công, bên mình `PENDING` | Mất webhook | Cập nhật, rồi giao vé hoặc hoàn tiền |
| Bên mình thành công, bên kia không có | Lỗi nghiêm trọng hoặc giả mạo | Báo động, người kiểm tra |
| Khác số tiền | Lỗi tính toán hoặc phí | Người kiểm tra |

Đối soát là lưới an toàn cuối cùng. Mọi cơ chế ở trên đều có thể có lỗi, và đây là chỗ phát hiện ra chúng trước khi khách hàng hoặc kế toán phát hiện.

## Điểm nghẽn

- **Cổng thanh toán chậm hoặc chết:** đặt timeout, ngắt mạch khi lỗi liên tục, và nói rõ với khách thay vì để họ chờ. Xem [Timeout và circuit breaker](/system-design/timeout-va-circuit-breaker).
- **Database là nơi giữ sự thật duy nhất.** Cần bản sao đồng bộ hoặc gần đồng bộ, và thử khôi phục từ backup định kỳ, xem [Replication](/system-design/replication).
- **Quyền hoàn tiền** nguy hiểm hơn quyền xem. Giới hạn số tiền, ghi lại người thực hiện, khoản lớn cần người thứ hai duyệt.

## Đánh đổi

| Chọn | Được | Mất |
|---|---|---|
| Dùng trang của cổng thanh toán | Không chạm vào số thẻ | Ít kiểm soát giao diện, phụ thuộc bên ngoài |
| Giữ `PENDING` khi chưa rõ | Không trừ tiền hai lần | Khách có khi phải chờ vài phút mới biết kết quả |
| Một giao dịch đang chờ mỗi đơn | Không trả trùng | Muốn đổi cách trả phải hủy lần trước |
| Sổ cái chỉ thêm | Tra lại được mọi thứ | Nhiều dữ liệu hơn, cập nhật thủ công cũng phải theo quy tắc |

## Câu hỏi mở rộng

<details>
<summary>1. Webhook báo thành công tới trước khi API tạo phiên kịp trả lời. Có sao không?</summary>

Không, vì dòng `PENDING` đã được ghi trước khi gọi ra ngoài. Webhook mang mã `901` nên tìm được đúng giao dịch. Nếu ghi sau khi gọi, webhook sẽ tới một giao dịch chưa tồn tại.
</details>

<details>
<summary>2. Hoàn tiền bị timeout thì xử lý thế nào?</summary>

Giống như lúc trả tiền: giữ trạng thái đang chờ và hỏi lại. Bản ghi hoàn tiền có mã riêng, gửi lại luôn dùng đúng mã đó để không hoàn hai lần. Tổng các lần hoàn không được vượt số đã trả, và phải kiểm tra điều này trong transaction có khóa dòng `payments`.
</details>

<details>
<summary>3. Vì sao không cập nhật thẳng cột số dư thay cho sổ cái?</summary>

Số dư chỉ cho biết kết quả, không cho biết vì sao. Sai một lần là không còn cách tìm ra chỗ sai. Có thể vẫn giữ cột số dư để đọc nhanh, nhưng nó phải là bản tính từ sổ cái và kiểm tra lại được.
</details>
