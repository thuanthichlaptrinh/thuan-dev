---
title: "SQL cần biết"
seoTitle: "SQL cơ bản cho backend: JOIN, GROUP BY, NULL và những bẫy hay gặp"
description: "Những phần SQL dùng hằng ngày, kèm các bẫy làm báo cáo sai mà không báo lỗi: NULL, COUNT và JOIN làm nhân dòng."
hint: "JOIN, GROUP BY và các bẫy"
group: "data"
order: 23
stage: 1
---

## Khái niệm

Bài này dành cho người đã viết được các câu SQL đơn giản. Chưa quen thì đọc [SQL cơ bản](/backend/sql-co-ban) trước.

Ba khái niệm hay gây lỗi nhất:

| Khái niệm | Là gì |
|---|---|
| `NULL` | "Không biết", không phải số 0 hay chữ rỗng |
| **Hàm gộp** (`COUNT`, `SUM`) | Tính một giá trị từ nhiều dòng |
| **Nhân dòng** | Một dòng ghép được với nhiều dòng khác thì xuất hiện nhiều lần trong kết quả |

## Vấn đề thực tế

Ban tổ chức hỏi: mỗi sự kiện có bao nhiêu ghế, bao nhiêu đơn, thu được bao nhiêu tiền? Bạn nối ba bảng, cộng lại rồi gửi báo cáo. Câu SQL chạy ngay, không báo lỗi. Hôm sau kế toán gọi: đêm nhạc chỉ thu 800.000 đồng, sao báo cáo ghi 2.400.000?

Code sai thường báo lỗi. SQL sai thường **trả về một con số trông rất bình thường**. Bài này đi qua những phần dùng hằng ngày và những chỗ dễ ra số sai.

## Dữ liệu mẫu

Mọi ví dụ dùng bốn bảng nhỏ, đủ để tính nhẩm và so lại. Bạn có thể chép vào `psql` để chạy theo.

```sql
CREATE TABLE users  (id BIGINT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL);
CREATE TABLE events (id BIGINT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE seats  (id BIGINT PRIMARY KEY, event_id BIGINT NOT NULL, label TEXT NOT NULL);
CREATE TABLE bookings (
    id           BIGINT PRIMARY KEY,
    user_id      BIGINT,            -- trống nếu bán tại quầy
    event_id     BIGINT NOT NULL,
    total_amount BIGINT NOT NULL,
    coupon       TEXT               -- trống nếu không dùng mã giảm giá
);

INSERT INTO users VALUES
    (1, 'An', 'an@example.com'), (2, 'Bình', 'binh@example.com'), (3, 'Chi', 'chi@example.com');
INSERT INTO events VALUES (1, 'Đêm nhạc'), (2, 'Kịch nói'), (3, 'Triển lãm');
INSERT INTO seats VALUES (1, 1, 'A1'), (2, 1, 'A2'), (3, 1, 'A3'), (4, 2, 'B1'), (5, 2, 'B2');
INSERT INTO bookings VALUES
    (1, 1,    1, 500000, 'TET'),
    (2, 2,    1, 300000, NULL),
    (3, 1,    2, 200000, 'HE'),
    (4, NULL, 2, 200000, NULL);
```

Mặc định `psql` in `NULL` thành ô trống. Gõ `\pset null NULL` để nhìn thấy nó như trong bài.

## JOIN và LEFT JOIN

`JOIN` ghép dòng của hai bảng theo điều kiện sau `ON`, và **bỏ những dòng không tìm được cặp**. `LEFT JOIN` giữ lại mọi dòng của bảng bên trái, phần không có cặp để `NULL`.

```sql
SELECT e.name, b.id AS booking_id
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id
ORDER BY e.id, b.id;
```

```text
   name    | booking_id 
-----------+------------
 Đêm nhạc  |          1
 Đêm nhạc  |          2
 Kịch nói  |          3
 Kịch nói  |          4
 Triển lãm |       NULL
```

Đổi thành `JOIN` thì dòng Triển lãm biến mất, vì sự kiện này chưa có đơn nào. Câu hỏi có chữ "kể cả những cái chưa có" thì gần như luôn cần `LEFT JOIN`.

**Bẫy:** đặt điều kiện của bảng bên phải vào `WHERE`.

