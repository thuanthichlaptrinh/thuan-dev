---
title: "Transaction và ACID"
seoTitle: "Transaction và ACID trong PostgreSQL: BEGIN, COMMIT, ROLLBACK, SAVEPOINT"
description: "Transaction là gì, cách dùng BEGIN, COMMIT, ROLLBACK, bốn tính chất ACID, và chuyện gì xảy ra khi có lỗi ở giữa."
hint: "BEGIN, COMMIT, ROLLBACK, ACID"
group: "concurrency"
order: 26
stage: 4
---

## Khái niệm

**Transaction** (giao dịch) là một nhóm câu lệnh được database coi như một việc duy nhất: hoặc tất cả cùng có hiệu lực, hoặc không câu nào có hiệu lực.

Ví dụ: khách mua một chiếc laptop. Database phải làm ba việc:

1. Trừ tồn kho.
2. Tạo đơn hàng.
3. Thêm sản phẩm vào đơn.

Nếu hỏng sau việc 1, kho đã trừ mà không có đơn nào. Đặt cả ba vào một transaction thì điều đó không xảy ra.

| Lệnh | Làm gì |
|---|---|
| `BEGIN` | Mở transaction |
| `COMMIT` | Kết thúc và giữ lại mọi thay đổi |
| `ROLLBACK` | Kết thúc và bỏ mọi thay đổi |

## COMMIT: giữ lại

```sql
BEGIN;
UPDATE products SET stock = stock - 1 WHERE id = 6;
INSERT INTO orders (id, customer_id, status, ordered_on) VALUES (11, 1, 'paid', '2026-05-01');
INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (11, 6, 1, 25000000);
COMMIT;
```

```text
BEGIN
UPDATE 1
INSERT 0 1
INSERT 0 1
COMMIT
```

Mỗi câu báo xong một dòng. Dòng cuối là `COMMIT`: cả ba thay đổi đã được lưu.

## ROLLBACK: bỏ đi

```sql
BEGIN;
DELETE FROM order_items;
SELECT COUNT(*) AS trong_transaction FROM order_items;
ROLLBACK;
SELECT COUNT(*) AS sau_rollback FROM order_items;
```

```text
BEGIN
DELETE 18
 trong_transaction
-------------------
                 0
(1 row)

ROLLBACK
 sau_rollback
--------------
           18
(1 row)
```

Trong transaction, bảng đã trống. Sau `ROLLBACK`, các dòng còn nguyên.

Vì vậy trước khi sửa hay xóa nhiều dòng bằng tay, hãy gõ `BEGIN` trước. Thấy số dòng không đúng thì `ROLLBACK`.

## Autocommit: khi không gõ BEGIN

Không gõ `BEGIN` thì mỗi câu lệnh tự là một transaction, và được commit ngay khi chạy xong. Cách này gọi là **autocommit** (tự động commit).

Một câu lệnh sửa nhiều dòng vẫn theo quy tắc làm hết hoặc không làm gì:

```sql
UPDATE products SET stock = stock - 5 WHERE category_id = 1;
SELECT id, stock FROM products WHERE category_id = 1 ORDER BY id;
```

```text
ERROR:  new row for relation "products" violates check constraint "products_stock_check"
DETAIL:  Failing row contains (4, 1, Điện thoại Nắng, 3000000, -5).
 id | stock
----+-------
  1 |    20
  2 |    12
  3 |    30
  4 |     0
(4 rows)
```

Sản phẩm 4 đã hết hàng, trừ tiếp thì vi phạm ràng buộc `stock >= 0`. Câu lệnh bị hủy, nên ba sản phẩm còn lại cũng không bị trừ.

## Lỗi ở giữa transaction

Khi một câu trong transaction bị lỗi, PostgreSQL từ chối mọi câu sau đó, cho tới khi transaction kết thúc.

```sql
BEGIN;
UPDATE products SET stock = stock - 1 WHERE id = 1;
UPDATE products SET stock = stock - 1 WHERE id = 4;
SELECT stock FROM products WHERE id = 1;
COMMIT;
```

```text
BEGIN
UPDATE 1
ERROR:  new row for relation "products" violates check constraint "products_stock_check"
DETAIL:  Failing row contains (4, 1, Điện thoại Nắng, 3000000, -1).
ERROR:  current transaction is aborted, commands ignored until end of transaction block
ROLLBACK
```

