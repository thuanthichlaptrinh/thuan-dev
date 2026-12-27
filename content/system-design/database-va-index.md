---
title: "Database và index"
seoTitle: "Index trong database là gì? Khi nào nên đánh index"
description: "Chia bảng sao cho mỗi sự thật chỉ lưu một chỗ, rồi đánh index để database tìm đúng dòng mà không phải đọc cả bảng."
hint: "thiết kế bảng, tìm dòng nhanh"
group: "data"
order: 6
stage: 1
---

## Vấn đề

Trang "Đơn của tôi" chạy tốt lúc mới ra mắt. Một năm sau, bảng `bookings` có vài triệu dòng và trang này mất vài giây mới hiện. Code không đổi dòng nào.

Lý do là câu truy vấn này:

```sql
SELECT * FROM bookings WHERE user_id = 1 ORDER BY created_at DESC LIMIT 20;
```

Không có gì chỉ cho database biết đơn của user 1 nằm ở đâu, nên nó đọc cả bảng rồi bỏ đi gần hết. Bảng lớn gấp đôi thì lượng phải đọc cũng gấp đôi.

## Ý tưởng

Có hai việc, làm theo thứ tự:

1. **Thiết kế bảng** để dữ liệu không tự mâu thuẫn.
2. **Đánh index** cho những truy vấn thật sự chạy nhiều.

Làm ngược lại thì bạn sẽ tối ưu cho một cấu trúc sớm muộn cũng phải sửa.

Phần index dễ hiểu nhất khi nhìn database phải đọc bao nhiêu. Bấm qua từng bước:

```simulation
database-va-index
```

## Mỗi sự thật lưu một chỗ

Hệ thống đặt vé cần bốn bảng chính:

```flow
events: events (database) @ 0,0.5 | sự kiện
seats: seats (database) @ 1,0 | ghế, giá
bookings: bookings (database) @ 1,1 | đơn đặt
items*: booking_items (database) @ 2,0.5 | ghế trong đơn
events -> seats: 1 - nhiều
events -> bookings: 1 - nhiều
seats -> items: 1 - nhiều
bookings -> items
caption: Một ghế có thể nằm trong nhiều đơn theo thời gian (đơn cũ đã hủy), một đơn có nhiều ghế, nên cần bảng booking_items ở giữa.
```

Tên sự kiện chỉ nằm ở `events`. Nếu chép tên vào từng ghế, đổi tên một sự kiện 500 ghế phải sửa 500 dòng, và sót một dòng là dữ liệu mâu thuẫn. Tách ra như vậy gọi là **chuẩn hóa**.

Có hai trường hợp cố ý lưu lặp:

- **Giá trị tại một thời điểm.** `booking_items.price` chép giá lúc mua. "Giá đã trả" và "giá hiện tại" là hai sự thật khác nhau, nên đây không phải lặp thừa.
- **Phi chuẩn hóa để đọc nhanh.** Ví dụ lưu sẵn số ghế còn trống ở `events`. Đổi lại, mọi chỗ bán và hủy vé đều phải cập nhật con số đó cho đúng.

## Để database giữ luật

Code kiểm tra dữ liệu trước khi ghi, nhưng code có lỗi, và hai request có thể chen vào giữa lúc kiểm tra. Ràng buộc trong database là chốt chặn cuối:

```sql
CREATE TABLE seats (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id BIGINT      NOT NULL REFERENCES events (id),
    label    VARCHAR(20) NOT NULL,
    price    BIGINT      NOT NULL CHECK (price >= 0),
    status   VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
             CHECK (status IN ('AVAILABLE', 'SOLD')),
    version  INTEGER     NOT NULL DEFAULT 0,
    UNIQUE (event_id, label)
);
```

- `REFERENCES` không cho tạo ghế của một sự kiện không tồn tại.
- `UNIQUE (event_id, label)` không cho một sự kiện có hai ghế A1.
- Tiền dùng số nguyên theo đồng, tránh sai số của kiểu `FLOAT`.

## Index hoạt động thế nào

Index giống mục lục cuối sách: một cấu trúc riêng, đã sắp xếp, ghi "giá trị này nằm ở dòng kia". PostgreSQL mặc định dùng **B-tree**, một cây nhiều nhánh nên rất thấp. Với bảng hàng triệu dòng, thường chỉ cần đi qua vài trang dữ liệu là tới nơi.

```sql
CREATE INDEX idx_bookings_user ON bookings (user_id, created_at DESC);
```

Index này trả lời trọn vẹn câu truy vấn ở đầu bài. Đơn của user 1 nằm liền nhau và đã xếp theo thời gian, nên database lấy 20 dòng đầu rồi dừng, không cần sắp xếp.

### Thứ tự cột

Index nhiều cột xếp theo cột đầu trước, rồi mới tới cột sau, như danh bạ xếp theo họ rồi tới tên.

| Điều kiện | Dùng tốt index `(user_id, created_at)` |
|---|---|
| `user_id = 1` | Có |
| `user_id = 1 ORDER BY created_at DESC` | Có, khỏi phải sắp xếp |
| `created_at > '2026-01-01'` | Thường là không, giống tìm trong danh bạ khi chỉ biết tên |

Quy tắc hay dùng: cột so sánh bằng đứng trước, cột so sánh khoảng hoặc sắp xếp đứng sau.

