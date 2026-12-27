---
title: "CTE và CTE đệ quy"
seoTitle: "CTE trong SQL: WITH, WITH RECURSIVE và truy vấn cây danh mục"
description: "Dùng WITH để đặt tên cho từng bước của truy vấn, và WITH RECURSIVE để đi hết một cây danh mục cha con."
hint: "WITH, WITH RECURSIVE"
group: "query"
order: 16
stage: 2
---

## Khái niệm

**CTE** (common table expression) là một kết quả truy vấn được đặt tên, dùng như một bảng trong cùng câu lệnh đó.

CTE viết bằng từ khóa `WITH`, đặt trước câu chính:

```sql
WITH expensive AS (
  SELECT id, name, price FROM products WHERE price >= 12000000
)
SELECT name, price FROM expensive ORDER BY price;
```

```text
      name      |  price
----------------+----------
 Laptop Biển    | 12000000
 Laptop Gió     | 15000000
 Laptop Gió Pro | 25000000
(3 rows)
```

- `expensive` là tên do bạn đặt.
- Phần trong ngoặc là truy vấn tạo ra kết quả mang tên đó.
- Câu `SELECT` cuối là **câu chính**, đọc từ `expensive` như đọc một bảng.

Câu lệnh chạy xong thì cái tên `expensive` cũng mất. CTE không tạo bảng nào trong database.

## So với subquery

[Subquery](/co-so-du-lieu/subquery) lồng vào trong câu lệnh, nên phải đọc từ trong ra ngoài. CTE viết lần lượt, nên đọc từ trên xuống.

CTE còn dùng lại được nhiều lần. Ví dụ: tìm các đơn đã thanh toán có tổng tiền cao hơn mức trung bình. Tổng tiền từng đơn cần tới hai lần, một lần để lấy, một lần để tính trung bình.

```sql
WITH order_totals AS (
  SELECT o.id, SUM(i.quantity * i.unit_price) AS total
  FROM orders o
  JOIN order_items i ON i.order_id = o.id
  WHERE o.status = 'paid'
  GROUP BY o.id
)
SELECT id, total
FROM order_totals
WHERE total > (SELECT AVG(total) FROM order_totals)
ORDER BY id;
```

```text
 id |  total
----+----------
  2 | 15250000
  7 | 12500000
  8 | 25900000
(3 rows)
```

Nếu chỉ dùng subquery, bạn phải chép phần tính tổng tiền ra hai chỗ. Sửa một chỗ mà quên chỗ kia là kết quả sai.

## Nhiều CTE nối nhau

Một câu lệnh có thể có nhiều CTE, cách nhau bằng dấu phẩy. CTE sau đọc được CTE trước. Chữ `WITH` chỉ viết một lần.

Câu này tìm khách đã chi trên 10 triệu, theo từng bước:

```sql
WITH order_totals AS (
  SELECT o.id, o.customer_id, SUM(i.quantity * i.unit_price) AS total
  FROM orders o
  JOIN order_items i ON i.order_id = o.id
  WHERE o.status = 'paid'
  GROUP BY o.id
),
customer_totals AS (
  SELECT customer_id, COUNT(*) AS so_don, SUM(total) AS da_chi
  FROM order_totals
  GROUP BY customer_id
)
SELECT c.name, t.so_don, t.da_chi
FROM customer_totals t
JOIN customers c ON c.id = t.customer_id
WHERE t.da_chi > 10000000
ORDER BY t.da_chi DESC;
```

```text
 name | so_don |  da_chi
------+--------+----------
 An   |      3 | 42400000
 Bình |      2 | 16650000
 Chi  |      1 | 12500000
(3 rows)
```

1. `order_totals`: tổng tiền từng đơn.
2. `customer_totals`: cộng các đơn theo khách.
3. Câu chính: lấy tên khách và lọc.

Khi kết quả sai, bạn thay câu chính bằng `SELECT * FROM order_totals` để xem riêng bước đó.

## CTE đệ quy

**CTE đệ quy** (recursive CTE) là CTE đọc lại chính kết quả của nó, lặp cho tới khi không còn dòng mới. Ví dụ nhỏ nhất là đếm từ 1 đến 5:

```sql
WITH RECURSIVE numbers AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM numbers WHERE n < 5
)
SELECT n FROM numbers ORDER BY n;
```

```text
 n
---
 1
 2
 3
 4
 5
(5 rows)
```

CTE đệ quy luôn có hai phần, nối bằng `UNION ALL` (gộp các dòng của hai kết quả lại):

| Phần | Trong ví dụ | Chạy khi nào |
|---|---|---|
| Phần gốc | `SELECT 1` | Một lần, đầu tiên |
| Phần lặp | `SELECT n + 1 ...` | Nhiều lần |

Mỗi vòng, phần lặp chỉ nhìn thấy các dòng do **vòng ngay trước** tạo ra:

1. Phần gốc cho ra 1.
2. Phần lặp nhận 1, cho ra 2. Rồi nhận 2, cho ra 3. Cứ thế tới 5.
3. Phần lặp nhận 5. Điều kiện `n < 5` sai, không có dòng mới, nên dừng.

## Đi hết một cây danh mục

Đếm số thì không cần đệ quy. Việc cần tới nó là dữ liệu dạng **cây**, tức là mỗi dòng có thể có một dòng cha trong cùng bảng.