```sql
SELECT e.name, b.id AS booking_id
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id
WHERE b.total_amount >= 300000
ORDER BY e.id, b.id;
```

```text
   name   | booking_id 
----------+------------
 Đêm nhạc |          1
 Đêm nhạc |          2
```

Hai sự kiện kia bị mất. Kịch nói không có đơn nào từ 300.000 đồng, còn dòng của Triển lãm có `total_amount` là `NULL` nên cũng bị `WHERE` loại. Muốn giữ đủ ba sự kiện, chuyển điều kiện lên `ON`: `ON b.event_id = e.id AND b.total_amount >= 300000`.

## GROUP BY và HAVING

`GROUP BY` gom các dòng giống nhau thành một nhóm, rồi các hàm như `count` và `sum` tính trên từng nhóm. `WHERE` lọc **dòng** trước khi gom, `HAVING` lọc **nhóm** sau khi gom.

```sql
SELECT e.name, sum(b.total_amount) AS revenue
FROM events e
JOIN bookings b ON b.event_id = e.id
GROUP BY e.id, e.name
HAVING sum(b.total_amount) >= 500000;
```

```text
   name   | revenue 
----------+---------
 Đêm nhạc |  800000
```

Gom theo `e.id` chứ không chỉ theo tên, vì hai sự kiện khác nhau có thể trùng tên.

## COUNT(*) khác COUNT(cột)

`count(*)` đếm số dòng. `count(cột)` đếm số dòng mà cột đó **khác `NULL`**. Đi cùng `LEFT JOIN`, hai cách cho hai kết quả:

```sql
SELECT e.name,
       count(*)            AS count_star,
       count(b.id)         AS bookings,
       sum(b.total_amount) AS revenue
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id
GROUP BY e.id, e.name
ORDER BY e.id;
```

```text
   name    | count_star | bookings | revenue 
-----------+------------+----------+---------
 Đêm nhạc  |          2 |        2 |  800000
 Kịch nói  |          2 |        2 |  400000
 Triển lãm |          1 |        0 |    NULL
```

Triển lãm không có đơn nào, nhưng `count(*)` ra 1 vì `LEFT JOIN` vẫn giữ một dòng rỗng. Hãy đếm khóa chính của bảng bên phải. Tổng của không có gì là `NULL`, không phải 0. Cần số 0 thì viết `coalesce(sum(b.total_amount), 0)`.

## Bẫy NULL

`NULL` nghĩa là "không biết". So sánh với thứ không biết thì kết quả cũng là không biết, kể cả `NULL = NULL`. `WHERE` chỉ giữ dòng có kết quả **đúng**, nên những dòng đó lặng lẽ biến mất.

Lấy các đơn không dùng mã `TET`:

```sql
SELECT id, coupon FROM bookings WHERE coupon <> 'TET';
```

```text
 id | coupon 
----+--------
  3 | HE
```

Đơn 2 và 4 không dùng mã nào, đáng lẽ phải có mặt. `IS DISTINCT FROM` so sánh và coi `NULL` như một giá trị bình thường:

```sql
SELECT id, coupon FROM bookings WHERE coupon IS DISTINCT FROM 'TET' ORDER BY id;
```

```text
 id | coupon 
----+--------
  2 | NULL
  3 | HE
  4 | NULL
```

**`NOT IN` còn khó thấy hơn.** Tìm người chưa đặt đơn nào:

```sql
SELECT name FROM users WHERE id NOT IN (SELECT user_id FROM bookings);
```

```text
 name 
------
(0 rows)
```

Chi chưa mua gì mà không hiện ra. Danh sách bên trong có một `NULL` từ đơn bán tại quầy, nên database không dám chắc Chi nằm ngoài danh sách. Dùng `NOT EXISTS` thì không dính bẫy này:

```sql
SELECT u.name FROM users u
WHERE NOT EXISTS (SELECT 1 FROM bookings b WHERE b.user_id = u.id);
```

```text
 name 
------
 Chi
```

## JOIN làm nhân dòng

Quay lại báo cáo sai ở đầu bài. `seats` và `bookings` đều là bảng con của `events`, nhưng không liên quan trực tiếp với nhau:

