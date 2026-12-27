---
title: "Lock và deadlock"
seoTitle: "Lock và deadlock trong PostgreSQL: SELECT FOR UPDATE, cách tránh deadlock"
description: "Khóa dòng là gì, khi nào dùng SELECT FOR UPDATE, deadlock xảy ra thế nào và cách tránh, kèm bài tự tái hiện bằng hai cửa sổ psql."
hint: "FOR UPDATE, chờ khóa, deadlock"
group: "concurrency"
order: 28
stage: 4
---

## Khái niệm

**Lock** (khóa) là dấu "đang có người dùng" mà một transaction đặt lên dữ liệu, để transaction khác phải chờ trước khi sửa dữ liệu đó.

Bài này nói về **khóa dòng** (row lock): khóa đặt trên từng dòng. Hai người sửa hai dòng khác nhau thì không ai phải chờ ai.

Ba điều cần biết:

- `UPDATE` và `DELETE` tự khóa những dòng chúng sửa.
- Khóa được giữ tới khi transaction `COMMIT` hoặc `ROLLBACK`, không nhả sớm hơn.
- `SELECT` thường không khóa dòng và không phải chờ khóa dòng.

## Chờ khóa

```sequence
a: Cửa sổ A
db: Database
b: Cửa sổ B
a -> db: BEGIN, sửa sản phẩm 1
note a,db: A giữ khóa dòng 1
b -> db: sửa sản phẩm 1
warn b: Đứng chờ
a -> db: COMMIT
db --> b: UPDATE 1
caption: B chỉ chạy tiếp khi A kết thúc transaction.
```

Trong lúc chờ, cửa sổ B không báo gì, chỉ im lặng. Mặc định PostgreSQL cho chờ mãi. Muốn có giới hạn thì đặt **`lock_timeout`**:

```sql skip
SET lock_timeout = '2s';
UPDATE products SET stock = 2 WHERE id = 1;
```

```text
SET
ERROR:  canceling statement due to lock timeout
CONTEXT:  while updating tuple (0,1) in relation "products"
```

Sau hai giây không lấy được khóa, câu lệnh bị hủy.

## SELECT FOR UPDATE: đọc và khóa luôn

Bài trước có hiện tượng **lost update**: hai bên cùng đọc số 3, cùng ghi số 2. Lỗi nằm ở chỗ lúc đọc chưa có khóa.

`SELECT ... FOR UPDATE` đọc dòng và khóa nó ngay, như thể sắp sửa nó:

```sql
BEGIN;
SELECT stock FROM products WHERE id = 6 FOR UPDATE;
UPDATE products SET stock = 2 WHERE id = 6;
COMMIT;
```

```text
BEGIN
 stock
-------
     3
(1 row)

UPDATE 1
COMMIT
```

Ai cũng đọc bằng `FOR UPDATE` thì người thứ hai phải chờ người thứ nhất commit, rồi đọc được số mới. Người dùng `SELECT` thường vẫn đọc được, không bị chặn.

Nếu phép tính đơn giản thì không cần đọc trước. Viết phép tính ngay trong câu `UPDATE`:

```sql
UPDATE products SET stock = stock - 1 WHERE id = 6 AND stock >= 1;
```

```text
UPDATE 1
```

Câu này tự khóa dòng rồi trừ từ số mới nhất. Nếu nó báo `UPDATE 0` thì đã hết hàng.

| Cách | Dùng khi |
|---|---|
| `SET stock = stock - 1` | Tính được ngay trong SQL |
| `FOR UPDATE` | Phải đọc ra, xử lý trong code rồi mới ghi |

## Deadlock

**Deadlock** (khóa chéo) là khi hai transaction chờ lẫn nhau, nên không bên nào đi tiếp được.

```sequence
a: Cửa sổ A
db: Database
b: Cửa sổ B
a -> db: sửa sản phẩm 1
b -> db: sửa sản phẩm 2
a -> db: sửa sản phẩm 2, chờ B
b -> db: sửa sản phẩm 1, chờ A
warn db: Hai bên chờ nhau
db --> b: lỗi deadlock detected
db --> a: UPDATE 1
caption: PostgreSQL hủy một transaction để transaction kia chạy tiếp.
```

Khi một câu phải chờ khóa quá một giây (`deadlock_timeout`), PostgreSQL đi kiểm tra xem có vòng chờ không. Có thì nó hủy một transaction. Đừng đoán trước bên nào bị hủy.

### Cách tránh

- **Khóa theo cùng thứ tự.** Mọi nơi đều sửa sản phẩm có `id` nhỏ trước. Người đến sau chờ ngay ở dòng đầu tiên, nên không thành vòng.
- **Giữ transaction ngắn.** Đừng gọi API bên ngoài hay chờ người dùng bấm nút khi đang giữ khóa.
- **Sẵn sàng chạy lại.** Bên bị hủy chạy lại cả transaction từ đầu, thường là thành công.

## Thực hành

Mở hai cửa sổ terminal, đều gõ `psql cua_hang`. Gọi là A và B. Nạp lại `cua-hang.sql` để số liệu giống bên dưới.

### 1. Tái hiện lost update

Laptop Gió Pro (sản phẩm 6) còn 3 cái. A và B mỗi bên bán một cái. Gõ đúng thứ tự:

