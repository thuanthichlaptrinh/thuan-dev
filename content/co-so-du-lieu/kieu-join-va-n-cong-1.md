---
title: "Các kiểu join và lỗi N+1"
seoTitle: "Nested loop, hash join, merge join và lỗi N+1 trong SQL"
description: "Ba cách database nối hai bảng, khi nào nó chọn cách nào, và vì sao tự nối bằng nhiều câu truy vấn nhỏ lại chậm."
hint: "nested loop, hash, merge"
group: "performance"
order: 25
stage: 3
---

<!-- du-lieu-lon -->

## Khái niệm

**Kiểu join** là cách database ghép hai bảng khi chạy một câu `JOIN`. Bạn chỉ viết điều kiện nối, còn planner (phần chọn kế hoạch chạy) tự chọn kiểu.

| Kiểu | Cách làm |
|---|---|
| **Nested loop** | Với mỗi dòng bên này, đi tìm dòng khớp ở bên kia |
| **Hash join** | Đưa một bên vào bảng băm trong RAM, rồi tra từng dòng của bên kia |
| **Merge join** | Hai bên cùng xếp theo cột nối, rồi đi song song từ đầu tới cuối |

Đừng nhầm với `INNER JOIN` hay `LEFT JOIN`. Hai thứ đó quyết định **kết quả** có những dòng nào. Kiểu join chỉ là **cách làm**, kết quả vẫn như nhau.

Trước khi bắt đầu, tạo một index để thử và cập nhật thống kê cho các bảng nhỏ:

```sql
CREATE INDEX idx_big_orders_customer ON big_orders (customer_id);
ANALYZE customers, orders, order_items;
```

```text
CREATE INDEX
ANALYZE
```

## Nested loop: lặp từng dòng

**Nested loop** nghĩa là vòng lặp lồng nhau:

1. Lấy một dòng ở bảng ngoài.
2. Tìm các dòng khớp ở bảng trong.
3. Quay lại bước 1 với dòng tiếp theo.

Ví dụ: tìm mọi đơn của những khách đã đặt ba đơn mới nhất.

```sql
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT b.id, b.total
FROM big_orders a JOIN big_orders b ON b.customer_id = a.customer_id
WHERE a.id > 1999997;
```

```text
                                    QUERY PLAN
-----------------------------------------------------------------------------------
 Nested Loop (actual rows=61 loops=1)
   ->  Index Scan using big_orders_pkey on big_orders a (actual rows=3 loops=1)
         Index Cond: (id > 1999997)
   ->  Bitmap Heap Scan on big_orders b (actual rows=20 loops=3)
         Recheck Cond: (customer_id = a.customer_id)
         Heap Blocks: exact=61
         ->  Bitmap Index Scan on idx_big_orders_customer (actual rows=20 loops=3)
               Index Cond: (customer_id = a.customer_id)
 Planning Time: 1.275 ms
 Execution Time: 0.686 ms
(10 rows)
```

Bảng ngoài là `a`, ra 3 dòng. Phần tìm trong `b` có `loops=3`, tức là chạy ba lần.

Cách này rất nhanh khi bảng ngoài có **ít dòng** và bảng trong có **index** ở cột nối. Thiếu index thì mỗi vòng có thể phải đọc cả bảng trong.

## Hash join: tra bảng băm

**Bảng băm** (hash table) là cấu trúc trong RAM cho phép đưa một giá trị vào là lấy ra ngay các dòng có giá trị đó.

1. Đọc một bên, thường là bên nhỏ hơn, đưa hết vào bảng băm.
2. Đọc bên còn lại, mỗi dòng tra bảng băm một lần.

```sql
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT o.id, i.product_id
FROM orders o JOIN order_items i ON i.order_id = o.id;
```

