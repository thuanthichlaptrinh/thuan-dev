---
title: "Đọc EXPLAIN ANALYZE"
seoTitle: "Cách đọc EXPLAIN ANALYZE trong PostgreSQL để tìm truy vấn chậm"
description: "Đọc kế hoạch chạy của một câu SQL: cost, rows, loops, Buffers, các kiểu đọc bảng, rồi tự tay làm nhanh một truy vấn chậm."
hint: "cost, rows, loops, Buffers"
group: "performance"
order: 24
stage: 3
---

<!-- du-lieu-lon -->

## Khái niệm

**EXPLAIN** là lệnh cho xem PostgreSQL sẽ chạy một câu SQL theo cách nào. Danh sách các bước đó gọi là **kế hoạch** (query plan).

Phần của database chọn ra kế hoạch gọi là **planner**. Nó ước lượng vài cách làm rồi chọn cách rẻ nhất. Nó ước lượng dựa trên **thống kê**: bảng có bao nhiêu dòng, mỗi cột có những giá trị nào hay gặp.

| Lệnh | Có chạy câu SQL không | Cho biết |
|---|---|---|
| `EXPLAIN` | Không | Kế hoạch và số ước lượng |
| `EXPLAIN ANALYZE` | Có | Thêm thời gian và số dòng thật |

Trong bài có dòng `SET max_parallel_workers_per_gather = 0;` để tắt chạy song song cho dễ đọc. Không tắt, bạn sẽ thấy thêm `Gather` và `Parallel Seq Scan`: vài tiến trình chia nhau đọc bảng rồi gom kết quả lại.

## EXPLAIN: số ước lượng

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN SELECT * FROM big_orders WHERE total > 5000000;
```

```text
SET
                            QUERY PLAN
------------------------------------------------------------------
 Seq Scan on big_orders  (cost=0.00..39706.00 rows=3495 width=25)
   Filter: (total > 5000000)
(2 rows)
```

| Phần | Nghĩa là |
|---|---|
| `Seq Scan on big_orders` | Bước này đọc tuần tự cả bảng |
| `cost=0.00..39706.00` | Chi phí ước lượng để ra dòng đầu và để xong cả bước |
| `rows` | Số dòng ước lượng bước này trả ra |
| `width` | Cỡ trung bình của một dòng, tính bằng byte |

`cost` là điểm quy ước, không phải mili giây. Nó chỉ dùng để so các cách làm với nhau.

## EXPLAIN ANALYZE: số thật

`COSTS OFF` giấu bớt phần ước lượng cho gọn:

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (ANALYZE, COSTS OFF)
SELECT * FROM big_orders WHERE total > 5000000;
```

```text
SET
                              QUERY PLAN
-----------------------------------------------------------------------
 Seq Scan on big_orders (actual time=0.071..216.479 rows=3629 loops=1)
   Filter: (total > 5000000)
   Rows Removed by Filter: 1996371
 Planning Time: 0.652 ms
 Execution Time: 216.809 ms
(5 rows)
```

- `actual time`: mili giây thật để ra dòng đầu và để xong bước.
- `rows`: số dòng thật.
- `loops`: bước này chạy mấy lần.
- `Execution Time`: tổng thời gian chạy.

Thời gian trên máy bạn sẽ khác, và mỗi lần chạy cũng khác. Gõ `EXPLAIN ANALYZE` không có ngoặc thì thấy cả hai bộ số trên cùng một dòng.

### Cảnh báo: ANALYZE chạy thật

`EXPLAIN ANALYZE DELETE` sẽ **xóa dữ liệu thật**. `INSERT` và `UPDATE` cũng vậy. Muốn thử, hãy đặt trong một transaction, tức một nhóm lệnh có thể hủy cả nhóm. `BEGIN` mở nhóm, `ROLLBACK` hủy:

```sql
BEGIN;
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF) DELETE FROM order_items WHERE order_id = 1;
ROLLBACK;
SELECT COUNT(*) FROM order_items;
```

```text
BEGIN
                                QUERY PLAN
---------------------------------------------------------------------------
 Delete on order_items (actual rows=0 loops=1)
   ->  Bitmap Heap Scan on order_items (actual rows=2 loops=1)
         Recheck Cond: (order_id = 1)
         Heap Blocks: exact=1
         ->  Bitmap Index Scan on order_items_pkey (actual rows=2 loops=1)
               Index Cond: (order_id = 1)
 Planning Time: 0.501 ms
 Execution Time: 0.153 ms
(8 rows)

ROLLBACK
 count
-------
    17
(1 row)
```

Hai dòng bị xóa đã trở lại nhờ `ROLLBACK`, bảng vẫn còn 17 dòng.

## Đọc từ trong ra ngoài

