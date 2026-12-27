---
title: "Thiết kế bảng"
seoTitle: "Thiết kế bảng trong database: khóa chính, khóa ngoại, kiểu dữ liệu"
description: "Đi từ yêu cầu ra bảng, chọn khóa và kiểu dữ liệu, rồi đặt ràng buộc để database tự từ chối dữ liệu sai."
hint: "từ yêu cầu ra bảng"
group: "data"
order: 20
stage: 1
---

## Khái niệm

**Thiết kế bảng** là quyết định dữ liệu được chia thành những bảng nào, mỗi bảng có cột gì, và các bảng nối với nhau ra sao.

| Phần cần quyết định | Câu hỏi |
|---|---|
| **Bảng** | Ứng dụng quản lý những thứ gì? |
| **Cột và kiểu dữ liệu** | Mỗi thứ có thông tin gì, là số, chữ hay ngày giờ? |
| **Khóa chính** | Nhận ra từng dòng bằng gì? |
| **Khóa ngoại** | Dòng này thuộc về dòng nào ở bảng khác? |
| **Ràng buộc** | Dữ liệu nào không được phép có? |

Nguyên tắc chung: **mỗi thông tin chỉ lưu ở một chỗ**. Khi cần sửa thì chỉ sửa một lần.

Các khái niệm trong bảng được giải thích ở bài [Database là gì](/backend/database-la-gi).

## Vấn đề thực tế

Phiên bản đầu của trang bán vé chỉ có một bảng. Mỗi dòng là một đơn, ghế ghi chung vào một ô:

| khách | sự kiện | ghế | tiền |
|---|---|---|---|
| `an@example.com` | Đêm nhạc | A1, A2 | 1000000.0 |
| `an@exmaple.com` | Đêm nhac | A2 | 500000.0 |

Ghế A2 nằm ở hai đơn mà không ai biết. Email gõ nhầm nên An thành hai người. Tên sự kiện viết hai kiểu nên báo cáo tách làm đôi. Hỏi "A2 còn trống không" thì phải cắt chuỗi.

Code có thể viết lại trong một tuần. Dữ liệu sai tích lại một năm thì nhiều khi không sửa được nữa, vì không còn ai biết đâu là đúng.

## Cách giải quyết

Bảng tốt làm được hai việc:

1. **Mỗi sự thật nằm ở một chỗ.** Tên sự kiện chỉ có ở `events`, nơi khác trỏ tới nó.
2. **Dữ liệu sai không vào được**, kể cả khi code có lỗi hoặc có người chèn thẳng bằng SQL.

## Từ yêu cầu ra bảng

Viết yêu cầu thành câu ngắn, rồi đánh dấu danh từ và số lượng:

- Một **sự kiện** có nhiều **ghế**. Mỗi ghế thuộc đúng một sự kiện.
- Một **người dùng** có nhiều **đơn**. Mỗi đơn thuộc đúng một người.
- Một đơn có nhiều ghế. Một ghế có thể nằm trong nhiều đơn theo thời gian, vì đơn cũ có thể đã hủy.

Danh từ có đời sống riêng, cần tìm lại được, thì thành **bảng**. Thứ chỉ mô tả danh từ khác, như tên hay giá, thì thành **cột**. Số lượng cho biết các bảng nối với nhau thế nào:

```flow
users: users (database) @ 0,0 | người dùng
events: events (database) @ 0,1 | sự kiện
bookings: bookings (database) @ 1,0 | đơn
seats: seats (database) @ 1,1 | ghế, giá hiện tại
items*: booking_items (database) @ 2,0.5 | ghế, giá đã trả
users -> bookings: 1 - nhiều
events -> seats: 1 - nhiều
bookings -> items: 1 - nhiều
seats -> items: 1 - nhiều
caption: Đơn và ghế là quan hệ nhiều - nhiều, nên cần bảng booking_items đứng giữa.
```

| Quan hệ | Cách làm |
|---|---|
| Một - nhiều | Đặt khóa ngoại ở bên **nhiều**: `seats.event_id` |
| Nhiều - nhiều | Thêm một bảng ở giữa, giữ khóa ngoại tới cả hai bên |

