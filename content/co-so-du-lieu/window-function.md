---
title: "Window function"
seoTitle: "Window function trong SQL: OVER, ROW_NUMBER, RANK, LAG, lũy kế"
description: "Dùng OVER để xếp hạng, so với dòng trước và cộng dồn mà vẫn giữ từng dòng, kèm hai bài toán top 3 và doanh thu lũy kế."
hint: "OVER, ROW_NUMBER, RANK, LAG"
group: "query"
order: 17
stage: 2
---

## Khái niệm

**Window function** (hàm cửa sổ) là hàm tính một giá trị cho mỗi dòng, dựa trên một nhóm dòng liên quan tới nó, mà không gộp các dòng lại.

Nhóm dòng đó gọi là **cửa sổ** (window), khai báo bằng từ khóa `OVER`.

Window function thường dùng cho ba việc:

| Việc | Hàm |
|---|---|
| Xếp hạng | `ROW_NUMBER`, `RANK`, `DENSE_RANK` |
| So với dòng khác | `LAG` (dòng trước), `LEAD` (dòng sau) |
| Cộng dồn, trung bình | `SUM`, `AVG`, `COUNT` đi với `OVER` |

## Khác GROUP BY chỗ nào

[`GROUP BY`](/co-so-du-lieu/gom-nhom) gộp mỗi nhóm thành một dòng, nên mất chi tiết. Window function giữ nguyên mọi dòng và thêm một cột bên cạnh.

```sql
SELECT category_id, name, price,
       AVG(price) OVER (PARTITION BY category_id)::integer AS gia_tb
FROM products
WHERE category_id IN (1, 2)
ORDER BY category_id, id;
```

```text
 category_id |        name         |  price   |  gia_tb
-------------+---------------------+----------+----------
           1 | Điện thoại Sao      |  6000000 |  5625000
           1 | Điện thoại Sao Plus |  9000000 |  5625000
           1 | Điện thoại Mây      |  4500000 |  5625000
           1 | Điện thoại Nắng     |  3000000 |  5625000
           2 | Laptop Gió          | 15000000 | 17333333
           2 | Laptop Gió Pro      | 25000000 | 17333333
           2 | Laptop Biển         | 12000000 | 17333333
(7 rows)
```

Bảy sản phẩm vẫn là bảy dòng. Mỗi dòng có thêm giá trung bình của danh mục chứa nó. `::integer` đổi kết quả sang số nguyên cho dễ đọc.

## Bên trong OVER

| Viết | Cửa sổ là |
|---|---|
| `OVER ()` | Mọi dòng của kết quả |
| `OVER (PARTITION BY a)` | Các dòng có cùng giá trị `a` |
| `OVER (ORDER BY b)` | Các dòng từ đầu tới dòng hiện tại, theo thứ tự `b` |

`PARTITION BY` chia dòng thành từng phần, mỗi phần tính riêng. `ORDER BY` xếp thứ tự bên trong mỗi phần. Hai thứ này dùng chung được.

`ORDER BY` trong `OVER` chỉ quyết định cách tính. Muốn kết quả in ra đúng thứ tự, vẫn cần `ORDER BY` ở cuối câu.

## Xếp hạng

Ba hàm xếp hạng chỉ khác nhau khi có dòng bằng nhau. Câu này xếp hạng khách theo số đơn:

```sql
WITH counts AS (
  SELECT c.id, c.name, COUNT(*) AS so_don
  FROM customers c
  JOIN orders o ON o.customer_id = c.id
  GROUP BY c.id
)
SELECT name, so_don,
       ROW_NUMBER() OVER (ORDER BY so_don DESC, id) AS row_number,
       RANK()       OVER (ORDER BY so_don DESC) AS rank,
       DENSE_RANK() OVER (ORDER BY so_don DESC) AS dense_rank
FROM counts
ORDER BY so_don DESC, id;
```

```text
 name  | so_don | row_number | rank | dense_rank
-------+--------+------------+------+------------
 An    |      3 |          1 |    1 |          1
 Bình  |      2 |          2 |    2 |          2
 Chi   |      2 |          3 |    2 |          2
 Dũng  |      2 |          4 |    2 |          2
 Giang |      1 |          5 |    5 |          3
(5 rows)
```

Bình, Chi và Dũng cùng có hai đơn:

- `ROW_NUMBER` đánh số liên tục, không quan tâm bằng nhau.
- `RANK` cho cùng hạng 2, rồi nhảy tới hạng 5.
- `DENSE_RANK` cho cùng hạng 2, rồi tới hạng 3, không nhảy số.