Kế hoạch là một cái cây. Bước thụt vào sâu hơn chạy trước và đưa dòng cho bước chứa nó.

Câu này tìm mọi đơn của những khách đã đặt ba đơn mới nhất:

```sql
CREATE INDEX idx_big_orders_customer ON big_orders (customer_id);
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT b.id, b.total
FROM big_orders a JOIN big_orders b ON b.customer_id = a.customer_id
WHERE a.id > 1999997;
```

```text
CREATE INDEX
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
 Planning Time: 0.743 ms
 Execution Time: 0.366 ms
(10 rows)
```

Đọc theo thứ tự:

1. `Index Scan` trên `a`: lấy ba đơn mới nhất, ra 3 dòng.
2. `Bitmap Index Scan` rồi `Bitmap Heap Scan` trên `b`: tìm đơn của một khách.
3. `Nested Loop`: ghép hai bên, làm lại bước 2 cho từng dòng của bước 1.

Vì vậy bước 2 có `loops=3`. Khi `loops` lớn hơn 1, `rows` và `actual time` là **trung bình mỗi lần**. Muốn có tổng thì nhân với `loops`: khoảng 20 dòng, 3 lần, là khoảng 60 dòng.

## Các kiểu đọc bảng

| Kiểu | Cách làm | Hay gặp khi |
|---|---|---|
| `Seq Scan` | Đọc mọi page của bảng | Lấy phần lớn bảng, hoặc không có index hợp |
| `Index Scan` | Tìm trong index, sang bảng lấy từng dòng | Lấy ít dòng, hoặc cần đúng thứ tự |
| `Index Only Scan` | Chỉ đọc index | Index có đủ cột |
| `Bitmap Scan` | Gom địa chỉ từ index, rồi đọc bảng theo thứ tự page | Số dòng ở mức vừa |

`Bitmap Scan` luôn đi thành cặp: `Bitmap Index Scan` ở trong, `Bitmap Heap Scan` ở ngoài. Nhờ gom trước, page chứa nhiều dòng khớp chỉ phải đọc một lần.

## Buffers: số page đã đọc

Thêm `BUFFERS` để xem số page mỗi bước dùng tới:

- `shared hit`: page có sẵn trong RAM của PostgreSQL.
- `read`: page phải lấy từ file.

Thời gian thay đổi theo máy và theo lúc. Tổng số page thì ổn định, nên hợp để so trước và sau khi sửa. Số ở bước ngoài đã gồm các bước bên trong.

Từ PostgreSQL 18, `EXPLAIN ANALYZE` tự hiện `Buffers`, và số dòng thật có phần lẻ như `rows=20.33`.

## Dấu hiệu cần để ý

| Thấy gì | Có thể là |
|---|---|
| `Rows Removed by Filter` rất lớn | Đọc nhiều rồi bỏ đi, thiếu index |
| `rows` ước lượng lệch hàng chục lần so với thật | Thống kê cũ, hoặc điều kiện khó ước lượng |
| `loops` rất lớn | Bước trong bị lặp lại quá nhiều |
| `Sort Method: external merge` | Sắp xếp không vừa RAM, phải ghi ra đĩa |

Thống kê cũ thì chạy `ANALYZE ten_bang;`. Lệnh này chỉ cập nhật thống kê, khác với `EXPLAIN ANALYZE`.

`Seq Scan` không phải lúc nào cũng xấu. Bảng nhỏ, hoặc cần gần hết bảng, thì đó là cách nhanh nhất.

## Thực hành

Câu dưới đây lấy năm đơn bị hủy có giá trị lớn nhất, tính từ ngày 25/11/2025. Nó phải đọc cả bảng.

```sql
SELECT id, customer_id, total
FROM big_orders
WHERE status = 'cancelled' AND created_at::date >= '2025-11-25'
ORDER BY total DESC, id
LIMIT 5;
```

`created_at::date` nghĩa là đổi thời điểm thành ngày.

1. Chạy câu này với `EXPLAIN (ANALYZE, BUFFERS)`. Ghi lại thời gian và số page.
2. Tìm lý do nó chậm.
3. Làm nó nhanh lên. Được sửa câu SQL và tạo một index.
4. Đo lại và giải thích vì sao nhanh hơn.

<details>
<summary>Lời giải</summary>

**Bước 1. Đo.**

```sql
SET max_parallel_workers_per_gather = 0;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT id, customer_id, total FROM big_orders
WHERE status = 'cancelled' AND created_at::date >= '2025-11-25'
ORDER BY total DESC, id LIMIT 5;
```

