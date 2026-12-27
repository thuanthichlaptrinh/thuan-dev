---
title: "Function và trigger"
seoTitle: "Function và trigger trong PostgreSQL: PL/pgSQL, BEFORE, AFTER"
description: "Viết function bằng SQL và PL/pgSQL, dùng trigger để tự ghi lịch sử giá, và những rắc rối trigger gây ra."
hint: "CREATE FUNCTION, CREATE TRIGGER"
group: "query"
order: 19
stage: 2
---

## Khái niệm

**Function** (hàm) là một đoạn lệnh được đặt tên và lưu trong database. Bạn gọi tên nó, đưa tham số vào, và nhận kết quả.

**Trigger** là quy định cho database tự chạy một function mỗi khi dữ liệu của một bảng thay đổi.

| | Function | Trigger |
|---|---|---|
| Ai gọi | Bạn, trong câu SQL | Database tự gọi |
| Khi nào | Lúc bạn viết tên nó | Khi có `INSERT`, `UPDATE`, `DELETE` |

`COUNT` hay `date_trunc` là hàm có sẵn. Bài này nói về hàm do bạn tự viết.

## Function viết bằng SQL

Loại đơn giản nhất chỉ chứa một câu SQL. Hàm này tính tổng tiền của một đơn:

```sql
CREATE FUNCTION order_total(p_order_id integer) RETURNS bigint
LANGUAGE sql STABLE
AS $$
  SELECT SUM(quantity * unit_price) FROM order_items WHERE order_id = p_order_id;
$$;

SELECT id, status, order_total(id) FROM orders WHERE id <= 4 ORDER BY id;
```

```text
CREATE FUNCTION
 id |  status   | order_total
----+-----------+-------------
  1 | paid      |     7500000
  2 | paid      |    15250000
  3 | paid      |     9000000
  4 | cancelled |    25000000
(4 rows)
```

- `p_order_id integer` là **tham số**, tức giá trị đưa vào. Chữ `p_` ở đầu để không lẫn với tên cột.
- `RETURNS bigint` là kiểu của kết quả, ở đây là số nguyên lớn.
- `$$ ... $$` bao quanh phần thân hàm.
- `STABLE` báo cho database biết hàm chỉ đọc, không sửa dữ liệu.

Hàm đọc bảng như trên chạy lại cho từng dòng. Với bốn đơn thì không sao, với một triệu đơn thì nối bảng rồi gom nhóm nhanh hơn nhiều.

## Function viết bằng PL/pgSQL

**PL/pgSQL** là ngôn ngữ lập trình có sẵn trong PostgreSQL. Nó thêm vào SQL những thứ như biến, `IF` và vòng lặp.

Hàm này trừ hàng trong kho, và báo lỗi nếu không đủ:

```sql
CREATE FUNCTION take_stock(p_product_id integer, p_quantity integer) RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  remaining integer;
BEGIN
  UPDATE products SET stock = stock - p_quantity
  WHERE id = p_product_id AND stock >= p_quantity
  RETURNING stock INTO remaining;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sản phẩm % không đủ % cái', p_product_id, p_quantity;
  END IF;

  RETURN remaining;
END;
$$;

SELECT take_stock(6, 2);
```

```text
CREATE FUNCTION
 take_stock
------------
          1
(1 row)
```

- `DECLARE` khai báo biến, `BEGIN ... END` là phần chạy.
- `RETURNING stock INTO remaining` cất số hàng còn lại vào biến.
- `NOT FOUND` đúng khi câu lệnh vừa rồi không đụng tới dòng nào.
- `RAISE EXCEPTION` dừng hàm và báo lỗi. Mỗi dấu `%` được thay bằng một giá trị.

Laptop Gió Pro còn một cái. Lấy thêm hai cái thì bị từ chối:

```sql
SELECT take_stock(6, 2);
```

```text
ERROR:  Sản phẩm 6 không đủ 2 cái
CONTEXT:  PL/pgSQL function take_stock(integer,integer) line 10 at RAISE
```

PostgreSQL còn có **procedure** (thủ tục), gọi bằng `CALL`, không dùng được trong `SELECT` nhưng có thể tự `COMMIT` giữa chừng.

## Trigger

Tạo một trigger gồm hai bước: viết function trả về kiểu `trigger`, rồi gắn nó vào một bảng.

Trong function đó có hai biến đặc biệt:

| Biến | Chứa | Có khi |
|---|---|---|
| `NEW` | Dòng sau khi đổi | `INSERT`, `UPDATE` |
| `OLD` | Dòng trước khi đổi | `UPDATE`, `DELETE` |

Trigger chạy ở một trong hai thời điểm:

- **`BEFORE`**: trước khi ghi. Sửa được `NEW`, nên dùng để chỉnh dữ liệu sắp lưu.
- **`AFTER`**: sau khi ghi. Dùng để ghi thêm vào bảng khác.

### BEFORE: chỉnh dữ liệu trước khi lưu

