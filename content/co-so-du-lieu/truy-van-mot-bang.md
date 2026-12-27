---
title: "Truy vấn một bảng"
seoTitle: "SELECT, WHERE, ORDER BY, LIMIT trong SQL cho người mới"
description: "Lấy dữ liệu từ một bảng: chọn cột với SELECT, lọc dòng với WHERE, sắp xếp với ORDER BY và giới hạn với LIMIT."
hint: "SELECT, WHERE, ORDER BY, LIMIT"
group: "query"
order: 4
stage: 0
---

## Khái niệm

**Truy vấn** (query) là câu hỏi bạn gửi cho cơ sở dữ liệu. Trong SQL, câu hỏi bắt đầu bằng `SELECT`.

Kết quả của một truy vấn cũng là một bảng, có dòng và cột. Truy vấn chỉ đọc, không làm thay đổi dữ liệu.

Một câu `SELECT` thường gồm:

| Phần | Trả lời câu hỏi |
|---|---|
| `SELECT` | Lấy cột nào? |
| `FROM` | Từ bảng nào? |
| `WHERE` | Giữ dòng nào? |
| `ORDER BY` | Xếp theo gì? |
| `LIMIT` | Lấy bao nhiêu dòng? |

Phải viết theo đúng thứ tự trên. Phần nào không cần thì bỏ.

## SELECT: chọn cột

```sql
SELECT name, city FROM customers ORDER BY id;
```

```text
 name  |  city
-------+---------
 An    | Hà Nội
 Bình  | Đà Nẵng
 Chi   | Hà Nội
 Dũng  | Cần Thơ
 Giang | Đà Nẵng
 Hà    | Hà Nội
(6 rows)
```

`SELECT *` lấy mọi cột. Tiện khi xem thử, còn trong ứng dụng nên ghi rõ các cột cần dùng.

Bạn tính toán được ngay trong `SELECT`, và đặt tên cho cột mới bằng `AS`:

```sql
SELECT name, price * stock AS gia_tri_kho FROM products WHERE category_id = 2 ORDER BY id;
```

```text
      name      | gia_tri_kho
----------------+-------------
 Laptop Gió     |   120000000
 Laptop Gió Pro |    75000000
 Laptop Biển    |   120000000
(3 rows)
```

## WHERE: lọc dòng

`WHERE` chỉ giữ những dòng thỏa điều kiện.

```sql
SELECT name, price FROM products WHERE price >= 10000000 ORDER BY price;
```

```text
      name      |  price
----------------+----------
 Laptop Biển    | 12000000
 Laptop Gió     | 15000000
 Laptop Gió Pro | 25000000
(3 rows)
```

Các phép so sánh là `=`, `<>` (khác), `<`, `<=`, `>`, `>=`. Chữ và ngày đặt trong dấu nháy đơn: `'Hà Nội'`, `'2026-03-01'`.

### Nối nhiều điều kiện

- `AND`: mọi điều kiện đều đúng.
- `OR`: ít nhất một điều kiện đúng.
- `NOT`: đảo ngược.

```sql
SELECT name, price, stock
FROM products
WHERE category_id = 1 AND (price < 5000000 OR stock > 15)
ORDER BY id;
```

```text
      name       |  price  | stock
-----------------+---------+-------
 Điện thoại Sao  | 6000000 |    20
 Điện thoại Mây  | 4500000 |    30
 Điện thoại Nắng | 3000000 |     0
(3 rows)
```

`AND` được xét trước `OR`. Khi dùng cả hai, luôn thêm ngoặc để người đọc không phải đoán.

### Ba cách viết gọn

| Cách viết | Nghĩa là |
|---|---|
| `city IN ('Hà Nội', 'Cần Thơ')` | Một trong các giá trị |
| `price BETWEEN 100000 AND 500000` | Trong khoảng, tính cả hai đầu |
| `name LIKE 'Laptop%'` | Bắt đầu bằng chữ `Laptop` |

Trong `LIKE`, dấu `%` là một đoạn bất kỳ, dấu `_` là đúng một ký tự. `ILIKE` là bản không phân biệt hoa thường, chỉ PostgreSQL có.

