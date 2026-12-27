---
title: "Gom nhóm"
seoTitle: "GROUP BY và HAVING trong SQL: gom nhóm, đếm, tính tổng"
description: "Dùng COUNT, SUM, AVG với GROUP BY để tính số liệu theo từng nhóm, và phân biệt WHERE với HAVING."
hint: "GROUP BY, HAVING, COUNT, SUM"
group: "query"
order: 7
stage: 0
---

## Khái niệm

**Gom nhóm** là gộp các dòng có cùng giá trị thành một nhóm, rồi tính một con số cho mỗi nhóm.

Ví dụ: đếm số sản phẩm của từng danh mục, hoặc tính tổng tiền của từng đơn hàng.

Con số đó do **hàm tổng hợp** (aggregate function) tính ra:

| Hàm | Tính gì |
|---|---|
| `COUNT` | Số dòng |
| `SUM` | Tổng |
| `AVG` | Trung bình |
| `MIN`, `MAX` | Nhỏ nhất, lớn nhất |

## Tính trên cả bảng

Không ghi `GROUP BY` thì cả bảng là một nhóm, kết quả là một dòng.

```sql
SELECT COUNT(*), MIN(price), MAX(price) FROM products;
```

```text
 count |  min   |   max
-------+--------+----------
    12 | 100000 | 25000000
(1 row)
```

## GROUP BY: tính theo từng nhóm

```sql
SELECT category_id, COUNT(*) AS so_san_pham
FROM products
GROUP BY category_id
ORDER BY category_id;
```

```text
 category_id | so_san_pham
-------------+-------------
           1 |           4
           2 |           3
           3 |           5
(3 rows)
```

Database làm theo ba bước:

1. Lấy các dòng của bảng `products`.
2. Chia chúng thành nhóm theo `category_id`.
3. Đếm số dòng trong mỗi nhóm, mỗi nhóm ra một dòng.

### Quy tắc phải nhớ

Mỗi cột sau `SELECT` phải nằm trong `GROUP BY`, hoặc nằm trong một hàm tổng hợp. Câu dưới đây sai:

```sql
SELECT category_id, name, COUNT(*) FROM products GROUP BY category_id;
```

```text
ERROR:  column "products.name" must appear in the GROUP BY clause or be used in an aggregate function
LINE 1: SELECT category_id, name, COUNT(*) FROM products GROUP BY ca...
                            ^
```

Danh mục 1 có bốn sản phẩm, tức là bốn cái tên. Kết quả chỉ có một dòng cho danh mục 1, nên database không biết lấy tên nào.

Ngoại lệ: khi đã gom theo khóa chính của một bảng, PostgreSQL cho lấy thêm các cột khác của bảng đó, vì mỗi khóa chính chỉ ứng với một dòng.

## HAVING: lọc các nhóm

`WHERE` lọc **từng dòng, trước khi gom**. `HAVING` lọc **từng nhóm, sau khi gom**.

Câu này chỉ tính các sản phẩm còn hàng, rồi giữ lại danh mục có từ bốn sản phẩm trở lên:

```sql
SELECT category_id, COUNT(*) AS con_hang
FROM products
WHERE stock > 0
GROUP BY category_id
HAVING COUNT(*) >= 4
ORDER BY category_id;
```

```text
 category_id | con_hang
-------------+----------
           3 |        4
(1 row)
```

| | `WHERE` | `HAVING` |
|---|---|---|
| Lọc | Dòng | Nhóm |
| Chạy | Trước khi gom | Sau khi gom |
| Dùng được `COUNT`, `SUM` | Không | Có |

Điều kiện nào viết được ở `WHERE` thì viết ở `WHERE`, để database bỏ bớt dòng ngay từ đầu.

## COUNT(*) và COUNT(cột)

`COUNT(*)` đếm mọi dòng. `COUNT(cột)` chỉ đếm những dòng mà cột đó có giá trị.

```sql
SELECT COUNT(*) AS khach, COUNT(email) AS co_email FROM customers;
```

```text
 khach | co_email
-------+----------
     6 |        4
(1 row)
```

Hai khách chưa có email, nên hai con số khác nhau.

## Gom nhóm sau khi nối bảng

Doanh thu của từng khách cần ba bảng: `customers`, `orders` và `order_items`.

```sql
SELECT c.name, SUM(i.quantity * i.unit_price) AS doanh_thu
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY doanh_thu DESC;
```

```text
 name  | doanh_thu
-------+-----------
 An    |  42400000
 Bình  |  16650000
 Chi   |  12500000
 Dũng  |   9700000
 Giang |   6000000
(5 rows)
```

Gom theo cả `c.id` để hai khách trùng tên không bị cộng chung.

## Ghi nhớ

- `GROUP BY` chia dòng thành nhóm, mỗi nhóm ra một dòng.
- `WHERE` lọc dòng trước khi gom, `HAVING` lọc nhóm sau khi gom.
- `COUNT(cột)` bỏ qua các dòng mà cột đó trống.

## Tự kiểm tra

<details>
<summary>1. Muốn tìm khách có từ hai đơn trở lên thì đặt điều kiện ở đâu?</summary>

Ở `HAVING COUNT(*) >= 2`. Số đơn chỉ có sau khi gom theo khách, nên `WHERE` chưa biết con số này.
</details>

<details>
<summary>2. Chỉ tính đơn đã thanh toán thì đặt điều kiện ở đâu?</summary>

Ở `WHERE status = 'paid'`. Đây là điều kiện trên từng dòng, lọc trước khi gom.
</details>

<details>
<summary>3. Vì sao `SELECT city, name, COUNT(*) FROM customers GROUP BY city` báo lỗi?</summary>

Vì `name` không nằm trong `GROUP BY` và cũng không nằm trong hàm tổng hợp. Một thành phố có nhiều khách, database không biết lấy tên nào.
</details>
