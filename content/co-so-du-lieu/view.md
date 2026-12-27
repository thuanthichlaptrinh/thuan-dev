---
title: "View và materialized view"
seoTitle: "View và materialized view trong PostgreSQL: khác nhau, khi nào dùng"
description: "View lưu câu truy vấn, materialized view lưu cả kết quả. Cách tạo, cách làm mới bằng REFRESH và cách chọn."
hint: "CREATE VIEW, REFRESH"
group: "query"
order: 18
stage: 2
---

## Khái niệm

**View** là một câu truy vấn được đặt tên và lưu trong database. Bạn đọc từ view như đọc từ một bảng.

**Materialized view** là view lưu luôn cả kết quả xuống đĩa.

| | View | Materialized view |
|---|---|---|
| Lưu gì | Câu truy vấn | Câu truy vấn và kết quả |
| Khi đọc | Chạy lại truy vấn | Đọc kết quả có sẵn |
| Dữ liệu | Luôn mới | Cũ, tới khi được làm mới |

Khác với [CTE](/co-so-du-lieu/cte), hai loại này nằm lại trong database, câu lệnh nào sau đó cũng dùng được.

## Tạo view

Tổng tiền từng đơn đã thanh toán là phép tính dùng đi dùng lại. Ta đặt tên cho nó:

```sql
CREATE VIEW paid_orders AS
SELECT o.id, o.customer_id, o.ordered_on,
       SUM(i.quantity * i.unit_price) AS total
FROM orders o
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'paid'
GROUP BY o.id;
```

Từ giờ, các câu khác không cần viết lại phần nối bảng và gom nhóm:

```sql
SELECT c.name, p.ordered_on, p.total
FROM paid_orders p
JOIN customers c ON c.id = p.customer_id
WHERE p.total > 10000000
ORDER BY p.id;
```

```text
 name | ordered_on |  total
------+------------+----------
 Bình | 2026-01-18 | 15250000
 Chi  | 2026-03-15 | 12500000
 An   | 2026-03-28 | 25900000
(3 rows)
```

View có ba ích lợi:

- **Ngắn gọn:** truy vấn dài chỉ viết một lần.
- **Thống nhất:** mọi báo cáo dùng chung một cách tính doanh thu.
- **Che bớt dữ liệu:** cho một người đọc view mà không cho đọc bảng gốc. Xem [Phân quyền và bảo mật](/co-so-du-lieu/phan-quyen-va-bao-mat).

## View không làm truy vấn nhanh hơn

View không chứa dữ liệu. Mỗi lần đọc, database chạy lại truy vấn trên các bảng gốc. Nhờ vậy, đơn 9 vừa chuyển sang đã thanh toán là view thấy ngay:

```sql
UPDATE orders SET status = 'paid' WHERE id = 9;
SELECT id, total FROM paid_orders WHERE id >= 9 ORDER BY id;
```

```text
UPDATE 1
 id |  total
----+---------
  9 | 6000000
 10 | 6000000
(2 rows)
```

Đổi lại, truy vấn gốc chậm thì đọc view cũng chậm như thế.

## Tạo materialized view

Doanh thu theo tháng phải cộng mọi đơn hàng từ trước tới nay. Khi có hàng triệu đơn, chạy lại cho mỗi lần mở báo cáo là lãng phí. Ta lưu sẵn kết quả:

```sql
CREATE MATERIALIZED VIEW monthly_revenue AS
SELECT date_trunc('month', ordered_on)::date AS month,
       SUM(total) AS revenue
FROM paid_orders
GROUP BY 1;

SELECT month, revenue FROM monthly_revenue ORDER BY month;
```

```text
SELECT 4
   month    | revenue
------------+----------
 2026-01-01 | 22750000
 2026-02-01 | 18700000
 2026-03-01 | 39800000
 2026-04-01 | 12000000
(4 rows)
```