```sql
SELECT name FROM products WHERE name ILIKE '%gió%' ORDER BY id;
```

```text
      name
----------------
 Laptop Gió
 Laptop Gió Pro
(2 rows)
```

## ORDER BY: sắp xếp

Không có `ORDER BY`, cơ sở dữ liệu trả dòng theo thứ tự nào cũng được, và lần sau có thể khác lần này. Cần thứ tự thì phải ghi ra.

`ASC` là từ nhỏ tới lớn, cũng là mặc định. `DESC` là từ lớn tới nhỏ. Sắp được theo nhiều cột:

```sql
SELECT name, category_id, price
FROM products
WHERE price < 5000000
ORDER BY category_id, price DESC;
```

```text
      name       | category_id |  price
-----------------+-------------+---------
 Điện thoại Mây  |           1 | 4500000
 Điện thoại Nắng |           1 | 3000000
 Bàn phím        |           3 |  900000
 Tai nghe        |           3 |  500000
 Sạc nhanh       |           3 |  350000
 Chuột           |           3 |  250000
 Ốp lưng         |           3 |  100000
(7 rows)
```

Các dòng xếp theo danh mục trước. Trong cùng danh mục thì giá cao đứng trước.

## LIMIT: lấy vài dòng đầu

Ba sản phẩm đắt nhất:

```sql
SELECT name, price FROM products ORDER BY price DESC LIMIT 3;
```

```text
      name      |  price
----------------+----------
 Laptop Gió Pro | 25000000
 Laptop Gió     | 15000000
 Laptop Biển    | 12000000
(3 rows)
```

`LIMIT` không có `ORDER BY` thì ra ba dòng bất kỳ, không phải ba dòng đắt nhất.

## DISTINCT: bỏ dòng trùng

```sql
SELECT DISTINCT city FROM customers;
```

Sáu khách ở ba thành phố, nên kết quả có ba dòng.

## Database chạy theo thứ tự nào

Bạn viết `SELECT` đầu tiên, nhưng cơ sở dữ liệu hiểu câu lệnh theo thứ tự này:

1. `FROM`: lấy bảng.
2. `WHERE`: bỏ dòng không thỏa.
3. `SELECT`: tính các cột.
4. `ORDER BY`: sắp xếp.
5. `LIMIT`: cắt bớt.

Vì vậy tên đặt bằng `AS` dùng được ở `ORDER BY`, nhưng chưa có ở `WHERE`:

```sql
SELECT name, price * stock AS gia_tri_kho FROM products WHERE gia_tri_kho > 100000000;
```

```text
ERROR:  column "gia_tri_kho" does not exist
LINE 1: ... price * stock AS gia_tri_kho FROM products WHERE gia_tri_kh...
                                                             ^
```

## Ghi nhớ

- `SELECT` chọn cột, `WHERE` lọc dòng, `ORDER BY` sắp xếp, `LIMIT` giới hạn.
- Không ghi `ORDER BY` thì không được tin vào thứ tự.
- Dùng cả `AND` và `OR` thì thêm ngoặc.

## Tự kiểm tra

<details>
<summary>1. Viết câu lấy tên các sản phẩm đã hết hàng.</summary>

`SELECT name FROM products WHERE stock = 0;`. Kết quả có hai dòng: Điện thoại Nắng và Ốp lưng.
</details>

<details>
<summary>2. `WHERE city = 'Hà Nội' AND city = 'Cần Thơ'` trả về gì?</summary>

Không dòng nào. Một khách không thể ở hai thành phố cùng lúc trong cùng một cột. Ý người viết thường là `city IN ('Hà Nội', 'Cần Thơ')`.
</details>

<details>
<summary>3. Lấy đơn hàng mới nhất bằng cách nào?</summary>

`SELECT * FROM orders ORDER BY ordered_on DESC LIMIT 1;`. Nếu nhiều đơn cùng ngày, thêm `id DESC` sau `ordered_on DESC` để kết quả luôn giống nhau.
</details>