```sql
CREATE FUNCTION clean_email() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.email := lower(trim(NEW.email));
  RETURN NEW;
END;
$$;

CREATE TRIGGER customers_clean_email
BEFORE INSERT OR UPDATE ON customers
FOR EACH ROW EXECUTE FUNCTION clean_email();

INSERT INTO customers (id, name, city, email)
VALUES (7, 'Khoa', 'Huế', '  KHOA@Example.com ');

SELECT name, email FROM customers WHERE id = 7;
```

```text
CREATE FUNCTION
CREATE TRIGGER
INSERT 0 1
 name |      email
------+------------------
 Khoa | khoa@example.com
(1 row)
```

Email được bỏ khoảng trắng và đổi sang chữ thường. `FOR EACH ROW` nghĩa là chạy một lần cho mỗi dòng. `RETURN NEW` là dòng sẽ được lưu. Trong trigger `BEFORE`, trả về `NULL` thì dòng đó bị bỏ qua, không báo lỗi.

### AFTER: ghi lịch sử giá

Mỗi lần giá sản phẩm đổi, ta muốn giữ lại giá cũ và giá mới:

```sql
CREATE TABLE price_history (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id integer     NOT NULL REFERENCES products (id),
  old_price  integer     NOT NULL,
  new_price  integer     NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION log_price() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO price_history (product_id, old_price, new_price)
  VALUES (NEW.id, OLD.price, NEW.price);
  RETURN NULL;
END;
$$;

CREATE TRIGGER products_log_price
AFTER UPDATE ON products
FOR EACH ROW
WHEN (OLD.price IS DISTINCT FROM NEW.price)
EXECUTE FUNCTION log_price();
```

`WHEN` là điều kiện: chỉ chạy khi giá thật sự khác. Trigger `AFTER` không cần trả về dòng nào, nên ghi `RETURN NULL`.

Giờ giảm giá hai sản phẩm bằng một câu `UPDATE` bình thường:

```sql
UPDATE products SET price = price - 50000 WHERE id IN (8, 9);

SELECT product_id, old_price, new_price FROM price_history ORDER BY product_id;
```

```text
UPDATE 2
 product_id | old_price | new_price
------------+-----------+-----------
          8 |    500000 |    450000
          9 |    250000 |    200000
(2 rows)
```

Câu `UPDATE` không nhắc gì tới `price_history`, nhưng hai dòng đã được ghi. Trigger chạy cùng [transaction](/co-so-du-lieu/transaction-va-acid) với câu lệnh gây ra nó. Trigger báo lỗi thì câu `UPDATE` cũng bị hủy.

## Mặt trái của trigger

- **Khó thấy.** Đọc code ứng dụng chỉ thấy một câu `UPDATE`, không biết nó còn ghi vào bảng khác.
- **Khó tìm lỗi.** Trigger này sửa bảng kia, bảng kia lại có trigger khác. Lỗi hiện ra ở một nơi bạn không hề đụng tới.
- **Làm chậm việc ghi.** Sửa 100.000 dòng thì trigger `FOR EACH ROW` chạy 100.000 lần.

Khi thấy dữ liệu tự đổi mà không rõ vì sao, hãy liệt kê các trigger đang có:

```sql
SELECT tgname AS trigger, tgrelid::regclass AS bang
FROM pg_trigger
WHERE NOT tgisinternal
ORDER BY tgname;
```

```text
        trigger        |   bang
-----------------------+-----------
 customers_clean_email | customers
 products_log_price    | products
(2 rows)
```

Trigger hợp với việc nhỏ và luôn phải đúng dù ai sửa dữ liệu, như ghi lịch sử. Quy trình nghiệp vụ như gửi email hay tính khuyến mãi nên viết trong ứng dụng, nơi dễ đọc và dễ kiểm thử.

Quy tắc đơn giản như "giá không âm" thì dùng [ràng buộc `CHECK`](/co-so-du-lieu/tao-va-sua-bang), không cần trigger.

## Ghi nhớ

- Function do bạn gọi, trigger do database gọi khi dữ liệu đổi.
- `BEFORE` để chỉnh dòng sắp lưu, `AFTER` để ghi thêm nơi khác.
- Trigger chạy ngầm nên dễ bị quên. Dùng ít, giữ ngắn.

## Tự kiểm tra

<details>
<summary>1. Muốn mỗi lần sửa một dòng thì cột `updated_at` tự nhận giờ hiện tại. Dùng `BEFORE` hay `AFTER`?</summary>

`BEFORE UPDATE`, rồi gán `NEW.updated_at := now()`. Tới lúc `AFTER` thì dòng đã được ghi, sửa `NEW` không còn tác dụng.
</details>

<details>
<summary>2. Sửa tồn kho của sản phẩm 8 thì `price_history` có thêm dòng không?</summary>

Không. Điều kiện `WHEN` chỉ cho trigger chạy khi giá cũ khác giá mới, mà câu lệnh này không đổi giá.
</details>

<details>
<summary>3. Trigger ghi lịch sử giá bị lỗi. Giá của sản phẩm có đổi không?</summary>

Không. Trigger nằm cùng transaction với câu `UPDATE`, nên lỗi trong trigger làm cả câu `UPDATE` bị hủy.
</details>