### Những lúc có index mà không dùng được

- **Bọc cột trong hàm:** `WHERE lower(email) = 'an@example.com'` không dùng được index trên `email`. Phải tạo index trên chính biểu thức `lower(email)`.
- **Tìm chuỗi ở giữa:** `LIKE '%nhạc%'` không có đầu chuỗi để tra, B-tree không giúp được.
- **Điều kiện khớp phần lớn bảng:** đọc tuần tự rẻ hơn nhảy qua lại giữa index và bảng. Database tự chọn cách này, đó không phải lỗi.

### Index một phần

```sql
CREATE INDEX idx_events_upcoming ON events (starts_at) WHERE status = 'PUBLISHED';
```

Chỉ những sự kiện đang mở bán mới nằm trong index. Index nhỏ hơn, và sửa bản nháp không phải cập nhật nó.

## Xem database làm gì thật

Đừng đoán. Hỏi thẳng:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM bookings WHERE user_id = 1 ORDER BY created_at DESC LIMIT 20;
```

Nhìn ba thứ: kiểu đọc (`Seq Scan` là đọc cả bảng, `Index Scan` là đi qua index), số dòng ước lượng so với thực tế, và `Buffers` là số trang đã đọc. `ANALYZE` chạy truy vấn thật, nên đừng dùng với `UPDATE` hay `DELETE` trên dữ liệu thật, trừ khi bạn đặt nó trong một transaction rồi `ROLLBACK`.

## Lỗi N+1

Có lúc từng truy vấn đều nhanh mà trang vẫn chậm, vì có quá nhiều truy vấn.

```sequence
app: Ứng dụng
db: Database
app -> db: lấy 20 đơn mới nhất
db --> app: 20 đơn
app -> db: ghế của đơn 1
app -> db: ghế của đơn 2
warn app,db: Lặp lại tới đơn 20: tổng cộng 21 lượt đi về
caption: Lỗi N+1: một truy vấn lấy danh sách, rồi mỗi phần tử thêm một truy vấn nữa.
```

Lấy ghế của cả 20 đơn trong một lần là đủ: `WHERE booking_id IN (...)`, hoặc dùng `JOIN`. Lỗi này hay gặp khi dùng ORM, vì mỗi lần chạm vào một quan hệ có thể là một truy vấn ẩn. Bật log SQL lúc phát triển để thấy nó.

## Đánh đổi

| Được | Mất |
|---|---|
| Đọc nhanh hơn nhiều lần trên bảng lớn | Mỗi lần thêm hoặc xóa dòng phải cập nhật thêm index |
| Tránh được bước sắp xếp | Tốn thêm dung lượng đĩa và RAM |
| Ràng buộc chặn được dữ liệu sai | Ghi chậm hơn một chút vì phải kiểm tra |

## Khi nào dùng

- Truy vấn chạy thường xuyên, chỉ lấy một phần nhỏ của bảng lớn.
- Cột khóa ngoại hay dùng để tìm hoặc `JOIN`. PostgreSQL **không** tự tạo index cho khóa ngoại.
- Cột cần duy nhất. `UNIQUE` tự tạo index.

## Khi nào chưa cần

- Bảng nhỏ, vài trăm dòng. Đọc hết cũng rất nhanh.
- Cột ít giá trị và chia đều, ví dụ một cột đúng/sai mỗi bên một nửa.
- Bảng ghi liên tục nhưng hiếm khi đọc, như bảng nhật ký.
- Chưa đo. Index "để phòng xa" vẫn làm chậm mọi lần ghi.

## Trong thực tế

- **Tạo index trên bảng đang chạy:** `CREATE INDEX` thường sẽ chặn ghi vào bảng tới khi xong. PostgreSQL có `CREATE INDEX CONCURRENTLY` để không chặn, đổi lại chạy lâu hơn.
- **Tìm truy vấn chậm:** extension `pg_stat_statements` thống kê truy vấn nào tốn nhiều thời gian nhất tính tổng cộng.
- **Tìm index thừa:** view `pg_stat_user_indexes` có cột `idx_scan`, cho biết index đã được dùng bao nhiêu lần.

Index giúp mỗi truy vấn nhẹ đi. Khi truy vấn đã tốt mà số lượt đọc vẫn quá nhiều, bước tiếp theo là [Cache](/system-design/cache) hoặc [Replication](/system-design/replication).

## Tự kiểm tra

<details>
<summary>1. Vì sao không đánh index mọi cột?</summary>

Mỗi index phải được cập nhật khi thêm, xóa và nhiều lần sửa dòng, lại tốn dung lượng. Index không phục vụ truy vấn nào thì chỉ có cái giá mà không có lợi ích.
</details>

<details>
<summary>2. Index `(event_id, label)` có giúp `WHERE event_id = 5` không? Còn `WHERE label = 'A1'`?</summary>

Câu đầu có, vì `event_id` là cột đứng trước. Câu sau thường là không: các ghế A1 nằm rải ở khắp index, mỗi sự kiện một chỗ.
</details>

<details>
<summary>3. Vì sao chép giá vào `booking_items` không phải là lặp dữ liệu?</summary>

Vì đó là một sự thật khác: giá khách đã trả lúc mua. Sau này ban tổ chức đổi giá ghế thì giá trong đơn cũ phải giữ nguyên.
</details>
