---
title: "Transaction và lock"
seoTitle: "Transaction, isolation và lock: chống bán trùng ghế"
description: "Vì sao đã dùng transaction mà hai người vẫn mua được cùng một ghế, và ba cách sửa ngay trong database bằng SQL."
hint: "chống bán trùng một ghế"
group: "data"
order: 7
stage: 1
---

## Vấn đề

Đoạn code đặt ghế trông rất hợp lý: đọc ghế, thấy còn trống thì tạo đơn rồi đổi trạng thái, tất cả trong một transaction. Chạy thử một mình thì đúng. Lúc mở bán, hai người bấm cùng lúc và cùng nhận được vé ghế số 10.

```sequence
a: Khách A
db: Database
b: Khách B
a -> db: SELECT ghế 10
db --> a: AVAILABLE
b -> db: SELECT ghế 10
db --> b: AVAILABLE
a -> db: tạo đơn, ghi SOLD, COMMIT
b -> db: tạo đơn, ghi SOLD, COMMIT
warn a,b: Hai đơn cho cùng một ghế, cả hai transaction đều thành công
caption: Cả hai cùng đọc trước khi ai kịp ghi. Transaction không cấm điều này.
```

## Ý tưởng

Transaction bảo đảm **các thao tác của bạn cùng thành công hoặc cùng hủy**. Nó không tự bảo đảm rằng thứ bạn vừa đọc vẫn còn đúng khi bạn ghi.

Lỗi nằm ở khoảng trống giữa "đọc" và "ghi". Mọi cách sửa đều nhằm đóng khoảng trống đó: hoặc giữ chỗ trước khi đọc, hoặc kiểm tra lại đúng lúc ghi.

Bấm qua từng bước để so sánh các cách sửa trên cùng hai khách hàng đó:

```simulation
transaction-va-lock
```

## Transaction cho bạn điều gì

```sql
BEGIN;
INSERT INTO bookings (user_id, event_id, total_amount) VALUES (7, 1, 500000);
INSERT INTO booking_items (booking_id, seat_id, price) VALUES (55, 10, 500000);
UPDATE seats SET status = 'SOLD' WHERE id = 10;
COMMIT;  -- hoặc ROLLBACK để bỏ hết
```

Bốn tính chất thường gọi tắt là **ACID**:

| Tính chất | Nghĩa | Với đơn đặt vé |
|---|---|---|
| Atomicity | Tất cả hoặc không gì cả | Không có đơn nào thiếu ghế |
| Consistency | Ràng buộc luôn được giữ | Giá không bao giờ âm |
| Isolation | Transaction chạy cùng lúc ảnh hưởng nhau tới mức nào | Chỗ gây ra lỗi ở trên |
| Durability | Đã commit thì không mất | Mất điện, đơn vẫn còn |

## Các mức cô lập

Isolation có nhiều mức. PostgreSQL có ba mức khác nhau về hành vi:

| Mức | Cách hoạt động |
|---|---|
| Read Committed (mặc định) | Mỗi câu lệnh thấy dữ liệu đã commit tại lúc nó bắt đầu |
| Repeatable Read | Cả transaction nhìn một ảnh chụp. Ghi lên dòng người khác vừa sửa thì bị báo lỗi |
| Serializable | Kết quả như thể các transaction chạy lần lượt. Có xung đột thì một bên bị báo lỗi |

PostgreSQL giữ nhiều phiên bản của một dòng (**MVCC**), nên đọc không chặn ghi và ghi không chặn đọc. Cái giá là `SELECT` thường không khóa gì cả: giá trị đọc được có thể đã cũ ngay sau đó.

Tăng mức cô lập cũng chặn được lỗi bán trùng, nhưng ứng dụng phải sẵn sàng chạy lại những transaction bị báo lỗi. Với bài toán một ghế, ba cách dưới đây trực tiếp hơn.

## Cách 1: khóa trước rồi mới làm

Còn gọi là **pessimistic lock**. Đọc và giữ luôn dòng đó:

```sql
BEGIN;
SELECT status FROM seats WHERE id = 10 FOR UPDATE;
-- thấy AVAILABLE thì tạo đơn, rồi:
UPDATE seats SET status = 'SOLD' WHERE id = 10;
COMMIT;
```

Người thứ hai dừng lại ở câu `SELECT` tới khi người thứ nhất commit, rồi đọc được `SOLD`.

Khóa được giữ tới hết transaction. Vì vậy đừng gọi cổng thanh toán hay gửi email khi đang giữ khóa: mọi người khác phải chờ theo.

## Cách 2: cứ làm, lúc ghi mới kiểm tra

Còn gọi là **optimistic lock**. Mỗi dòng có một số phiên bản. Lúc đọc ghi nhớ nó, lúc ghi thì đòi nó phải còn nguyên:

```sql
SELECT status, version FROM seats WHERE id = 10;   -- AVAILABLE, 7

UPDATE seats SET status = 'SOLD', version = version + 1
WHERE id = 10 AND version = 7;
-- 0 dòng bị ảnh hưởng: có người đã sửa trước, ROLLBACK
```

Không ai phải chờ lúc đọc. Cách này còn dùng được khi "đọc" và "ghi" nằm ở hai request khác nhau, ví dụ admin mở form sửa sự kiện, mười phút sau mới bấm lưu.