```flow
seats: seats (database) @ 0,0.5 | đêm nhạc: 3 dòng
events*: events (database) @ 1,0.5 | đêm nhạc: 1 dòng
bookings: bookings (database) @ 2,0.5 | đêm nhạc: 2 dòng
events -> seats: 1 - nhiều
events -> bookings: 1 - nhiều
caption: Nối cả hai bảng con cùng lúc thì mỗi ghế ghép với mỗi đơn, 3 × 2 thành 6 dòng.
```

```sql
SELECT e.name, count(s.id) AS seats, count(b.id) AS bookings, sum(b.total_amount) AS revenue
FROM events e
LEFT JOIN seats s    ON s.event_id = e.id
LEFT JOIN bookings b ON b.event_id = e.id
GROUP BY e.id, e.name
ORDER BY e.id;
```

```text
   name    | seats | bookings | revenue 
-----------+-------+----------+---------
 Đêm nhạc  |     6 |        6 | 2400000
 Kịch nói  |     4 |        4 |  800000
 Triển lãm |     0 |        0 |    NULL
```

Mỗi đơn của đêm nhạc lặp lại ba lần, nên tiền cũng được cộng ba lần. `count(DISTINCT b.id)` sửa được phần đếm. `sum(DISTINCT ...)` thì không: hai đơn cùng 200.000 đồng của Kịch nói sẽ bị tính thành một.

Cách đúng là **gom từng bảng con trước, nối sau**. Khi đó mỗi sự kiện chỉ còn tối đa một dòng ở mỗi bên:

```sql
SELECT e.name,
       coalesce(s.seats, 0)    AS seats,
       coalesce(b.bookings, 0) AS bookings,
       coalesce(b.revenue, 0)  AS revenue
FROM events e
LEFT JOIN (
    SELECT event_id, count(*) AS seats FROM seats GROUP BY event_id
) s ON s.event_id = e.id
LEFT JOIN (
    SELECT event_id, count(*) AS bookings, sum(total_amount) AS revenue
    FROM bookings GROUP BY event_id
) b ON b.event_id = e.id
ORDER BY e.id;
```

```text
   name    | seats | bookings | revenue 
-----------+-------+----------+---------
 Đêm nhạc  |     3 |        2 |  800000
 Kịch nói  |     2 |        2 |  400000
 Triển lãm |     0 |        0 |       0
```

Khi nghi ngờ, bỏ `GROUP BY` và các hàm tính, rồi nhìn từng dòng. Thấy một đơn hiện nhiều lần là biết ngay.

## Thứ tự thực hiện của SELECT

Bạn viết `SELECT` đầu tiên, nhưng về logic nó chạy gần cuối:

| Bước | Mệnh đề | Làm gì |
|---|---|---|
| 1 | `FROM`, `JOIN` | Ghép các bảng |
| 2 | `WHERE` | Lọc dòng |
| 3 | `GROUP BY` | Gom nhóm |
| 4 | `HAVING` | Lọc nhóm |
| 5 | `SELECT` | Tính cột, đặt tên |
| 6 | `ORDER BY` | Sắp xếp |
| 7 | `LIMIT` | Cắt bớt |

Bảng này giải thích nhiều lỗi khó hiểu. Đặt tên `total_amount / 1000 AS k` rồi viết `WHERE k > 200` thì báo lỗi `column "k" does not exist`, vì lúc lọc dòng chưa có `k`. `ORDER BY k` thì được. Tương tự, `WHERE sum(...)` báo lỗi vì chưa gom nhóm.

