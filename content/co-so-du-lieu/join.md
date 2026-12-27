---
title: "JOIN: nối bảng"
seoTitle: "JOIN trong SQL: INNER JOIN, LEFT JOIN, FULL JOIN, self join"
description: "Ghép dữ liệu từ nhiều bảng với JOIN, phân biệt INNER, LEFT, RIGHT, FULL, và tránh lỗi nhân dòng khi nối."
hint: "INNER, LEFT, RIGHT, FULL"
group: "query"
order: 6
stage: 0
---

## Khái niệm

**JOIN** là phép ghép các dòng của hai bảng thành một dòng dài hơn, dựa trên một điều kiện.

Dữ liệu được tách ra nhiều bảng để mỗi thông tin chỉ lưu một chỗ. JOIN là bước ngược lại: ghép chúng lại khi cần xem cùng nhau.

Điều kiện ghép thường là khóa ngoại của bảng này bằng khóa chính của bảng kia.

## INNER JOIN

Bảng `orders` chỉ có `customer_id`. Muốn thấy tên khách thì nối với `customers`:

```sql
SELECT orders.id, customers.name, orders.ordered_on
FROM orders
INNER JOIN customers ON customers.id = orders.customer_id
WHERE orders.ordered_on < '2026-02-15'
ORDER BY orders.id;
```

```text
 id | name | ordered_on
----+------+------------
  1 | An   | 2026-01-05
  2 | Bình | 2026-01-18
  3 | An   | 2026-02-02
  4 | Chi  | 2026-02-10
(4 rows)
```

- `ON` là điều kiện ghép.
- `orders.id` nghĩa là cột `id` của bảng `orders`. Hai bảng đều có cột `id`, nên phải ghi rõ.

`INNER JOIN` chỉ giữ những cặp thỏa điều kiện. Viết `JOIN` không thôi cũng là `INNER JOIN`.

### Đặt tên ngắn cho bảng

Tên ngắn (alias) giúp câu gọn hơn. Câu trên thường được viết thế này:

```sql
SELECT o.id, c.name, o.ordered_on
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.ordered_on < '2026-02-15'
ORDER BY o.id;
```

## LEFT JOIN

`LEFT JOIN` giữ **mọi dòng của bảng bên trái**. Dòng nào không ghép được thì các cột bên phải là NULL.

```sql
SELECT c.name, o.id AS order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
ORDER BY c.id, o.id;
```

```text
 name  | order_id
-------+----------
 An    |        1
 An    |        3
 An    |        8
 Bình  |        2
 Bình  |        6
 Chi   |        4
 Chi   |        7
 Dũng  |        5
 Dũng  |        9
 Giang |       10
 Hà    |     NULL
(11 rows)
```

Hà chưa mua gì nhưng vẫn có mặt. Dùng `INNER JOIN` thì Hà biến mất.

Nhờ đó tìm được "ai chưa mua gì": giữ những dòng mà bên phải trống.

```sql
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```

```text
 name
------
 Hà
(1 row)
```

## Các loại JOIN

| Loại | Giữ lại |
|---|---|
| `INNER JOIN` | Chỉ những dòng ghép được |
| `LEFT JOIN` | Mọi dòng bên trái |
| `RIGHT JOIN` | Mọi dòng bên phải |
| `FULL JOIN` | Mọi dòng của cả hai bên |
| `CROSS JOIN` | Mọi cặp có thể, không cần điều kiện |

Bạn sẽ dùng `INNER` và `LEFT` gần như mọi lúc. `RIGHT JOIN` viết lại được thành `LEFT JOIN` bằng cách đổi chỗ hai bảng. MySQL không có `FULL JOIN`.

## Nối nhiều bảng

Nối tiếp từng bảng một. Câu này đi qua bốn bảng để biết mỗi khách đã mua gì:

```sql
SELECT o.id, c.name AS khach, p.name AS san_pham, i.quantity
FROM orders o
JOIN customers c ON c.id = o.customer_id
JOIN order_items i ON i.order_id = o.id
JOIN products p ON p.id = i.product_id
WHERE o.status = 'paid' AND o.ordered_on < '2026-03-01'
ORDER BY o.id, p.id;
```