```text
                        QUERY PLAN
-----------------------------------------------------------
 Hash Join (actual rows=17 loops=1)
   Hash Cond: (i.order_id = o.id)
   ->  Seq Scan on order_items i (actual rows=17 loops=1)
   ->  Hash (actual rows=10 loops=1)
         Buckets: 1024  Batches: 1  Memory Usage: 9kB
         ->  Seq Scan on orders o (actual rows=10 loops=1)
 Planning Time: 1.055 ms
 Execution Time: 0.120 ms
(8 rows)
```

`Hash` là bước dựng bảng băm từ 10 đơn hàng. Sau đó 17 dòng của `order_items` lần lượt được tra. Cả hai bảng đều chỉ đọc một lần, `loops=1`.

Cách này hợp khi phải nối **nhiều dòng**, và không cần index. Nó chỉ dùng được với điều kiện bằng (`=`), và cần RAM để chứa bảng băm. Bảng băm lớn quá mức cho phép thì phải ghi bớt ra đĩa, chậm hơn.

## Merge join: đi song song

Hai bên đều đã xếp theo cột nối thì chỉ cần đi từ đầu tới cuối, so hai dòng đang đứng, bên nào nhỏ hơn thì bước tiếp.

```sql
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT c.name, b.id, b.total
FROM customers c JOIN big_orders b ON b.customer_id = c.id;
```

```text
                                        QUERY PLAN
------------------------------------------------------------------------------------------
 Merge Join (actual rows=125 loops=1)
   Merge Cond: (b.customer_id = c.id)
   ->  Index Scan using idx_big_orders_customer on big_orders b (actual rows=126 loops=1)
   ->  Sort (actual rows=6 loops=1)
         Sort Key: c.id
         Sort Method: quicksort  Memory: 25kB
         ->  Seq Scan on customers c (actual rows=6 loops=1)
 Planning Time: 1.354 ms
 Execution Time: 1.113 ms
(9 rows)
```

Bên `big_orders` lấy từ index nên đã có thứ tự. Bên `customers` chỉ có 6 dòng, nên sắp xếp rất nhanh ở bước `Sort`.

Khách chỉ có mã từ 1 đến 6. Đi hết mã 6 là dừng, nên chỉ đọc hơn một trăm dòng trong số 2 triệu.

Cách này hợp khi hai bên đều lớn và **đã có sẵn thứ tự**, thường nhờ index.

## Khi nào database chọn kiểu nào

| Tình huống | Thường chọn |
|---|---|
| Một bên ít dòng, bên kia có index ở cột nối | Nested loop |
| Hai bên nhiều dòng, nối bằng `=` | Hash join |
| Hai bên nhiều dòng, đã xếp theo cột nối | Merge join |

Lấy lại câu ở phần nested loop, đổi ba đơn thành 100.000 đơn:

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (COSTS OFF)
SELECT b.id, b.total
FROM big_orders a JOIN big_orders b ON b.customer_id = a.customer_id
WHERE a.id > 1900000;
```

```text
SET
                       QUERY PLAN
--------------------------------------------------------
 Hash Join
   Hash Cond: (a.customer_id = b.customer_id)
   ->  Index Scan using big_orders_pkey on big_orders a
         Index Cond: (id > 1900000)
   ->  Hash
         ->  Seq Scan on big_orders b
(6 rows)
```

Cùng câu SQL, cùng index, nhưng planner đổi sang hash join. Tìm 100.000 lần trong index tốn hơn là đọc bảng một lần. (Dòng `SET` tắt chạy song song cho dễ đọc.)

Planner chọn dựa trên số dòng **ước lượng**. Ước lượng sai thì dễ chọn sai kiểu. Việc của bạn là giữ thống kê mới bằng `ANALYZE`, và có index ở cột nối.

MySQL dùng nested loop là chính, có thêm hash join từ bản 8.0.18, và không có merge join.

## Lỗi N+1

**N+1** là lỗi chạy một câu để lấy danh sách N dòng, rồi chạy thêm N câu nữa, mỗi dòng một câu.

Ví dụ trang danh sách đơn hàng cần tên khách. Ứng dụng lấy các đơn trước:

```sql
SELECT id, customer_id FROM orders WHERE status = 'paid' ORDER BY id;
```

```text
 id | customer_id