Đây là thứ tự để suy ra kết quả. Database được phép chạy theo cách khác cho nhanh, miễn là kết quả như nhau. Muốn biết nó chạy thật thế nào thì dùng [EXPLAIN](/system-design/database-va-index#xem-database-làm-gì-thật).

## UPDATE và DELETE an toàn

Quên `WHERE` là sửa cả bảng, và không có nút hoàn tác. Khi phải sửa dữ liệu bằng tay, làm trong transaction:

```sql
BEGIN;
SELECT id, total_amount FROM bookings WHERE event_id = 2;  -- xem trước: 2 dòng

UPDATE bookings SET total_amount = 150000
WHERE event_id = 2
RETURNING id, total_amount;                                -- xem dòng vừa sửa
ROLLBACK;                                                  -- đúng ý thì đổi thành COMMIT
```

1. Chạy `SELECT` với đúng điều kiện `WHERE` đó và ghi nhớ số dòng.
2. Chạy `UPDATE` hoặc `DELETE`, so số dòng. Khác nhau thì `ROLLBACK`.
3. Đúng rồi mới `COMMIT`, và làm ngay. Transaction còn mở thì các dòng vừa sửa vẫn bị khóa, ai muốn sửa chúng phải chờ.

Transaction còn làm được nhiều hơn thế, xem [Transaction và lock](/system-design/transaction-va-lock).

## Truy vấn tham số hóa

Ứng dụng tìm người dùng theo email bằng cách nối chuỗi vào câu SQL. Có người nhập `' OR '1'='1` vào ô email, và database nhận được:

```sql
SELECT id, name FROM users WHERE email = '' OR '1'='1';
```

```text
 id | name 
----+------
  1 | An
  2 | Bình
  3 | Chi
```

Dữ liệu đã trở thành một phần của câu lệnh. Đó là **SQL injection**. Cách chặn là gửi câu lệnh và giá trị **riêng nhau**. Thử ngay trong `psql`:

```sql
PREPARE find_user (TEXT) AS SELECT id, name FROM users WHERE email = $1;
EXECUTE find_user (''' OR ''1''=''1');
```

```text
 id | name 
----+------
(0 rows)
```

Giờ database tìm đúng một email có nội dung kỳ lạ đó, và không thấy ai. Trong code, thư viện nào cũng có cách truyền tham số, chỉ khác ký hiệu: `$1`, `?`, `%s` hoặc `:email`.

Tham số chỉ thay được **giá trị**, không thay được tên bảng hay tên cột. Muốn cho người dùng chọn cột sắp xếp, hãy so với một danh sách tên cột cho phép trong code.

## Khi nào chưa cần

- **Window function, CTE đệ quy, view, stored procedure.** Đều hữu ích, nhưng phần lớn màn hình của ứng dụng chỉ cần những gì có trong bài này.
- **Dồn mọi thứ vào một câu.** Hai câu ngắn, dễ kiểm tra thường tốt hơn một câu năm tầng. Chỉ cần tránh gọi SQL trong vòng lặp, xem [ORM và lỗi N+1](/backend/orm-va-n-cong-1).

Bốn bảng ở trên được cho sẵn. Tự nghĩ ra chúng từ yêu cầu là việc của bài sau: [Thiết kế bảng](/backend/thiet-ke-bang).

## Tự kiểm tra

<details>
<summary>1. Viết câu lấy 5 sự kiện có nhiều đơn nhất, kể cả sự kiện chưa có đơn nào. Dùng loại JOIN nào và đếm gì?</summary>

`LEFT JOIN` từ `events` sang `bookings`, đếm `count(b.id)`, gom theo `e.id, e.name`, rồi `ORDER BY count(b.id) DESC, e.id LIMIT 5`. Dùng `count(*)` thì sự kiện chưa có đơn nào bị đếm thành 1.
</details>

<details>
<summary>2. Báo cáo nối events, seats và bookings cho ra doanh thu gấp ba thực tế. Vì sao, và sửa thế nào?</summary>

Mỗi đơn bị lặp lại theo số ghế của sự kiện, ở đây là ba ghế. Gom `bookings` theo `event_id` trong một subquery trước, rồi mới nối vào `events`. Đừng sửa bằng `sum(DISTINCT ...)`, vì hai đơn cùng số tiền sẽ bị tính thành một.
</details>

<details>
<summary>3. Bảng users không có cột user_id. Câu này xóa những đơn nào: DELETE FROM bookings WHERE user_id IN (SELECT user_id FROM users WHERE name = 'Bình')?</summary>

Xóa mọi đơn có `user_id`, tức 3 trên 4 đơn, chứ không chỉ đơn của Bình. Không thấy `user_id` trong `users`, database hiểu đó là cột của `bookings` ở câu ngoài, nên điều kiện thành "`user_id` bằng chính nó". Không có lỗi nào được báo. Viết rõ `SELECT u.id FROM users u` thì đúng, và chạy trong transaction thì thấy số dòng lạ trước khi quá muộn.
</details>
