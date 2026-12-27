---
title: "Composite, covering, partial index"
seoTitle: "Composite, covering và partial index trong PostgreSQL"
description: "Index nhiều cột và thứ tự cột, index chứa sẵn cột cần lấy, index chỉ cho một phần bảng, và cái giá của index khi ghi."
hint: "thứ tự cột, INCLUDE, WHERE"
group: "performance"
order: 23
stage: 3
---

<!-- du-lieu-lon -->

## Khái niệm

Ba kiểu index dưới đây đều là B-tree, khác nhau ở chỗ chứa gì:

| Kiểu | Là gì | Dùng khi |
|---|---|---|
| **Composite** | Index trên nhiều cột | Hay lọc theo nhiều cột cùng lúc |
| **Covering** | Index chứa đủ mọi cột mà câu truy vấn cần | Muốn khỏi phải đọc bảng |
| **Partial** | Index chỉ cho những dòng thỏa một điều kiện | Chỉ quan tâm một phần nhỏ của bảng |

Các số đo trong bài lấy trên một máy, máy bạn sẽ khác. Hãy để ý tỉ lệ giữa trước và sau.

## Composite index: index nhiều cột

**Composite index** xếp các mục theo cột đầu tiên. Những mục trùng cột đầu thì xếp tiếp theo cột thứ hai. Danh bạ xếp theo họ rồi tới tên cũng theo cách này.

```sql
CREATE INDEX idx_customer_created ON big_orders (customer_id, created_at);
```

```text
CREATE INDEX
```

Ví dụ một đoạn của index:

| customer_id | created_at |
|---|---|
| 41 | 2025-08-02 |
| 42 | 2024-01-15 |
| 42 | 2024-03-09 |
| 42 | 2025-10-30 |
| 43 | 2024-02-01 |

Các đơn của khách 42 nằm liền nhau, và đã xếp theo thời gian. Vì vậy câu "5 đơn mới nhất của khách 42" chỉ cần đọc một đoạn ngắn:

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT id, total, created_at FROM big_orders
WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 5;
```

```text
                                         QUERY PLAN
--------------------------------------------------------------------------------------------
 Limit (actual rows=5 loops=1)
   Buffers: shared hit=5 read=3
   ->  Index Scan Backward using idx_customer_created on big_orders (actual rows=5 loops=1)
         Index Cond: (customer_id = 42)
         Buffers: shared hit=5 read=3
 Planning:
   Buffers: shared hit=99 read=4
 Planning Time: 1.995 ms
 Execution Time: 0.158 ms
(9 rows)
```

`Index Scan Backward` là đọc index từ cuối lên, nên gặp đơn mới nhất trước. Lấy đủ 5 dòng thì dừng, và không cần bước sắp xếp nào.

### Thứ tự cột quyết định

Cũng index đó, nhưng chỉ lọc theo `created_at`:

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT * FROM big_orders WHERE created_at >= '2025-11-25';
```

```text
SET
                                  QUERY PLAN
------------------------------------------------------------------------------
 Seq Scan on big_orders (actual rows=1281 loops=1)
   Filter: (created_at >= '2025-11-25 00:00:00+07'::timestamp with time zone)
   Rows Removed by Filter: 1998719
   Buffers: shared hit=11883 read=2823
 Planning:
   Buffers: shared hit=96
 Planning Time: 0.618 ms
 Execution Time: 216.000 ms
(8 rows)
```

Database đọc cả bảng. Các đơn cùng một ngày nằm rải ở khắp index, mỗi khách một chỗ. Giống như tìm mọi người tên An trong danh bạ xếp theo họ.

Hai quy tắc khi chọn thứ tự:

1. Cột đứng đầu phải là cột luôn có trong điều kiện.
2. Cột so sánh bằng (`=`) đứng trước, cột so sánh khoảng (`>`, `<`, `BETWEEN`) hoặc dùng để sắp xếp đứng sau.

Index `(customer_id, created_at)` cũng dùng được cho câu chỉ lọc `customer_id`. Có nó rồi thì thường không cần thêm index riêng trên `customer_id`.

PostgreSQL 18 có thêm skip scan, dùng được index cả khi thiếu cột đầu, nhưng chủ yếu có lợi khi cột đầu có ít giá trị khác nhau.

## Covering index: khỏi phải đọc bảng

