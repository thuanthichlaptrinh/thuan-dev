---
title: "Phi chuẩn hóa"
seoTitle: "Phi chuẩn hóa là gì? Khi nào nên lưu trùng và cách giữ dữ liệu khớp"
description: "Phi chuẩn hóa là gì, khi nào nên cố ý lưu trùng, cái giá phải trả, và ba cách giữ các bản sao khớp nhau."
hint: "cột tổng, trigger, lưu sẵn"
group: "modeling"
order: 14
stage: 1
---

## Khái niệm

**Phi chuẩn hóa** (denormalization) là cố ý lưu trùng dữ liệu, hoặc lưu sẵn một kết quả tính được, để đọc nhanh hơn.

Nó đi ngược với [chuẩn hóa](/co-so-du-lieu/chuan-hoa), và làm **sau** chuẩn hóa. Một bảng lộn xộn từ đầu thì không gọi là phi chuẩn hóa, mà là chưa thiết kế.

Hai dạng hay gặp:

| Dạng | Ví dụ |
|---|---|
| Lưu sẵn kết quả tính | Cột tổng tiền trong bảng đơn hàng |
| Chép cột từ bảng khác | Tên danh mục nằm luôn trong bảng sản phẩm |

Dữ liệu mà bản sao được tính ra từ đó gọi là **dữ liệu gốc**. Khi hai bên lệch nhau, dữ liệu gốc là bên đúng.

## Được gì, mất gì

| | Chuẩn hóa | Phi chuẩn hóa |
|---|---|---|
| Đọc | Phải ghép bảng hoặc tính lại | Đọc thẳng |
| Ghi | Sửa một chỗ | Sửa cả các bản sao |
| Nguy cơ lệch số | Không có | Có, khi quên một chỗ |

Bạn trả giá ở mỗi lần ghi để lần đọc rẻ hơn.

## Ví dụ: cột tổng tiền

Khi chưa lưu sẵn, tổng tiền được cộng từ `order_items`:

```sql
SELECT order_id, SUM(quantity * unit_price) AS tong
FROM order_items
WHERE order_id IN (8, 9)
GROUP BY order_id
ORDER BY order_id;
```

```text
 order_id |   tong
----------+----------
        8 | 25900000
        9 |  6000000
(2 rows)
```

Thêm cột `total` vào `orders`, rồi điền giá trị ban đầu:

```sql
ALTER TABLE orders ADD COLUMN total integer NOT NULL DEFAULT 0;

UPDATE orders o
SET total = (SELECT SUM(quantity * unit_price) FROM order_items WHERE order_id = o.id);

SELECT id, total FROM orders WHERE id IN (8, 9) ORDER BY id;
```

```text
ALTER TABLE
UPDATE 10
 id |  total
----+----------
  8 | 25900000
  9 |  6000000
(2 rows)
```

Giờ danh sách đơn hàng chỉ cần đọc bảng `orders`.

### Số bị lệch khi quên cập nhật

Thêm một tai nghe vào đơn 9 mà không đụng tới `total`, rồi so hai con số:

```sql
INSERT INTO order_items VALUES (9, 8, 1, 500000);

SELECT o.id, o.total AS luu_san, SUM(i.quantity * i.unit_price) AS tinh_lai
FROM orders o
JOIN order_items i ON i.order_id = o.id
GROUP BY o.id
HAVING o.total <> SUM(i.quantity * i.unit_price);
```

```text
INSERT 0 1
 id | luu_san | tinh_lai
----+---------+----------
  9 | 6000000 |  6500000
(1 row)
```

Database không báo lỗi. Nó không biết `total` phải bằng tổng của bảng kia. Hãy giữ câu kiểm tra này và chạy định kỳ.

Sửa bằng cách tính lại từ dữ liệu gốc:

```sql
UPDATE orders o
SET total = (SELECT SUM(quantity * unit_price) FROM order_items WHERE order_id = o.id)
WHERE o.id = 9;
```

## Ba cách giữ số khớp nhau

### Cách 1: ứng dụng cập nhật trong cùng transaction

**Transaction** là nhóm lệnh cùng thành công hoặc cùng bị hủy. Đặt lệnh ghi gốc và lệnh sửa bản sao vào chung một nhóm:

```sql
BEGIN;
INSERT INTO order_items VALUES (9, 9, 1, 250000);
UPDATE orders SET total = total + 250000 WHERE id = 9;
COMMIT;
```

```text
BEGIN
INSERT 0 1
UPDATE 1
COMMIT
```

Dễ hiểu, nhưng mọi chỗ ghi vào `order_items` đều phải nhớ làm việc này.

### Cách 2: trigger

**Trigger** là đoạn mã database tự chạy mỗi khi bảng thay đổi. Đoạn này trừ phần cũ và cộng phần mới:

```sql
CREATE OR REPLACE FUNCTION sync_order_total() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    UPDATE orders SET total = total - OLD.quantity * OLD.unit_price WHERE id = OLD.order_id;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    UPDATE orders SET total = total + NEW.quantity * NEW.unit_price WHERE id = NEW.order_id;
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER order_items_total
AFTER INSERT OR UPDATE OR DELETE ON order_items
FOR EACH ROW EXECUTE FUNCTION sync_order_total();
```