```text
SET
                                               QUERY PLAN
---------------------------------------------------------------------------------------------------------
 Limit  (cost=50611.41..50611.42 rows=5 width=12) (actual rows=5 loops=1)
   Buffers: shared hit=12108 read=2601
   ->  Sort  (cost=50611.41..50747.69 rows=54511 width=12) (actual rows=5 loops=1)
         Sort Key: total DESC, id
         Sort Method: top-N heapsort  Memory: 25kB
         Buffers: shared hit=12108 read=2601
         ->  Seq Scan on big_orders  (cost=0.00..49706.00 rows=54511 width=12) (actual rows=106 loops=1)
               Filter: ((status = 'cancelled'::text) AND ((created_at)::date >= '2025-11-25'::date))
               Rows Removed by Filter: 1999894
               Buffers: shared hit=12105 read=2601
 Planning:
   Buffers: shared hit=94
 Planning Time: 0.551 ms
 Execution Time: 222.300 ms
(14 rows)
```

**Bước 2. Tìm lý do.** Đọc từ trong ra ngoài: `Seq Scan` đọc 14.706 page, bỏ đi gần 2 triệu dòng, chỉ giữ hơn một trăm. Planner lại đoán hơn 50.000 dòng, vì nó không có thống kê cho `created_at::date`. Bước `Sort` chỉ xử lý số dòng còn lại nên không đáng kể.

**Bước 3. Sửa.** Để `created_at` đứng một mình, rồi tạo index. `status` so sánh bằng nên đứng trước, `created_at` so sánh khoảng nên đứng sau.

```sql
CREATE INDEX idx_status_created ON big_orders (status, created_at);
```

```text
CREATE INDEX
```

**Bước 4. Đo lại.**

```sql
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT id, customer_id, total FROM big_orders
WHERE status = 'cancelled' AND created_at >= '2025-11-25'
ORDER BY total DESC, id LIMIT 5;
```

```text
                                                           QUERY PLAN
---------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=275.18..275.19 rows=5 width=12) (actual rows=5 loops=1)
   Buffers: shared hit=13 read=4
   ->  Sort  (cost=275.18..275.44 rows=105 width=12) (actual rows=5 loops=1)
         Sort Key: total DESC, id
         Sort Method: top-N heapsort  Memory: 25kB
         Buffers: shared hit=13 read=4
         ->  Index Scan using idx_status_created on big_orders  (cost=0.43..273.44 rows=105 width=12) (actual rows=106 loops=1)
               Index Cond: ((status = 'cancelled'::text) AND (created_at >= '2025-11-25 00:00:00+07'::timestamp with time zone))
               Buffers: shared hit=10 read=4
 Planning:
   Buffers: shared hit=144 read=1
 Planning Time: 0.824 ms
 Execution Time: 0.242 ms
(13 rows)
```

Từ hơn 14.700 page xuống còn 17. Trên máy này, thời gian từ hơn 200 mili giây xuống dưới 1 mili giây.

**Vì sao nhanh hơn:** trong index, các đơn `cancelled` nằm liền nhau và xếp theo thời gian. Database nhảy tới ngày 25/11 rồi đọc một đoạn ngắn. Số dòng ước lượng cũng gần với số thật hơn.

Chỉ tạo index mà giữ `created_at::date` thì không đủ. Điều kiện ngày không dùng để tìm trong index được, database vẫn phải xem mọi đơn `cancelled`.
</details>

Xong thì dọn lại cho bài sau:

```sql
DROP INDEX idx_big_orders_customer, idx_status_created;
```

```text
DROP INDEX
```

## Ghi nhớ

- `EXPLAIN` chỉ ước lượng. `EXPLAIN ANALYZE` chạy câu lệnh thật, cẩn thận với `DELETE` và `UPDATE`.
- Đọc từ bước thụt vào sâu nhất ra ngoài.
- `rows` và `actual time` là số của một lần lặp, nhân với `loops` mới ra tổng.
- So trước và sau bằng số page, vì thời gian hay dao động.

## Tự kiểm tra

<details>
<summary>1. Một bước ghi `actual time=0.010..0.020 rows=5 loops=10000`. Bước đó tốn tổng cộng bao lâu?</summary>

Khoảng 200 mili giây, vì mỗi lần 0,02 mili giây và chạy 10.000 lần. Tổng số dòng là khoảng 50.000.
</details>

<details>
<summary>2. Planner đoán 10 dòng, thực tế ra 500.000 dòng. Vì sao đáng lo?</summary>

Vì planner chọn cách làm theo số nó đoán. Cách hợp với 10 dòng có thể rất chậm với 500.000 dòng.
</details>

<details>
<summary>3. Làm sao xem số đo thật của một câu `UPDATE` mà không đổi dữ liệu?</summary>

Chạy `BEGIN`, rồi `EXPLAIN ANALYZE UPDATE ...`, rồi `ROLLBACK`.
</details>