Bảng `categories` của cửa hàng chỉ có một cấp, nên ta tạo một bảng nhỏ riêng. Cột `parent_id` trỏ tới danh mục cha:

```sql
CREATE TABLE category_tree (
  id        integer PRIMARY KEY,
  parent_id integer REFERENCES category_tree (id),
  name      text NOT NULL
);

INSERT INTO category_tree (id, parent_id, name) VALUES
  (1, NULL, 'Đồ điện tử'),
  (2, 1,    'Điện thoại'),
  (3, 1,    'Phụ kiện'),
  (4, 3,    'Tai nghe'),
  (5, 3,    'Sạc'),
  (6, 4,    'Tai nghe không dây');
```

Lấy danh mục 1 và mọi danh mục nằm dưới nó:

```sql
WITH RECURSIVE tree AS (
  SELECT id, name, 1 AS cap
  FROM category_tree
  WHERE id = 1
  UNION ALL
  SELECT c.id, c.name, t.cap + 1
  FROM category_tree c
  JOIN tree t ON c.parent_id = t.id
)
SELECT cap, id, name FROM tree ORDER BY cap, id;
```

```text
 cap | id |        name
-----+----+--------------------
   1 |  1 | Đồ điện tử
   2 |  2 | Điện thoại
   2 |  3 | Phụ kiện
   3 |  4 | Tai nghe
   3 |  5 | Sạc
   4 |  6 | Tai nghe không dây
(6 rows)
```

Phần gốc lấy danh mục 1. Mỗi vòng lặp tìm con của các danh mục vừa lấy được, nên cây sâu bao nhiêu cấp cũng một câu lệnh này. Đổi `id = 1` thành `id = 3` thì chỉ lấy nhánh Phụ kiện.

## Tránh lặp vô hạn

Phần lặp luôn tạo ra dòng mới thì câu lệnh không bao giờ dừng. Với cây, điều này xảy ra khi dữ liệu bị **vòng**: A là cha của B, mà B lại là cha của A.

Thử tạo một vòng, cho Phụ kiện nằm dưới Tai nghe không dây:

```sql
UPDATE category_tree SET parent_id = 6 WHERE id = 3;
```

Cách đơn giản nhất là thay `UNION ALL` bằng `UNION`. `UNION` bỏ những dòng đã có trong kết quả, nên khi quay lại danh mục 3 thì không còn dòng mới:

```sql
WITH RECURSIVE tree AS (
  SELECT id, name FROM category_tree WHERE id = 3
  UNION
  SELECT c.id, c.name
  FROM category_tree c
  JOIN tree t ON c.parent_id = t.id
)
SELECT id, name FROM tree ORDER BY id;
```

```text
 id |        name
----+--------------------
  3 | Phụ kiện
  4 | Tai nghe
  5 | Sạc
  6 | Tai nghe không dây
(4 rows)
```

`UNION` chỉ có tác dụng khi cả dòng giống hệt nhau. Có thêm cột `cap` thì mỗi vòng ra một số khác, và câu lệnh lại chạy mãi. Lúc đó có hai cách:

- Giới hạn số cấp ở phần lặp, ví dụ `WHERE t.cap < 20`. Cách này chạy được trên mọi hệ quản trị, nhưng danh mục trong vòng vẫn bị lặp lại.
- Từ PostgreSQL 14, thêm `CYCLE id SET bi_vong USING duong_di` ngay sau dấu ngoặc đóng của CTE. Database tự nhớ đường đã đi. Gặp lại một `id` thì nó ghi `bi_vong` là đúng ở dòng đó và không đi tiếp.

Lỡ chạy phải câu không dừng, bấm `Ctrl + C` trong psql để hủy.

Thử xong, đưa cây về như cũ:

```sql
UPDATE category_tree SET parent_id = 1 WHERE id = 3;
```

## Ghi nhớ

- CTE đặt tên cho một kết quả, chỉ sống trong một câu lệnh.
- Truy vấn dài thì tách thành nhiều CTE, mỗi CTE làm một việc.
- CTE đệ quy gồm phần gốc và phần lặp, dừng khi không còn dòng mới.
- Dữ liệu cha con có thể bị vòng, nên luôn có cách dừng.

## Tự kiểm tra

<details>
<summary>1. Viết `WITH a AS (...) SELECT ...;` rồi câu sau viết `SELECT * FROM a;` thì sao?</summary>

Câu sau báo lỗi vì không có bảng nào tên `a`. CTE chỉ dùng được trong đúng câu lệnh khai báo nó. Muốn dùng lại ở nhiều câu lệnh thì tạo [view](/co-so-du-lieu/view).
</details>

<details>
<summary>2. Trong ví dụ đếm số, bỏ `WHERE n < 5` thì điều gì xảy ra?</summary>

Vòng nào cũng tạo ra một số mới, nên câu lệnh không tự dừng. Phải hủy bằng tay, hoặc nó chạy tới khi gặp lỗi.
</details>

<details>
<summary>3. Muốn đi từ danh mục 6 ngược lên các danh mục cha thì sửa gì?</summary>

Phần gốc lấy `id = 6` và lấy thêm cột `parent_id`. Phần lặp nối ngược lại: `ON c.id = t.parent_id`. Tới danh mục có `parent_id` trống thì dừng.
</details>