`OLD` là dòng trước khi đổi, `NEW` là dòng sau khi đổi. Thử xóa tai nghe khỏi đơn 9:

```sql
DELETE FROM order_items WHERE order_id = 9 AND product_id = 8;
SELECT id, total FROM orders WHERE id = 9;
```

```text
DELETE 1
 id |  total
----+---------
  9 | 6250000
(1 row)
```

Tổng tự giảm 500.000. Không ai quên được, nhưng người đọc code ứng dụng khó thấy phần này. Cách viết trigger có ở bài [Function và trigger](/co-so-du-lieu/function-va-trigger).

### Cách 3: materialized view

**Materialized view** là kết quả của một câu truy vấn được lưu lại như một bảng. Hợp với báo cáo:

```sql
CREATE MATERIALIZED VIEW product_sales AS
SELECT product_id, SUM(quantity) AS da_ban
FROM order_items
GROUP BY product_id;

UPDATE order_items SET quantity = 5 WHERE order_id = 10 AND product_id = 8;
SELECT da_ban FROM product_sales WHERE product_id = 8;

REFRESH MATERIALIZED VIEW product_sales;
SELECT da_ban FROM product_sales WHERE product_id = 8;
```

```text
SELECT 10
UPDATE 1
 da_ban
--------
      6
(1 row)

REFRESH MATERIALIZED VIEW
 da_ban
--------
      8
(1 row)
```

Sau khi sửa số lượng, kết quả lưu sẵn vẫn là số cũ. Chạy `REFRESH` thì mới có số mới. Xem thêm ở bài [View](/co-so-du-lieu/view).

### Chọn cách nào

| Cách | Số luôn mới | Hợp khi |
|---|---|---|
| Cùng transaction | Có, nếu không quên | Ít chỗ ghi |
| Trigger | Có | Nhiều chỗ ghi |
| Materialized view | Không, tới lần làm mới sau | Báo cáo, chấp nhận số cũ |

## Khi nào nên dùng

Nên làm khi có đủ ba điều:

- Đã đo và thấy câu đọc đó chậm.
- Đã thử [index](/co-so-du-lieu/index-b-tree), cấu trúc giúp tìm dòng nhanh, mà chưa đủ.
- Dữ liệu được đọc nhiều hơn hẳn số lần ghi.

Nếu chỉ thấy phiền vì phải viết `JOIN` thì chưa phải lý do. Dùng view thường là đủ.

## Giá lúc mua không phải phi chuẩn hóa

`order_items` có `unit_price`, còn `products` có `price`. Trông giống lưu trùng, nhưng so thử điện thoại Sao, sản phẩm số 1:

```sql
SELECT i.order_id, i.unit_price AS gia_luc_mua, p.price AS gia_hien_tai
FROM order_items i
JOIN products p ON p.id = i.product_id
WHERE i.product_id = 1
ORDER BY i.order_id;
```

```text
 order_id | gia_luc_mua | gia_hien_tai
----------+-------------+--------------
        1 |     6500000 |      6000000
        9 |     6000000 |      6000000
(2 rows)
```

Đây là **hai thông tin khác nhau**: khách đã trả bao nhiêu, và cửa hàng đang bán bao nhiêu. Giá đang bán thay đổi thì giá đã trả phải giữ nguyên.

Cách phân biệt: khi giá trị bên kia đổi, giá trị bên này có phải đổi theo không? Phải đổi theo thì là bản sao. Phải giữ nguyên thì là dữ liệu gốc.

Bài này đã sửa bảng `orders` và `order_items`. Muốn đưa về ban đầu thì nạp lại file `cua-hang.sql` như ở bài [Cài đặt PostgreSQL](/co-so-du-lieu/cai-dat-postgresql).

## Ghi nhớ

- Phi chuẩn hóa là lưu trùng có chủ ý, làm sau khi đã chuẩn hóa và đã đo.
- Đọc nhanh hơn, đổi lại mỗi lần ghi phải giữ bản sao khớp với dữ liệu gốc.
- Luôn có câu truy vấn để tìm chỗ lệch và cách tính lại từ dữ liệu gốc.
- Giá lúc mua là dữ liệu gốc, không phải bản sao.

## Tự kiểm tra

<details>
<summary>1. Đơn hàng lưu sẵn tổng 5 triệu, cộng lại các dòng thì được 5,5 triệu. Sửa bên nào?</summary>

Sửa tổng lưu sẵn, vì các dòng của đơn là dữ liệu gốc. Sau đó tìm chỗ ghi đã quên cập nhật tổng.
</details>

<details>
<summary>2. Báo cáo doanh thu tháng trước được xem vài lần mỗi sáng. Nên dùng cách nào?</summary>

Materialized view, làm mới mỗi đêm. Báo cáo không cần số mới tới từng giây.
</details>

<details>
<summary>3. Đơn hàng chép lại địa chỉ giao hàng lúc đặt. Đây có phải phi chuẩn hóa không?</summary>

Không. Khách đổi địa chỉ sau này thì đơn cũ vẫn phải giữ nơi đã giao. Đó là thông tin riêng của đơn.
</details>