```sql
CREATE TABLE users (
    id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    name  VARCHAR(100) NOT NULL
);

CREATE TABLE events (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name      VARCHAR(200) NOT NULL,
    starts_at TIMESTAMPTZ  NOT NULL
);

CREATE TABLE seats (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id BIGINT      NOT NULL REFERENCES events (id),
    label    VARCHAR(20) NOT NULL,
    price    BIGINT      NOT NULL CHECK (price >= 0),
    UNIQUE (event_id, label)
);

CREATE TABLE bookings (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT      NOT NULL REFERENCES users (id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ
);

CREATE TABLE booking_items (
    booking_id BIGINT NOT NULL REFERENCES bookings (id),
    seat_id    BIGINT NOT NULL REFERENCES seats (id),
    price      BIGINT NOT NULL CHECK (price >= 0),
    PRIMARY KEY (booking_id, seat_id)
);
```

Bảng `bookings` ở bài [SQL cần biết](/backend/sql-can-biet) có thêm `event_id` và `total_amount` để câu lệnh ngắn hơn. Ở đây cả hai đều suy ra được từ `booking_items`, nên chưa cần lưu. Bài đó cũng cho `user_id` trống vì có vé bán tại quầy, còn ở đây đơn nào cũng phải có người mua.

## Khóa chính

Khóa chính trả lời câu "đây là dòng nào". Nó phải duy nhất, luôn có và **không bao giờ đổi**.

Email có vẻ hợp, nhưng người ta đổi email. Khi đó mọi bảng trỏ tới nó phải đổi theo. Vì vậy hãy dùng một mã không mang ý nghĩa gì, còn email thì đặt `UNIQUE`.

| | Số tăng dần | UUID |
|---|---|---|
| Kích thước | 8 byte với `BIGINT` | 16 byte |
| Ai tạo | Database | Nơi nào cũng tạo được, trước khi ghi |
| Lộ ra ngoài | Đoán được dòng kế tiếp và số lượng | Khó đoán |

