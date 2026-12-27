---
title: "Index và B-tree"
seoTitle: "Index và B-tree trong PostgreSQL: cách hoạt động, khi nào có ích"
description: "Index giúp database tìm dòng mà không đọc cả bảng. Xem cấu trúc B-tree, đo trước và sau khi tạo, và những lúc index không giúp gì."
hint: "CREATE INDEX, gốc, lá"
group: "performance"
order: 22
stage: 3
---

<!-- du-lieu-lon -->

## Khái niệm

**Index** là một cấu trúc dữ liệu riêng, nằm cạnh bảng, ghi lại "giá trị này nằm ở dòng nào". Database dùng nó để tới thẳng dòng cần tìm.

Mỗi mục trong index gồm hai phần:

- **Giá trị** của cột được đánh index, ví dụ `customer_id` là 42.
- **Địa chỉ** của dòng trong bảng, chính là `ctid` ở bài [Dữ liệu nằm trên đĩa thế nào](/co-so-du-lieu/luu-tren-dia).

Các mục được **xếp theo thứ tự giá trị**. Bảng thì không xếp, index thì có. Nhờ vậy mới tìm nhanh được.

## B-tree: cây nhiều nhánh

**B-tree** là loại index mặc định của PostgreSQL. Nó xếp các page thành một cái cây có ba loại:

| Page | Chứa gì |
|---|---|
| **Gốc** (root) | Các khoảng giá trị, mỗi khoảng trỏ tới một nhánh |
| **Nhánh** (branch) | Các khoảng nhỏ hơn, mỗi khoảng trỏ tới một lá |
| **Lá** (leaf) | Giá trị và địa chỉ của dòng trong bảng |

Đường đi khi tìm khách 42:

```flow
root*: Gốc (storage) @ 1,0 | 1 - 100.000
b1*: Nhánh A (storage) @ 0,1 | 1 - 30.000
b2: Nhánh B (storage) @ 1,1 | tới 60.000
b3: Nhánh C (storage) @ 2,1 | tới 100.000
l1*: Lá (storage) @ 0,2 | khách 1 - 50
heap: Bảng (database) @ 1,2 | 19 dòng
root -> b1
root -> b2
root -> b3
b1 -> l1
l1 -> heap
caption: Đi theo các ô được tô màu, mỗi tầng chỉ đọc một page. Các khoảng số chỉ là ví dụ.
```

1. Đọc gốc, biết 42 thuộc nhánh A.
2. Đọc nhánh A, biết 42 thuộc lá đầu tiên.
3. Đọc lá, lấy ra địa chỉ của các dòng có `customer_id = 42`.
4. Sang bảng, đọc đúng các page chứa những dòng đó.

Mỗi page trỏ được tới hàng trăm page khác, nên cây rất thấp. Bảng 2 triệu dòng chỉ cần ba tầng.

Các lá còn nối với nhau theo thứ tự. Nên B-tree tìm được cả một khoảng như `BETWEEN 10 AND 20`, và giúp được `ORDER BY`.

## Đo trước khi có index

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT * FROM big_orders WHERE customer_id = 42;
```

```text
SET
                   QUERY PLAN
-------------------------------------------------
 Seq Scan on big_orders (actual rows=19 loops=1)
   Filter: (customer_id = 42)
   Rows Removed by Filter: 1999981
   Buffers: shared hit=11799 read=2907
 Planning:
   Buffers: shared hit=68 read=1
 Planning Time: 1.244 ms
 Execution Time: 203.879 ms
(8 rows)
```

`Seq Scan` là đọc cả bảng: 14.706 page để lấy ra 19 dòng.

## Tạo index rồi đo lại

```sql
CREATE INDEX idx_big_orders_customer ON big_orders (customer_id);
```

```text
CREATE INDEX
```

Sau `ON` là tên bảng, trong ngoặc là cột. Tên index do bạn đặt, nên cho biết bảng và cột.

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT * FROM big_orders WHERE customer_id = 42;
```

```text
                                 QUERY PLAN
-----------------------------------------------------------------------------
 Bitmap Heap Scan on big_orders (actual rows=19 loops=1)
   Recheck Cond: (customer_id = 42)
   Heap Blocks: exact=19
   Buffers: shared hit=15 read=7
   ->  Bitmap Index Scan on idx_big_orders_customer (actual rows=19 loops=1)
         Index Cond: (customer_id = 42)
         Buffers: shared read=3
 Planning:
   Buffers: shared hit=84 read=1 dirtied=2
 Planning Time: 0.726 ms
 Execution Time: 0.327 ms
(11 rows)
```

Đọc từ dòng thụt vào sâu nhất:

- `Bitmap Index Scan`: đi trong index, đọc 3 page. Đó là ba tầng của cây.
- `Bitmap Heap Scan`: sang bảng lấy dòng. 19 đơn nằm ở 19 page khác nhau.

Tổng cộng 22 page thay cho 14.706. Thời gian trên máy bạn sẽ khác, nhưng tỉ lệ này thì tương tự.