Bình thường, database tìm trong index rồi sang bảng lấy các cột còn thiếu. Nếu index đã có đủ cột thì bước sang bảng bỏ được. Cách đọc này gọi là **index only scan**.

Tính tổng tiền các đơn của khách 1 đến 1000, khi index chưa có cột `total`:

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT SUM(total) FROM big_orders WHERE customer_id BETWEEN 1 AND 1000;
```

```text
                                    QUERY PLAN
-----------------------------------------------------------------------------------
 Aggregate (actual rows=1 loops=1)
   Buffers: shared hit=8896 read=2109 written=981
   ->  Bitmap Heap Scan on big_orders (actual rows=19928 loops=1)
         Recheck Cond: ((customer_id >= 1) AND (customer_id <= 1000))
         Heap Blocks: exact=10926
         Buffers: shared hit=8896 read=2109 written=981
         ->  Bitmap Index Scan on idx_customer_created (actual rows=19928 loops=1)
               Index Cond: ((customer_id >= 1) AND (customer_id <= 1000))
               Buffers: shared hit=4 read=75
 Planning:
   Buffers: shared hit=101 read=2
 Planning Time: 0.757 ms
 Execution Time: 76.490 ms
(13 rows)
```

Gần như toàn bộ số page là của bảng, chỉ để lấy cột `total`. Thêm cột đó vào index bằng `INCLUDE`:

```sql
CREATE INDEX idx_customer_total ON big_orders (customer_id) INCLUDE (total);
```

```text
CREATE INDEX
```

`INCLUDE` cất thêm `total` ở lá, chỉ để lấy ra. Index vẫn xếp theo `customer_id`.

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT SUM(total) FROM big_orders WHERE customer_id BETWEEN 1 AND 1000;
```

```text
                                        QUERY PLAN
------------------------------------------------------------------------------------------
 Aggregate (actual rows=1 loops=1)
   Buffers: shared hit=4 read=54
   ->  Index Only Scan using idx_customer_total on big_orders (actual rows=19928 loops=1)
         Index Cond: ((customer_id >= 1) AND (customer_id <= 1000))
         Heap Fetches: 0
         Buffers: shared hit=4 read=54
 Planning:
   Buffers: shared hit=114 read=4
 Planning Time: 0.937 ms
 Execution Time: 2.981 ms
(10 rows)
```

Từ khoảng 11.000 page xuống còn 58.

`Heap Fetches: 0` nghĩa là không phải sang bảng lần nào. Để biết một page của bảng có cần xem lại hay không, PostgreSQL dựa vào **visibility map**, một file nhỏ đánh dấu những page mà ai cũng thấy được mọi dòng; `VACUUM`, lệnh dọn dẹp bảng, cập nhật file này.

Đừng `INCLUDE` cả chục cột. Index càng rộng càng tốn chỗ, và `SELECT *` thì vẫn phải đọc bảng.

## Partial index: chỉ một phần bảng

Đơn `pending` chỉ chiếm khoảng 2% bảng, nhưng màn hình xử lý đơn hỏi tới liên tục. **Partial index** có thêm `WHERE`, nên chỉ chứa những dòng này:

```sql
CREATE INDEX idx_pending ON big_orders (created_at) WHERE status = 'pending';
```

```text
CREATE INDEX
```

Lấy 20 đơn chờ lâu nhất:

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT id, customer_id, created_at FROM big_orders
WHERE status = 'pending' ORDER BY created_at LIMIT 20;
```

```text
                                QUERY PLAN
---------------------------------------------------------------------------
 Limit (actual rows=20 loops=1)
   Buffers: shared hit=8 read=2
   ->  Index Scan using idx_pending on big_orders (actual rows=20 loops=1)
         Buffers: shared hit=8 read=2
 Planning:
   Buffers: shared hit=134 read=1
 Planning Time: 1.111 ms
 Execution Time: 0.118 ms
(8 rows)
```

So dung lượng các index của bảng:

```sql
SELECT indexrelname AS ten,
       pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong
FROM pg_stat_user_indexes
WHERE relname = 'big_orders' ORDER BY indexrelname;
```

```text
         ten          | dung_luong
----------------------+------------
 big_orders_pkey      | 43 MB
 idx_customer_created | 60 MB
 idx_customer_total   | 43 MB
 idx_pending          | 896 kB