Với `ROW_NUMBER`, hãy thêm một cột không trùng như `id` vào `ORDER BY`. Thiếu nó, ba người bằng nhau có thể đổi số cho nhau ở mỗi lần chạy.

## Bài toán 1: top 3 sản phẩm mỗi danh mục

Đề bài: ba sản phẩm có doanh thu cao nhất trong từng danh mục, chỉ tính đơn đã thanh toán.

Ta muốn viết `WHERE hang <= 3`, nhưng `WHERE` chạy trước window function nên chưa có hạng để lọc:

```sql
SELECT name FROM products
WHERE ROW_NUMBER() OVER (ORDER BY price DESC) <= 3;
```

```text
ERROR:  window functions are not allowed in WHERE
LINE 2: WHERE ROW_NUMBER() OVER (ORDER BY price DESC) <= 3;
              ^
```

Vì vậy phải tính hạng trước trong một [CTE](/co-so-du-lieu/cte), rồi lọc ở câu ngoài:

```sql
WITH sales AS (
  SELECT p.id, p.category_id, p.name,
         SUM(i.quantity * i.unit_price) AS doanh_thu
  FROM products p
  JOIN order_items i ON i.product_id = p.id
  JOIN orders o ON o.id = i.order_id
  WHERE o.status = 'paid'
  GROUP BY p.id
),
ranked AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY category_id ORDER BY doanh_thu DESC, id
  ) AS hang
  FROM sales
)
SELECT category_id, hang, name, doanh_thu
FROM ranked
WHERE hang <= 3
ORDER BY category_id, hang;
```

```text
 category_id | hang |        name         | doanh_thu
-------------+------+---------------------+-----------
           1 |    1 | Điện thoại Mây      |  13500000
           1 |    2 | Điện thoại Sao Plus |   9000000
           1 |    3 | Điện thoại Sao      |   6500000
           2 |    1 | Laptop Gió Pro      |  25000000
           2 |    2 | Laptop Gió          |  15000000
           2 |    3 | Laptop Biển         |  12000000
           3 |    1 | Tai nghe            |   3000000
           3 |    2 | Bàn phím            |   1800000
           3 |    3 | Chuột               |    750000
(9 rows)
```

`PARTITION BY category_id` làm cho hạng đếm lại từ 1 ở mỗi danh mục. Danh mục 3 bán được bốn sản phẩm, sản phẩm thứ tư bị loại.

Nếu muốn giữ mọi sản phẩm bằng nhau ở hạng 3, thay `ROW_NUMBER` bằng `RANK` và bỏ `id` khỏi `ORDER BY`. Khi đó một danh mục có thể ra hơn ba dòng.

## Bài toán 2: doanh thu lũy kế theo tháng

**Lũy kế** (running total) là tổng cộng dồn từ đầu tới thời điểm đang xét.

`SUM(...) OVER (ORDER BY thang)` cộng từ tháng đầu tới tháng hiện tại. `LAG(doanh_thu)` lấy doanh thu của tháng liền trước, để tính chênh lệch.

```sql
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_on)::date AS thang,
         SUM(i.quantity * i.unit_price) AS doanh_thu
  FROM orders o
  JOIN order_items i ON i.order_id = o.id
  WHERE o.status = 'paid'
  GROUP BY 1
)
SELECT thang, doanh_thu,
       SUM(doanh_thu) OVER (ORDER BY thang) AS luy_ke,
       doanh_thu - LAG(doanh_thu) OVER (ORDER BY thang) AS chenh_lech
FROM monthly
ORDER BY thang;
```

```text
   thang    | doanh_thu |  luy_ke  | chenh_lech
------------+-----------+----------+------------
 2026-01-01 |  22750000 | 22750000 |       NULL
 2026-02-01 |  18700000 | 41450000 |   -4050000
 2026-03-01 |  39800000 | 81250000 |   21100000
 2026-04-01 |   6000000 | 87250000 |  -33800000
(4 rows)
```

- `date_trunc('month', ...)` đưa mọi ngày về ngày đầu tháng, để gom theo tháng.
- `GROUP BY 1` là gom theo cột đầu tiên sau `SELECT`.
- Tháng 1 không có tháng trước, nên `LAG` trả về `NULL`, và phép trừ cũng ra `NULL`.
- `LAG` lấy **dòng** trước. Nếu có tháng không bán được gì, tháng đó không có dòng, và `LAG` lấy nhầm tháng xa hơn.

## Khi có dòng bằng nhau

Phần cửa sổ dùng để cộng gọi là **khung** (frame). Khi có `ORDER BY` mà không ghi gì thêm, khung mặc định đi từ dòng đầu tới dòng hiện tại, **kèm mọi dòng bằng với dòng hiện tại** theo `ORDER BY`.