| Bước | Cửa sổ | Gõ | Kết quả |
|---|---|---|---|
| 1 | A | `BEGIN;` `SELECT stock FROM products WHERE id = 6;` | 3 |
| 2 | B | `BEGIN;` `SELECT stock FROM products WHERE id = 6;` | 3 |
| 3 | A | `UPDATE products SET stock = 2 WHERE id = 6;` `COMMIT;` | `COMMIT` |
| 4 | B | `UPDATE products SET stock = 2 WHERE id = 6;` `COMMIT;` | `COMMIT` |

Đọc lại `stock`: còn 2. Bán hai cái mà chỉ trừ một, không có lỗi nào được báo.

### 2. Sửa lost update

Đưa về 3 bằng `UPDATE products SET stock = 3 WHERE id = 6;`, rồi làm lại với `FOR UPDATE`:

| Bước | Cửa sổ | Gõ | Kết quả |
|---|---|---|---|
| 1 | A | `BEGIN;` `SELECT stock FROM products WHERE id = 6 FOR UPDATE;` | 3 |
| 2 | B | `BEGIN;` `SELECT stock FROM products WHERE id = 6 FOR UPDATE;` | Đứng chờ |
| 3 | A | `UPDATE products SET stock = 2 WHERE id = 6;` `COMMIT;` | B hiện ra 2 |
| 4 | B | `UPDATE products SET stock = 1 WHERE id = 6;` `COMMIT;` | `COMMIT` |

Lần này B đọc được 2 nên ghi 1. Đọc lại `stock`: còn 1, đúng.

### 3. Tái hiện deadlock

Sản phẩm 1 còn 20, sản phẩm 2 còn 12.

| Bước | Cửa sổ | Gõ | Kết quả |
|---|---|---|---|
| 1 | A | `BEGIN;` `UPDATE products SET stock = stock - 1 WHERE id = 1;` | `UPDATE 1` |
| 2 | B | `BEGIN;` `UPDATE products SET stock = stock - 1 WHERE id = 2;` | `UPDATE 1` |
| 3 | A | `UPDATE products SET stock = stock - 1 WHERE id = 2;` | Đứng chờ |
| 4 | B | `UPDATE products SET stock = stock - 1 WHERE id = 1;` | Lỗi sau một giây |

Cửa sổ B hiện ra (các con số tiến trình ở máy bạn sẽ khác):

```text
ERROR:  deadlock detected
DETAIL:  Process 91879 waits for ShareLock on transaction 1532; blocked by process 91873.
Process 91873 waits for ShareLock on transaction 1533; blocked by process 91879.
HINT:  See server log for query details.
CONTEXT:  while updating tuple (0,1) in relation "products"
```

Cùng lúc đó A hết chờ và báo `UPDATE 1`. Gõ `COMMIT;` ở A và `ROLLBACK;` ở B. Chỉ phần của A được lưu: sản phẩm 1 còn 19, sản phẩm 2 còn 11.

### 4. Sửa deadlock

Cả hai cùng sửa sản phẩm 1 trước, sản phẩm 2 sau:

| Bước | Cửa sổ | Gõ | Kết quả |
|---|---|---|---|
| 1 | A | `BEGIN;` rồi trừ sản phẩm 1 | `UPDATE 1` |
| 2 | B | `BEGIN;` rồi trừ sản phẩm 1 | Đứng chờ |
| 3 | A | Trừ sản phẩm 2, `COMMIT;` | B hết chờ |
| 4 | B | Trừ sản phẩm 2, `COMMIT;` | `COMMIT` |

```sql skip
SELECT id, stock FROM products WHERE id IN (1, 2) ORDER BY id;
```

```text
 id | stock
----+-------
  1 |    17
  2 |     9
(2 rows)
```

Từ 19 và 11, mỗi sản phẩm bị trừ hai lần. B phải chờ, nhưng không ai bị hủy.

## Ghi nhớ

- `UPDATE` khóa dòng tới khi transaction kết thúc. `SELECT` thường không bị khóa dòng chặn.
- Đọc ra để tính rồi ghi lại thì đọc bằng `FOR UPDATE`.
- Khóa nhiều dòng thì luôn theo cùng một thứ tự.

Muốn xem thêm các cách xử lý trong ứng dụng, đọc [Transaction và lock](/system-design/transaction-va-lock).

## Tự kiểm tra

<details>
<summary>1. A đang sửa một dòng, chưa commit. B dùng `SELECT` thường đọc dòng đó thì sao?</summary>

B đọc được ngay, và thấy giá trị cũ. `SELECT` thường không chờ khóa dòng.
</details>

<details>
<summary>2. Một câu `UPDATE` đơn giản bỗng đứng im mãi. Nguyên nhân hay gặp là gì?</summary>

Có transaction khác đang giữ khóa dòng đó mà chưa kết thúc, ví dụ một cửa sổ `psql` đã gõ `BEGIN` rồi bỏ quên.
</details>

<details>
<summary>3. Đơn hàng gồm sản phẩm 8, 3 và 5. Nên trừ kho theo thứ tự nào?</summary>

Theo thứ tự `id`: 3, 5, 8, và mọi đơn hàng khác cũng làm vậy. Hai đơn có chung sản phẩm sẽ chờ nhau theo một chiều, không thành vòng.
</details>
