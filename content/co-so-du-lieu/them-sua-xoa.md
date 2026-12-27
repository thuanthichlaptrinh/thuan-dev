---
title: "Thêm, sửa, xóa dữ liệu"
seoTitle: "INSERT, UPDATE, DELETE trong SQL và cách tránh sửa nhầm"
description: "Thay đổi dữ liệu với INSERT, UPDATE, DELETE, lấy lại dòng vừa đổi với RETURNING, và các bước để không sửa nhầm cả bảng."
hint: "INSERT, UPDATE, DELETE, RETURNING"
group: "query"
order: 10
stage: 0
---

## Khái niệm

Ba lệnh làm thay đổi dữ liệu trong bảng:

| Lệnh | Làm gì |
|---|---|
| `INSERT` | Thêm dòng mới |
| `UPDATE` | Sửa các dòng đã có |
| `DELETE` | Xóa dòng |

Khác với `SELECT`, chạy xong là dữ liệu đổi thật.

## INSERT: thêm dòng

```sql
INSERT INTO categories (id, name) VALUES (5, 'Máy tính bảng'), (6, 'Loa');
```

```text
INSERT 0 2
```

Số cuối là số dòng đã thêm. Luôn ghi rõ tên các cột. Nếu không, thêm một cột vào bảng là câu lệnh cũ có thể hỏng.

Cột không được nhắc tới sẽ nhận giá trị mặc định, hoặc NULL. Ở đây `stock` có mặc định là 0:

```sql
INSERT INTO products (id, category_id, name, price) VALUES (13, 6, 'Loa mini', 700000)
RETURNING id, name, stock;
```

```text
 id |   name   | stock
----+----------+-------
 13 | Loa mini |     0
(1 row)

INSERT 0 1
```

`RETURNING` trả về dòng vừa thêm. Rất tiện khi `id` do database tự sinh, vì bạn biết ngay `id` mới. MySQL không có `RETURNING`.

## UPDATE: sửa dòng

```sql
UPDATE products SET price = 650000, stock = 20 WHERE id = 13 RETURNING name, price, stock;
```

```text
   name   | price  | stock
----------+--------+-------
 Loa mini | 650000 |    20
(1 row)

UPDATE 1
```

Giá trị mới tính được từ giá trị cũ. Giảm 10% mọi phụ kiện:

```sql
UPDATE products SET price = price * 0.9 WHERE category_id = 3;
```

```text
UPDATE 5
```

## DELETE: xóa dòng

```sql
DELETE FROM products WHERE id = 13;
```

```text
DELETE 1
```

Xóa dòng đang được bảng khác trỏ tới thì bị từ chối:

```sql
DELETE FROM customers WHERE id = 1;
```

```text
ERROR:  update or delete on table "customers" violates foreign key constraint "orders_customer_id_fkey" on table "orders"
DETAIL:  Key (id)=(1) is still referenced from table "orders".
```

Khách An còn đơn hàng, và khóa ngoại không cho phép có đơn hàng không chủ.

## Quên WHERE

Thiếu `WHERE`, lệnh áp dụng cho **mọi dòng**. `DELETE FROM order_items;` xóa sạch bảng, không hỏi lại.

Ba bước để tránh:

1. **Chạy `SELECT` trước** với đúng điều kiện đó, xem có phải các dòng cần sửa không.
2. **Mở transaction** bằng `BEGIN`. Từ đây mọi thay đổi chỉ là tạm.
3. Chạy lệnh, nhìn số dòng bị ảnh hưởng. Đúng thì `COMMIT`, sai thì `ROLLBACK`.

```sql
BEGIN;
DELETE FROM order_items;
ROLLBACK;
SELECT COUNT(*) FROM order_items;
```

```text
BEGIN
DELETE 17
ROLLBACK
 count
-------
    17
(1 row)
```

Lệnh xóa đã chạy và báo 17 dòng. `ROLLBACK` hủy nó, nên dữ liệu vẫn còn đủ. Chi tiết có ở bài [Transaction và ACID](/co-so-du-lieu/transaction-va-acid).

## Thêm hoặc sửa nếu đã có

Nhiều lúc bạn muốn: chưa có thì thêm, có rồi thì cập nhật. Việc này gọi là **upsert**.

```sql
INSERT INTO categories (id, name) VALUES (6, 'Loa và âm thanh')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
RETURNING id, name;
```

```text
 id |      name
----+-----------------
  6 | Loa và âm thanh
(1 row)

INSERT 0 1
```

`ON CONFLICT (id)` nghĩa là "nếu trùng `id`". `EXCLUDED` là dòng bạn định thêm. Muốn bỏ qua khi trùng thì viết `DO NOTHING`. MySQL dùng `ON DUPLICATE KEY UPDATE`.

Cách này an toàn hơn việc tự kiểm tra rồi mới thêm, vì giữa hai bước đó người khác có thể đã thêm trước.

## Sửa theo dữ liệu của bảng khác

Trừ kho theo số lượng trong đơn 9:

```sql
UPDATE products p
SET stock = p.stock - i.quantity
FROM order_items i
WHERE i.product_id = p.id AND i.order_id = 9
RETURNING p.name, p.stock;
```

```text
      name      | stock
----------------+-------
 Điện thoại Sao |    19
(1 row)

UPDATE 1
```

`FROM` trong `UPDATE` là cách viết của PostgreSQL. MySQL viết phần nối bảng ngay sau `UPDATE`.

## Ghi nhớ

- Ghi rõ tên cột khi `INSERT`.
- `UPDATE` và `DELETE` luôn có `WHERE`. Chạy `SELECT` với điều kiện đó trước.
- `BEGIN` rồi `ROLLBACK` giúp thử mà không làm hỏng dữ liệu.

Muốn đưa dữ liệu về ban đầu thì chạy lại file `cua-hang.sql`.

## Tự kiểm tra

<details>
<summary>1. Chạy `UPDATE` xong thấy báo `UPDATE 0`. Nghĩa là gì?</summary>

Lệnh đúng cú pháp nhưng không dòng nào thỏa `WHERE`. Thường là sai điều kiện, hoặc dòng đó không tồn tại. Đây không phải là lỗi nên ứng dụng phải tự kiểm tra con số này.
</details>

<details>
<summary>2. Vì sao nên có `RETURNING id` khi thêm khách mới?</summary>

Vì `id` do database sinh ra. Có nó ngay thì dùng tiếp được, ví dụ để tạo đơn hàng, mà không phải truy vấn lại.
</details>

<details>
<summary>3. Muốn ngừng bán một sản phẩm đã có người mua. Có nên `DELETE` không?</summary>

Không, và khóa ngoại cũng không cho. Nên thêm một cột như `is_active` rồi đặt thành `false`. Đơn hàng cũ vẫn xem được tên sản phẩm.
</details>