----+-------------
  1 |           1
  2 |           2
  3 |           1
  5 |           4
  6 |           2
  7 |           3
  8 |           1
 10 |           5
(8 rows)
```

Rồi với từng đơn, hỏi tên khách:

```sql
SELECT name FROM customers WHERE id = 1;
SELECT name FROM customers WHERE id = 2;
SELECT name FROM customers WHERE id = 1;
-- thêm 5 câu nữa
```

Tám đơn thành chín câu truy vấn. Một nghìn đơn thành 1.001 câu.

```sequence
app: Ứng dụng
db: Database
app -> db: lấy danh sách đơn
db --> app: 8 đơn
app -> db: tên khách của đơn 1
db --> app: An
app -> db: tên khách của đơn 2
db --> app: Bình
warn app,db: Lặp lại cho tới đơn cuối
caption: Mỗi câu nhỏ đều phải đi một vòng từ ứng dụng tới database rồi về.
```

### Vì sao chậm

Từng câu đều rất nhanh, nên xem `EXPLAIN` từng câu sẽ không thấy gì lạ. Phần tốn là **số lượt đi về**: gửi câu lệnh qua mạng, chờ, nhận kết quả. Giả sử mỗi lượt mất 1 mili giây thì 1.001 câu mất ít nhất 1 giây chỉ để chờ.

Nested loop cũng lặp từng dòng, nhưng lặp ngay trong database nên không tốn lượt đi về nào.

### Cách sửa

Nối bảng trong một câu, để database tự chọn cách ghép:

```sql
SELECT o.id, c.name
FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'paid' ORDER BY o.id;
```

```text
 id | name
----+-------
  1 | An
  2 | Bình
  3 | An
  5 | Dũng
  6 | Bình
  7 | Chi
  8 | An
 10 | Giang
(8 rows)
```

Hoặc gom các mã lại, hỏi một lần. Tổng cộng hai câu, dù danh sách dài bao nhiêu:

```sql
SELECT id, name FROM customers WHERE id IN (1, 2, 3, 4, 5) ORDER BY id;
```

```text
 id | name
----+-------
  1 | An
  2 | Bình
  3 | Chi
  4 | Dũng
  5 | Giang
(5 rows)
```

N+1 thường do vòng lặp trong code, hoặc do ORM, thư viện viết SQL thay bạn, tự sinh ra. Cách nhận ra và sửa trong code có ở bài [ORM và lỗi N+1](/backend/orm-va-n-cong-1).

## Dọn lại

```sql
DROP INDEX idx_big_orders_customer;
```

```text
DROP INDEX
```

## Ghi nhớ

- Nested loop hợp khi một bên ít dòng và bên kia có index.
- Hash join hợp khi nối nhiều dòng bằng điều kiện `=`.
- Merge join hợp khi hai bên đã xếp theo cột nối.
- N+1 chậm vì quá nhiều lượt đi về. Gộp thành một hoặc hai câu.

## Tự kiểm tra

<details>
<summary>1. `EXPLAIN` hiện `Nested Loop`, bước trong là `Seq Scan` có `loops=5000`. Nên làm gì?</summary>

Kiểm tra index ở cột nối của bảng trong. Bước đó đang đọc cả bảng 5.000 lần.
</details>

<details>
<summary>2. Vì sao hash join không cần index?</summary>

Vì nó tự dựng bảng băm từ một bên, rồi dùng bảng đó để tra. Cả hai bảng chỉ cần đọc một lượt.
</details>

<details>
<summary>3. Trang có 50 đơn, mỗi đơn hỏi thêm một câu lấy tên khách. Có bao nhiêu câu truy vấn, và sửa thế nào?</summary>

51 câu. Dùng `JOIN` để còn một câu, hoặc hỏi tên của mọi khách bằng `IN` để còn hai câu.
</details>