```sql
SELECT order_id, product_id, quantity,
       SUM(quantity) OVER (ORDER BY order_id) AS mac_dinh,
       SUM(quantity) OVER (ORDER BY order_id, product_id) AS tung_dong
FROM order_items
WHERE order_id <= 3
ORDER BY order_id, product_id;
```

```text
 order_id | product_id | quantity | mac_dinh | tung_dong
----------+------------+----------+----------+-----------
        1 |          1 |        1 |        3 |         1
        1 |          8 |        2 |        3 |         3
        2 |          5 |        1 |        5 |         4
        2 |          9 |        1 |        5 |         5
        3 |          2 |        1 |        6 |         6
(5 rows)
```

Cột `mac_dinh` cho hai dòng của đơn 1 cùng một số 3, vì chúng bằng nhau theo `order_id`. Cột `tung_dong` thêm `product_id` nên không còn dòng nào bằng nhau, và số tăng dần từng dòng.

Bạn có thể ghi rõ `ROWS UNBOUNDED PRECEDING` sau `ORDER BY` để cộng theo từng dòng. Nhưng nếu còn dòng bằng nhau, dòng nào được cộng trước là không chắc chắn. Thêm cột để hết bằng nhau vẫn là cách tốt hơn.

## Ghi nhớ

- `GROUP BY` gộp dòng, window function giữ nguyên dòng.
- `PARTITION BY` chia phần, `ORDER BY` xếp thứ tự trong mỗi phần.
- Muốn lọc theo hạng, tính hạng trong CTE rồi lọc ở câu ngoài.
- Cộng dồn thì chú ý các dòng bằng nhau theo `ORDER BY`.

## Thực hành

Tự viết trước, rồi mở lời giải để so.

<details>
<summary>Bài 1. Tìm sản phẩm có giá cao thứ hai của mỗi danh mục.</summary>

```sql
WITH ranked AS (
  SELECT category_id, name, price,
         DENSE_RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS hang
  FROM products
)
SELECT category_id, name, price
FROM ranked
WHERE hang = 2
ORDER BY category_id;
```

```text
 category_id |      name      |  price
-------------+----------------+----------
           1 | Điện thoại Sao |  6000000
           2 | Laptop Gió     | 15000000
           3 | Tai nghe       |   500000
(3 rows)
```

Dùng `DENSE_RANK` để hai sản phẩm cùng giá cao nhất không làm mất hạng 2.
</details>

<details>
<summary>Bài 2. Với mỗi đơn của từng khách, ghi ngày của đơn liền trước.</summary>

```sql
SELECT customer_id, id AS don, ordered_on,
       LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on, id) AS don_truoc
FROM orders
ORDER BY customer_id, ordered_on, id;
```

```text
 customer_id | don | ordered_on | don_truoc
-------------+-----+------------+------------
           1 |   1 | 2026-01-05 | NULL
           1 |   3 | 2026-02-02 | 2026-01-05
           1 |   8 | 2026-03-28 | 2026-02-02
           2 |   2 | 2026-01-18 | NULL
           2 |   6 | 2026-03-03 | 2026-01-18
           3 |   4 | 2026-02-10 | NULL
           3 |   7 | 2026-03-15 | 2026-02-10
           4 |   5 | 2026-02-21 | NULL
           4 |   9 | 2026-04-02 | 2026-02-21
           5 |  10 | 2026-04-11 | NULL
(10 rows)
```

`PARTITION BY customer_id` giữ cho `LAG` không lấy nhầm đơn của khách khác.
</details>

## Tự kiểm tra

<details>
<summary>1. Bốn người có điểm 10, 9, 9, 8. `RANK` và `DENSE_RANK` cho người cuối hạng mấy?</summary>

`RANK` cho hạng 4, vì đã có ba người đứng trên. `DENSE_RANK` cho hạng 3, vì chỉ có hai mức điểm cao hơn.
</details>

<details>
<summary>2. Muốn mỗi dòng sản phẩm có thêm tổng số sản phẩm của cả bảng thì viết gì?</summary>

`COUNT(*) OVER ()`. Ngoặc trống nghĩa là cửa sổ gồm mọi dòng của kết quả.
</details>

<details>
<summary>3. Tính số dư tài khoản bằng `SUM(so_tien) OVER (ORDER BY ngay)`. Vì sao các giao dịch cùng ngày có số dư giống nhau?</summary>

Vì khung mặc định gồm cả các dòng bằng nhau theo `ORDER BY`. Thêm mã giao dịch vào: `ORDER BY ngay, id`.
</details>