```text
 id | khach |      san_pham       | quantity
----+-------+---------------------+----------
  1 | An    | Điện thoại Sao      |        1
  1 | An    | Tai nghe            |        2
  2 | Bình  | Laptop Gió          |        1
  2 | Bình  | Chuột               |        1
  3 | An    | Điện thoại Sao Plus |        1
  5 | Dũng  | Điện thoại Mây      |        2
  5 | Dũng  | Sạc nhanh           |        2
(7 rows)
```

## Nối một bảng với chính nó

Gọi là **self join**. Tìm các cặp khách ở cùng thành phố:

```sql
SELECT a.name AS khach_1, b.name AS khach_2, a.city
FROM customers a
JOIN customers b ON b.city = a.city AND b.id > a.id
ORDER BY a.id, b.id;
```

```text
 khach_1 | khach_2 |  city
---------+---------+---------
 An      | Chi     | Hà Nội
 An      | Hà      | Hà Nội
 Bình    | Giang   | Đà Nẵng
 Chi     | Hà      | Hà Nội
(4 rows)
```

Bắt buộc có tên ngắn để phân biệt hai lần dùng cùng một bảng. Điều kiện `b.id > a.id` để mỗi cặp chỉ hiện một lần, và không ai ghép với chính mình.

## Hai lỗi hay gặp

### Lọc bảng bên phải trong WHERE

Đếm số đơn đã thanh toán của mỗi khách, kể cả khách có 0 đơn:

```sql
SELECT c.name, COUNT(o.id) AS so_don
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;
```

```text
 name  | so_don
-------+--------
 An    |      3
 Bình  |      2
 Chi   |      1
 Dũng  |      1
 Giang |      1
 Hà    |      0
(6 rows)
```

Điều kiện `status` nằm trong `ON`. Chuyển nó xuống `WHERE` thì dòng của Hà có `status` là NULL nên bị bỏ, và `LEFT JOIN` thành ra giống `INNER JOIN`.

### Nối làm nhân dòng

Đơn 1 có hai món, nên nối `orders` với `order_items` thì đơn 1 hiện hai dòng. Đếm đơn sau khi nối phải dùng `COUNT(DISTINCT ...)`:

```sql
SELECT COUNT(*) AS so_dong, COUNT(DISTINCT o.id) AS so_don
FROM orders o
JOIN order_items i ON i.order_id = o.id;
```

```text
 so_dong | so_don
---------+--------
      17 |     10
(1 row)
```

Trước khi viết `SUM` hay `COUNT`, hãy tự hỏi: sau khi nối, mỗi dòng đang là một đơn hay một món?

## Ghi nhớ

- `INNER JOIN` giữ dòng ghép được. `LEFT JOIN` giữ mọi dòng bên trái.
- Điều kiện lọc bảng bên phải của `LEFT JOIN` đặt trong `ON`.
- Nối với bảng "nhiều" làm số dòng tăng lên.

## Tự kiểm tra

<details>
<summary>1. Liệt kê mọi danh mục kèm số sản phẩm, kể cả danh mục trống. Dùng JOIN nào?</summary>

`categories LEFT JOIN products`, rồi `COUNT(products.id)`. Danh mục Đồng hồ ra 0. Dùng `COUNT(*)` thì ra 1, vì vẫn có một dòng, chỉ là phần bên phải trống.
</details>

<details>
<summary>2. Quên điều kiện `ON` đúng, ví dụ `ON true`, thì chuyện gì xảy ra?</summary>

Mỗi dòng bên này ghép với mọi dòng bên kia, giống `CROSS JOIN`. 6 khách và 10 đơn ra 60 dòng.
</details>

<details>
<summary>3. `A LEFT JOIN B` có khi nào ra nhiều dòng hơn bảng A không?</summary>

Có. Một dòng của A ghép được với nhiều dòng của B thì xuất hiện nhiều lần. An có ba đơn nên hiện ba dòng.
</details>