(4 rows)
```

`idx_pending` chưa tới 1 MB. Thêm hay sửa một đơn đã thanh toán cũng không phải cập nhật nó.

Điều kiện: câu truy vấn phải có `status = 'pending'`. Hỏi `status = 'paid'` thì index này không giúp được. MySQL không có partial index.

## Chi phí khi ghi

Mỗi dòng thêm vào bảng kéo theo một mục mới ở từng index. Đo thử bằng một bảng tạm, chưa có index nào:

```sql
CREATE TABLE ghi_thu (LIKE big_orders);
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
INSERT INTO ghi_thu SELECT * FROM big_orders WHERE id <= 200000;
```

```text
CREATE TABLE
                                    QUERY PLAN
-----------------------------------------------------------------------------------
 Insert on ghi_thu (actual rows=0 loops=1)
   ->  Index Scan using big_orders_pkey on big_orders (actual rows=200000 loops=1)
         Index Cond: (id <= 200000)
 Planning Time: 0.669 ms
 Execution Time: 381.424 ms
(5 rows)
```

Làm lại với ba index:

```sql
TRUNCATE ghi_thu;
CREATE INDEX ON ghi_thu (customer_id);
CREATE INDEX ON ghi_thu (created_at);
CREATE INDEX ON ghi_thu (total);
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
INSERT INTO ghi_thu SELECT * FROM big_orders WHERE id <= 200000;
```

```text
TRUNCATE TABLE
CREATE INDEX
CREATE INDEX
CREATE INDEX
                                    QUERY PLAN
-----------------------------------------------------------------------------------
 Insert on ghi_thu (actual rows=0 loops=1)
   ->  Index Scan using big_orders_pkey on big_orders (actual rows=200000 loops=1)
         Index Cond: (id <= 200000)
 Planning Time: 0.600 ms
 Execution Time: 1660.814 ms
(5 rows)
```

Cùng 200.000 dòng, có ba index thì chậm hơn khoảng 4 lần trên máy này.

## Tìm index không dùng

PostgreSQL đếm số lần mỗi index được dùng, ở cột `idx_scan`. Tạo một index không ai cần rồi tìm nó:

```sql
CREATE INDEX idx_total ON big_orders (total);
SELECT indexrelname AS ten,
       pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong
FROM pg_stat_user_indexes
WHERE relname = 'big_orders' AND idx_scan = 0 ORDER BY indexrelname;
```

```text
CREATE INDEX
    ten    | dung_luong
-----------+------------
 idx_total | 14 MB
(1 row)
```

`idx_total` xóa được. Riêng index của `PRIMARY KEY` và `UNIQUE` thì giữ lại dù `idx_scan` bằng 0, vì chúng chặn giá trị trùng.

Trên hệ thống thật, hãy xem số này sau vài tuần. Có index chỉ dùng cho báo cáo cuối tháng.

## Dọn lại

```sql
DROP TABLE ghi_thu;
DROP INDEX idx_customer_created, idx_customer_total, idx_pending, idx_total;
```

```text
DROP TABLE
DROP INDEX
```

## Ghi nhớ

- Composite index xếp theo cột đầu trước. Cột so sánh bằng đứng trước, cột khoảng đứng sau.
- Covering index chứa đủ cột cần lấy nên khỏi đọc bảng.
- Partial index nhỏ, vì chỉ chứa những dòng thỏa điều kiện.
- Mỗi index làm việc ghi chậm thêm. Index không ai dùng thì nên xóa.

## Tự kiểm tra

<details>
<summary>1. Truy vấn là `WHERE status = 'paid' AND created_at >= '2025-11-01'`. Nên xếp cột nào trước?</summary>

`(status, created_at)`. `status` so sánh bằng nên đứng trước. Trong nhóm `paid`, các đơn đã xếp theo thời gian, chỉ cần đọc một đoạn liền nhau.
</details>

<details>
<summary>2. Có index `(customer_id) INCLUDE (total)`. Vì sao `SELECT * ... WHERE customer_id = 42` vẫn phải đọc bảng?</summary>

Vì `SELECT *` cần cả `status` và `created_at`, hai cột không có trong index.
</details>

<details>
<summary>3. Vì sao không tạo sẵn index cho mọi cột?</summary>

Vì mỗi lần ghi phải cập nhật mọi index, và mỗi index đều chiếm chỗ. Chỉ tạo cho truy vấn thật sự có.
</details>