Bắt đầu bằng `BIGINT` là ổn. Dùng số nào thì cũng phải [kiểm tra quyền trên từng dữ liệu](/system-design/bao-mat#kiểm-tra-quyền-trên-từng-dữ-liệu), UUID không thay được việc đó. Tránh `INTEGER` cho bảng lớn dần: nó dừng ở khoảng 2,1 tỉ.

Bảng nối dùng khóa chính gồm hai cột. `PRIMARY KEY (booking_id, seat_id)` không cho một ghế xuất hiện hai lần **trong cùng một đơn**. Nó chưa chặn hai đơn khác nhau cùng lấy một ghế, việc đó cần [chốt chặn riêng](/system-design/transaction-va-lock#chốt-chặn-cuối).

## Khóa ngoại

Khóa ngoại bảo đảm thứ được trỏ tới có thật, ở cả hai chiều. Nạp vài dòng rồi thử:

```sql
INSERT INTO users (email, name) VALUES ('an@example.com', 'An');
INSERT INTO events (name, starts_at) VALUES ('Đêm nhạc', '2027-01-15 20:00+07');
INSERT INTO seats (event_id, label, price) VALUES (1, 'A1', 500000), (1, 'A2', 500000);
```

```sql
INSERT INTO seats (event_id, label, price) VALUES (99, 'A1', 500000);
DELETE FROM events WHERE id = 1;
```

```text
ERROR:  insert or update on table "seats" violates foreign key constraint "seats_event_id_fkey"
DETAIL:  Key (event_id)=(99) is not present in table "events".
ERROR:  update or delete on table "events" violates foreign key constraint "seats_event_id_fkey" on table "seats"
DETAIL:  Key (id)=(1) is still referenced from table "seats".
```

Có thể thêm `ON DELETE CASCADE` để xóa cha thì con mất theo. Chỉ dùng khi con vô nghĩa nếu thiếu cha và không ai cần xem lại. Đặt nó ở đơn hàng thì một lệnh xóa người dùng cuốn theo cả lịch sử mua vé.

PostgreSQL không tự tạo index cho cột khóa ngoại. Xem [Database và index](/system-design/database-va-index#khi-nào-dùng).

## Chọn kiểu dữ liệu

| Dữ liệu | Dùng | Tránh |
|---|---|---|
| Tiền đồng | `BIGINT`, đơn vị là đồng | `REAL`, `DOUBLE PRECISION` |
| Tiền có số lẻ | `NUMERIC(12, 2)`, hoặc `BIGINT` tính theo đơn vị nhỏ nhất | `REAL`, `DOUBLE PRECISION` |
| Thời điểm | `TIMESTAMPTZ` | `TIMESTAMP`, chuỗi |
| Ngày không có giờ, như ngày sinh | `DATE` | `TIMESTAMPTZ` |
| Đúng hay sai | `BOOLEAN` | `'Y'`, `'N'` |
| Trạng thái | `VARCHAR` kèm `CHECK` | Số 1, 2, 3 không ai nhớ nghĩa |
| Số điện thoại | `VARCHAR` | Kiểu số, vì mất số 0 ở đầu |

**Tiền.** Kiểu số thực lưu gần đúng, nên phép cộng cũng gần đúng:

```sql
SELECT 0.1::float8 + 0.2::float8 AS so_thuc, 0.1::numeric + 0.2::numeric AS numeric;
```

```text
       so_thuc       | numeric 
---------------------+---------
 0.30000000000000004 |     0.3
```

**Thời gian.** `TIMESTAMPTZ` lưu một thời điểm duy nhất, rồi đổi sang múi giờ của phiên kết nối khi hiển thị. Nó không nhớ múi giờ ban đầu.

```sql
SET timezone = 'Asia/Ho_Chi_Minh';
SELECT starts_at FROM events;
SET timezone = 'UTC';
SELECT starts_at FROM events;
```

```text
       starts_at        
------------------------
 2027-01-15 20:00:00+07

       starts_at        
------------------------
 2027-01-15 13:00:00+00
```

Hai kết quả là cùng một lúc. Còn `TIMESTAMP` bỏ luôn phần `+07`, chỉ giữ "20:00". Máy chủ chạy giờ UTC và máy bạn chạy giờ Việt Nam sẽ hiểu con số đó lệch nhau 7 tiếng.

## Ràng buộc

| Ràng buộc | Luật trong hệ thống đặt vé |
|---|---|
| `NOT NULL` | Đơn nào cũng phải có người mua |
| `UNIQUE (event_id, label)` | Một sự kiện không có hai ghế A1 |
| `CHECK (price >= 0)` | Giá không âm |

```sql
INSERT INTO seats (event_id, label, price) VALUES (1, 'A1', 500000);
INSERT INTO seats (event_id, label, price) VALUES (1, 'A3', -1);
INSERT INTO seats (event_id, label) VALUES (1, 'A3');
```

```text
ERROR:  duplicate key value violates unique constraint "seats_event_id_label_key"
DETAIL:  Key (event_id, label)=(1, A1) already exists.
ERROR:  new row for relation "seats" violates check constraint "seats_price_check"
DETAIL:  Failing row contains (5, 1, A3, -1).
ERROR:  null value in column "price" of relation "seats" violates not-null constraint
DETAIL:  Failing row contains (6, 1, A3, null).
```

Hãy đặt `NOT NULL` cho mọi cột, rồi chỉ bỏ khi nói được "trống" nghĩa là gì. `cancelled_at` trống nghĩa là chưa hủy, rất rõ. Giá trống thì không ai biết là miễn phí hay quên nhập.

`CHECK` và `UNIQUE` đều bỏ qua `NULL`: cột chỉ có `CHECK (price >= 0)` vẫn nhận giá `NULL`, và cột `UNIQUE` nhận nhiều dòng `NULL`. Vì vậy chúng thường đi cùng `NOT NULL`.

Ràng buộc không thay việc kiểm tra trong code. Code báo lỗi dễ hiểu cho người dùng, database chặn những gì lọt qua.

## Chép giá lúc mua

`booking_items.price` trông như lặp lại `seats.price`. Thử bán hai ghế, rồi tăng giá:

```sql
BEGIN;
INSERT INTO bookings (user_id) VALUES (1);          -- đơn số 1
INSERT INTO booking_items (booking_id, seat_id, price)
SELECT 1, id, price FROM seats WHERE id IN (1, 2);  -- chép giá hiện tại
COMMIT;

UPDATE seats SET price = 700000 WHERE event_id = 1;

SELECT sum(s.price) AS gia_hien_tai, sum(i.price) AS da_tra
FROM booking_items i
JOIN seats s ON s.id = i.seat_id
WHERE i.booking_id = 1;
```

```text
 gia_hien_tai | da_tra  
--------------+---------
      1400000 | 1000000
```

An đã trả 1.000.000 đồng, và con số đó không được đổi theo giá mới. "Giá đang bán" và "giá đã trả" là hai sự thật khác nhau. Địa chỉ giao hàng, thuế suất và tên người nhận trên hóa đơn cũng vậy: hãy chép lại lúc mua.

## Xóa mềm và cái giá của nó

**Xóa mềm** là đánh dấu thay vì xóa thật, thường bằng cột `deleted_at`. Dòng vẫn còn nên khôi phục được, và đơn cũ vẫn trỏ tới một người có thật.

```sql
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;
UPDATE users SET deleted_at = now() WHERE id = 1;
INSERT INTO users (email, name) VALUES ('an@example.com', 'An');
```

```text
ERROR:  duplicate key value violates unique constraint "users_email_key"
DETAIL:  Key (email)=(an@example.com) already exists.
```

An xóa tài khoản rồi không đăng ký lại được, vì dòng cũ vẫn chiếm email. Phải đổi sang ràng buộc chỉ tính những dòng còn sống:

```sql
ALTER TABLE users DROP CONSTRAINT users_email_key;
CREATE UNIQUE INDEX uq_users_active_email ON users (email) WHERE deleted_at IS NULL;
INSERT INTO users (email, name) VALUES ('an@example.com', 'An');  -- được
```

Đó mới là một phần của cái giá:

- **Mọi truy vấn** phải thêm `deleted_at IS NULL`. Quên một chỗ là dữ liệu đã xóa hiện lại.
- **Khóa ngoại không còn canh giúp.** Database vẫn cho tạo đơn mới cho người dùng đã xóa mềm.
- **Bảng chỉ lớn lên**, và dữ liệu cá nhân vẫn nằm đó. Khi phải xóa theo yêu cầu của người dùng, đánh dấu là chưa đủ.

Đừng nhầm với **trạng thái nghiệp vụ**. `cancelled_at` của đơn không phải xóa mềm: đơn đã hủy vẫn hiện trong lịch sử, vẫn dùng để hoàn tiền. Thường bạn cần một trạng thái có tên rõ ràng hơn là `deleted_at` ở mọi bảng.

## Đánh đổi

| Được | Mất |
|---|---|
| Mỗi sự thật một chỗ, không tự mâu thuẫn | Đọc phải `JOIN` nhiều bảng |
| Database chặn dữ liệu sai từ mọi nguồn | Ghi chậm hơn một chút, phải nạp dữ liệu đúng thứ tự |
| Luật nằm ngay trong cấu trúc bảng | Đổi luật là phải viết [migration](/backend/migration) |

## Khi nào chưa cần

- **Bảng riêng cho mọi thứ.** Trạng thái đơn chỉ có ba giá trị cố định thì một cột kèm `CHECK` là đủ.
- **Lưu sẵn số tổng để đọc nhanh.** Hãy tính bằng `SUM` trước, đo thấy chậm rồi mới lưu.
- **Cột "phòng khi cần".** Thêm cột sau này bằng migration rất dễ, còn cột thừa thì ít ai dám xóa.

## Tự kiểm tra

<details>
<summary>1. Một sự kiện có nhiều nghệ sĩ, một nghệ sĩ diễn ở nhiều sự kiện. Cần những bảng nào?</summary>

Ba bảng: `events`, `artists` và bảng nối `event_artists` có `event_id`, `artist_id`, khóa chính là cả hai cột. Thứ tự biểu diễn hay thù lao của từng buổi cũng nằm ở bảng nối, vì chúng thuộc về cặp sự kiện và nghệ sĩ.
</details>

<details>
<summary>2. Code đã kiểm tra email chưa tồn tại rồi mới thêm người dùng. Còn cần UNIQUE không?</summary>

Cần. Hai request cùng lúc có thể cùng thấy email chưa tồn tại, rồi cùng thêm. Chỉ database mới chặn được lần ghi thứ hai. Code bắt lỗi đó và báo "email đã được dùng".
</details>

<details>
<summary>3. Với các bảng trong bài, database có chặn một đơn chứa ghế của hai sự kiện khác nhau không?</summary>

Không. Mỗi dòng `booking_items` chỉ được kiểm tra riêng: đơn có thật, ghế có thật. Nếu luật là mỗi đơn chỉ thuộc một sự kiện, hãy kiểm tra trong code lúc tạo đơn. Muốn database giữ luật này thì thêm `event_id` vào `bookings` và `booking_items`, rồi dùng khóa ngoại gồm hai cột, như `(seat_id, event_id)` trỏ tới `seats (id, event_id)`. Cặp cột được trỏ tới phải có `UNIQUE`.
</details>