`SELECT 4` là số dòng đã được lưu. Materialized view đọc từ view `paid_orders` được, giống như đọc từ bảng.

### Dữ liệu cũ đi

Hủy đơn 9, rồi xem lại doanh thu tháng 4:

```sql
UPDATE orders SET status = 'cancelled' WHERE id = 9;
SELECT month, revenue FROM monthly_revenue WHERE month = '2026-04-01';
```

```text
UPDATE 1
   month    | revenue
------------+----------
 2026-04-01 | 12000000
(1 row)
```

Vẫn là số cũ. PostgreSQL không tự cập nhật materialized view khi bảng gốc đổi.

## REFRESH: làm mới kết quả

```sql
REFRESH MATERIALIZED VIEW monthly_revenue;
SELECT month, revenue FROM monthly_revenue WHERE month = '2026-04-01';
```

```text
REFRESH MATERIALIZED VIEW
   month    | revenue
------------+---------
 2026-04-01 | 6000000
(1 row)
```

`REFRESH` chạy lại toàn bộ truy vấn và thay kết quả cũ. Thường ta đặt lịch cho nó chạy, ví dụ mỗi giờ hoặc mỗi đêm.

### CONCURRENTLY: làm mới mà không chặn người đọc

Trong lúc `REFRESH` chạy, ai đọc materialized view đều phải chờ. Thêm `CONCURRENTLY` thì người đọc vẫn thấy kết quả cũ cho tới khi có kết quả mới.

```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_revenue;
```

```text
ERROR:  cannot refresh materialized view "public.monthly_revenue" concurrently
HINT:  Create a unique index with no WHERE clause on one or more columns of the materialized view.
```

Lệnh này cần một **index unique** trên materialized view. [Index](/co-so-du-lieu/index-b-tree) là cấu trúc giúp tìm dòng nhanh, còn unique nghĩa là không có hai dòng trùng giá trị. PostgreSQL dùng nó để so từng dòng cũ với dòng mới.

```sql
CREATE UNIQUE INDEX ON monthly_revenue (month);
REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_revenue;
```

```text
CREATE INDEX
REFRESH MATERIALIZED VIEW
```

`CONCURRENTLY` phải so sánh hai kết quả, nên thường chậm hơn khi có nhiều dòng thay đổi.

## Khi nào dùng loại nào

| Tình huống | Chọn |
|---|---|
| Truy vấn đủ nhanh, muốn viết gọn | View |
| Cần số liệu đúng ngay lúc này | View |
| Truy vấn chậm, đọc nhiều lần, cũ một chút cũng được | Materialized view |

Trước khi dùng materialized view, hãy thử thêm index cho bảng gốc. Nếu truy vấn đủ nhanh rồi thì không cần lo việc làm mới.

## Ghi nhớ

- View lưu câu truy vấn: luôn mới, không nhanh hơn.
- Materialized view lưu kết quả: đọc nhanh, nhưng cũ cho tới khi `REFRESH`.
- `REFRESH ... CONCURRENTLY` không chặn người đọc, và cần một index unique.

## Tự kiểm tra

<details>
<summary>1. Truy vấn mất 10 giây. Đặt nó vào một view thường thì đọc view mất bao lâu?</summary>

Vẫn khoảng 10 giây, vì mỗi lần đọc view là một lần chạy lại truy vấn.
</details>

<details>
<summary>2. Trang chi tiết đơn hàng cần trạng thái mới nhất. Có nên đọc từ materialized view không?</summary>

Không. Materialized view giữ dữ liệu của lần làm mới gần nhất, nên khách vừa thanh toán xong có thể vẫn thấy trạng thái cũ.
</details>

<details>
<summary>3. Cứ tới lúc làm mới là trang báo cáo bị treo. Sửa thế nào?</summary>

`REFRESH` thường chặn mọi người đọc. Tạo một index unique trên materialized view, rồi dùng `REFRESH MATERIALIZED VIEW CONCURRENTLY`.
</details>