"Bitmap" nghĩa là database gom hết địa chỉ trước, rồi đọc bảng theo thứ tự page. Bài [Đọc EXPLAIN ANALYZE](/co-so-du-lieu/doc-explain) nói kỹ hơn.

## Khóa chính có index sẵn

PostgreSQL tự tạo index cho `PRIMARY KEY` và `UNIQUE`, vì cần tra nhanh xem giá trị đã có chưa. Liệt kê index của bảng:

```sql
SELECT indexdef FROM pg_indexes WHERE tablename = 'big_orders' ORDER BY indexname;
```

```text
                                      indexdef
-------------------------------------------------------------------------------------
 CREATE UNIQUE INDEX big_orders_pkey ON public.big_orders USING btree (id)
 CREATE INDEX idx_big_orders_customer ON public.big_orders USING btree (customer_id)
(2 rows)
```

Dòng đầu là index của khóa chính, dòng sau là index vừa tạo. Vì vậy tìm theo `id` đã nhanh sẵn.

PostgreSQL **không** tự tạo index cho khóa ngoại. Cột khóa ngoại hay dùng để tìm hoặc để `JOIN` thì bạn phải tự thêm.

## Khi index không giúp gì

### Lấy phần lớn bảng

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT * FROM big_orders WHERE customer_id > 10;
```

```text
SET
                      QUERY PLAN
------------------------------------------------------
 Seq Scan on big_orders (actual rows=1999808 loops=1)
   Filter: (customer_id > 10)
   Rows Removed by Filter: 192
 Planning Time: 0.710 ms
 Execution Time: 211.711 ms
(5 rows)
```

Index vẫn còn đó, nhưng database chọn `Seq Scan`. Gần như dòng nào cũng khớp, nên đằng nào cũng phải đọc cả bảng. Đi qua index chỉ thêm việc.

Bảng nhỏ vài page cũng vậy, đọc hết là nhanh nhất.

### Bọc cột trong hàm hoặc phép tính

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT * FROM big_orders WHERE customer_id + 1 = 43;
```

```text
SET
                   QUERY PLAN
-------------------------------------------------
 Seq Scan on big_orders (actual rows=19 loops=1)
   Filter: ((customer_id + 1) = 43)
   Rows Removed by Filter: 1999981
 Planning Time: 0.899 ms
 Execution Time: 195.699 ms
(5 rows)
```

Index xếp theo `customer_id`, không xếp theo `customer_id + 1`. Database không tự giải phép tính này, nên phải tính cho từng dòng.

Cách sửa: để cột đứng một mình, viết lại thành `customer_id = 42`.

Nếu không tránh được hàm, hãy tạo index trên chính biểu thức đó. Ví dụ tìm email không phân biệt chữ hoa thường:

```sql
CREATE INDEX idx_customers_lower_email ON customers (lower(email));
```

```text
CREATE INDEX
```

Index này phục vụ điều kiện `WHERE lower(email) = 'an@example.com'`.

## Cái giá của index

- **Tốn chỗ.** Index là dữ liệu thật trên đĩa.
- **Ghi chậm hơn.** Thêm một dòng vào bảng thì phải thêm một mục vào mỗi index.
- **Tạo index chặn việc ghi.** `CREATE INDEX` không cho ai sửa bảng tới khi xong. Trên hệ thống đang chạy, dùng `CREATE INDEX CONCURRENTLY`: chậm hơn nhưng không chặn.

Vì vậy chỉ tạo index cho những truy vấn thật sự có. Bài [Database và index](/system-design/database-va-index) nói thêm về cách chọn.

## Dọn lại

Bài sau bắt đầu từ bảng chỉ có index của khóa chính, nên hãy xóa hai index vừa tạo:

```sql
DROP INDEX idx_big_orders_customer, idx_customers_lower_email;
```

```text
DROP INDEX
```

## Ghi nhớ

- Index lưu giá trị đã xếp thứ tự, kèm địa chỉ của dòng.
- B-tree đi từ gốc tới lá, mỗi tầng một page, rồi mới sang bảng.
- Index có ích khi câu truy vấn chỉ lấy một phần nhỏ của bảng.
- Để cột đứng một mình trong điều kiện thì index mới dùng được.

## Tự kiểm tra

<details>
<summary>1. Vì sao tìm trong index chỉ mất ba page dù bảng có 2 triệu dòng?</summary>

Vì index đã xếp thứ tự và chia thành cây. Mỗi tầng cho biết phải đi tiếp vào page nào, nên mỗi tầng chỉ đọc một page.
</details>

<details>
<summary>2. Cột `status` có index. `WHERE status = 'paid'` khớp 90% bảng. Database có dùng index không?</summary>

Thường là không. Gần như page nào của bảng cũng có dòng khớp, nên đọc thẳng cả bảng rẻ hơn.
</details>

<details>
<summary>3. Có index trên `price`. Vì sao `WHERE price * 2 > 1000000` không dùng được nó?</summary>

Vì index xếp theo `price`, không xếp theo `price * 2`. Viết lại thành `WHERE price > 500000` thì index mới có thể dùng.
</details>