- Câu `SELECT` không sai, nhưng vẫn bị từ chối vì transaction đã hỏng.
- Gõ `COMMIT`, database trả lời `ROLLBACK`: không có gì được lưu, kể cả câu `UPDATE` đầu tiên.

Gặp dòng `current transaction is aborted` thì gõ `ROLLBACK`, rồi tìm lỗi **đầu tiên** ở phía trên. Đó mới là nguyên nhân.

MySQL khác chỗ này: phần lớn lỗi chỉ hủy câu bị lỗi, transaction vẫn đi tiếp.

## SAVEPOINT: điểm lưu ở giữa

**Savepoint** là một điểm đánh dấu trong transaction. Bạn có thể quay về điểm đó mà không mất những việc làm trước nó.

```sql
BEGIN;
UPDATE products SET stock = stock - 1 WHERE id = 1;
SAVEPOINT truoc_san_pham_4;
UPDATE products SET stock = stock - 1 WHERE id = 4;
ROLLBACK TO SAVEPOINT truoc_san_pham_4;
COMMIT;
SELECT id, stock FROM products WHERE id IN (1, 4) ORDER BY id;
```

```text
BEGIN
UPDATE 1
SAVEPOINT
ERROR:  new row for relation "products" violates check constraint "products_stock_check"
DETAIL:  Failing row contains (4, 1, Điện thoại Nắng, 3000000, -1).
ROLLBACK
COMMIT
 id | stock
----+-------
  1 |    19
  4 |     0
(2 rows)
```

Lỗi ở sản phẩm 4 được bỏ qua, còn sản phẩm 1 vẫn bị trừ một cái.

## ACID

**ACID** là bốn tính chất mà một transaction phải có, ghép từ bốn chữ cái đầu.

### A: Atomicity (tính nguyên tử)

Làm hết hoặc không làm gì. Ở phần trên, một câu lỗi làm cả transaction bị bỏ.

### C: Consistency (tính nhất quán)

Dữ liệu đúng các quy tắc trước transaction thì sau transaction vẫn đúng. Tồn kho âm, hay đơn hàng của một khách không có thật, đều bị từ chối.

Database chỉ kiểm tra những quy tắc bạn đã khai báo, như `CHECK` và khóa ngoại. Quy tắc nào không khai báo thì code của bạn phải tự lo.

### I: Isolation (tính cô lập)

Các transaction chạy cùng lúc không thấy việc làm dở của nhau. Ví dụ với sản phẩm 1, đang còn 19 cái:

| Bước | Cửa sổ A | Cửa sổ B |
|---|---|---|
| 1 | `BEGIN`, sửa `stock` thành 5 | |
| 2 | | Đọc `stock`: 19 |
| 3 | `COMMIT` | |
| 4 | | Đọc `stock`: 5 |

Cô lập có nhiều mức, xem bài [Các mức cô lập](/co-so-du-lieu/muc-co-lap).

### D: Durability (tính bền vững)

Database đã trả lời `COMMIT` thì thay đổi không mất, kể cả khi máy mất điện ngay sau đó. Cách làm được điều này có ở bài [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal).

## Ghi nhớ

- `BEGIN` mở, `COMMIT` giữ lại, `ROLLBACK` bỏ đi.
- Không gõ `BEGIN` thì mỗi câu lệnh là một transaction riêng.
- Trong PostgreSQL, một câu lỗi làm hỏng cả transaction, trừ khi quay về savepoint.
- Giữ transaction ngắn. Đừng mở `BEGIN` rồi bỏ đó.

## Tự kiểm tra

<details>
<summary>1. Bạn gõ `BEGIN`, sửa vài dòng, rồi mất kết nối trước khi `COMMIT`. Dữ liệu ra sao?</summary>

Như chưa sửa gì. Transaction chưa commit thì database bỏ hết thay đổi của nó.
</details>

<details>
<summary>2. Vì sao gõ `COMMIT` mà PostgreSQL trả lời `ROLLBACK`?</summary>

Vì trong transaction đã có một câu bị lỗi. Transaction hỏng không thể lưu, nên lệnh kết thúc nào cũng bỏ hết thay đổi.
</details>

<details>
<summary>3. Quy tắc "mỗi khách chỉ có một đơn đang chờ" không được khai báo trong database. Chữ C có giữ giúp quy tắc này không?</summary>

Không. Database chỉ giữ các ràng buộc nó biết. Bạn phải khai báo quy tắc trong database, hoặc tự kiểm tra trong code.
</details>