## Cách 3: gộp kiểm tra và ghi

Nếu điều kiện viết được thành SQL thì không cần đọc trước:

```sql
UPDATE seats SET status = 'SOLD'
WHERE id IN (10, 11) AND status = 'AVAILABLE';
-- phải đủ 2 dòng bị ảnh hưởng, thiếu thì ROLLBACK cả đơn
```

Hai câu `UPDATE` cùng nhắm một ghế thì câu sau chờ câu trước. Ở mức Read Committed, nó kiểm tra lại `status` trên bản mới nhất và không khớp nữa. Ngắn, nhanh, và hợp nhất với bài toán đặt ghế.

## Chốt chặn cuối

Dù chọn cách nào, hãy để database từ chối trường hợp sai:

```sql
CREATE UNIQUE INDEX uq_booking_items_active_seat
    ON booking_items (seat_id) WHERE cancelled_at IS NULL;
```

Mỗi ghế chỉ được có một dòng chưa hủy. Sau này ai đó viết thêm một đường đặt vé mà quên khóa, database vẫn không cho bán trùng.

## Deadlock

A đặt ghế 10 rồi 11. B đặt ghế 11 rồi 10. Mỗi bên giữ một ghế và chờ ghế còn lại.

```sequence
a: Khách A
db: Database
b: Khách B
a -> db: khóa ghế 10
b -> db: khóa ghế 11
a -> db: xin ghế 11, phải chờ B
b -> db: xin ghế 10, phải chờ A
warn a,b: Không ai đi tiếp được, database phải hủy một bên
caption: Deadlock xảy ra khi hai bên khóa cùng những thứ đó theo thứ tự ngược nhau.
```

PostgreSQL tự phát hiện và hủy một transaction, nên hệ thống không treo mãi, nhưng một khách nhận lỗi vô cớ. Cách tránh là mọi nơi đều khóa theo cùng một thứ tự:

```sql
SELECT id, status FROM seats WHERE id IN (11, 10) ORDER BY id FOR UPDATE;
```

Câu `UPDATE` nhiều dòng ở cách 3 không cho chọn thứ tự khóa. Khi một đơn có nhiều ghế và bạn gặp deadlock, chạy câu `SELECT` này trước.

## Đánh đổi

| Cách | Được | Mất |
|---|---|---|
| Khóa trước | Dễ hiểu, hợp với kiểm tra phức tạp | Người sau phải chờ, có thể deadlock |
| Kiểm tra phiên bản | Không giữ khóa trong lúc đọc và suy nghĩ | Tranh chấp nhiều thì phần lớn làm xong rồi bỏ |
| Ghi có điều kiện | Nhanh, ít code | Chỉ dùng được khi điều kiện viết gọn trong SQL |

## Khi nào dùng

- **Khóa trước:** nhiều người tranh cùng một dòng, và phải kiểm tra vài điều kiện trước khi ghi.
- **Kiểm tra phiên bản:** ít khi đụng nhau, hoặc giữa đọc và ghi có người ngồi nghĩ.
- **Ghi có điều kiện:** đổi trạng thái, trừ số lượng, giữ chỗ.

## Khi nào chưa cần

- Chỉ đọc để hiển thị. Sơ đồ ghế cũ vài giây không sao, vì lúc đặt sẽ kiểm tra lại.
- Mỗi người chỉ sửa dữ liệu của mình và không có hai request chạy cùng lúc.
- Đừng bật Serializable cho cả hệ thống để "cho chắc". Bạn sẽ phải viết phần chạy lại cho mọi transaction.

## Trong thực tế

- **Khóa trong code** như `synchronized` hay mutex chỉ có tác dụng trong một process. Chạy hai instance là mất tác dụng, nên việc tranh chấp thường giao cho database. Khi tài nguyên không nằm trong database, xem [Distributed lock](/system-design/distributed-lock).
- **`FOR UPDATE SKIP LOCKED`** bỏ qua dòng đang bị khóa thay vì chờ, rất hợp để nhiều worker cùng lấy việc từ một bảng.
- **ORM** thường có sẵn optimistic lock: khai báo một cột phiên bản, nó tự thêm điều kiện vào câu `UPDATE`.

## Tự kiểm tra

<details>
<summary>1. Đã có transaction, sao vẫn bán trùng ghế?</summary>

Transaction bảo đảm các thao tác của một người cùng thành công hoặc cùng hủy. Ở mức Read Committed, nó không ngăn hai người cùng đọc thấy ghế trống rồi cùng ghi.
</details>

<details>
<summary>2. Lúc mở bán, 1.000 người cùng giành một ghế. Dùng cách kiểm tra phiên bản thì sao?</summary>

Vẫn đúng: chỉ một người thành công. Nhưng những người còn lại đều đã đọc, tạo đơn rồi mới biết mình thua và phải hủy. Ghi có điều kiện ngay từ đầu sẽ từ chối sớm hơn và rẻ hơn.
</details>

<details>
<summary>3. Vì sao không nên gọi cổng thanh toán trong lúc đang giữ khóa?</summary>

Lời gọi đó có thể mất vài giây hoặc treo. Trong lúc ấy ghế bị khóa và một kết nối database bị chiếm, nên những người khác phải chờ theo.
</details>
