---
title: "Dữ liệu nằm trên đĩa thế nào"
seoTitle: "PostgreSQL lưu dữ liệu trên đĩa thế nào: page, heap, ctid"
description: "Bảng nằm trên đĩa thành các page 8 KB. Hiểu page, heap và cách đọc cả bảng để biết vì sao có câu truy vấn chậm."
hint: "page, heap, ctid"
group: "performance"
order: 21
stage: 3
---

<!-- du-lieu-lon -->

## Khái niệm

**Page** là một khối dữ liệu cỡ 8 KB. PostgreSQL chia mọi bảng thành các page, và mỗi lần đọc hay ghi thì làm việc với cả page.

Bốn từ cần biết:

| Từ | Nghĩa là |
|---|---|
| **Page** | Khối 8 KB, còn gọi là block |
| **Heap** | Toàn bộ các page chứa dòng của một bảng |
| **Tuple** | Một dòng được lưu trong page |
| **ctid** | Địa chỉ của dòng: số page và vị trí trong page |

"Heap" nghĩa là đống. Các dòng được đặt vào chỗ nào còn trống, không xếp theo thứ tự của cột nào.

Xem cỡ page:

```sql
SHOW block_size;
```

```text
 block_size
------------
 8192
(1 row)
```

8192 byte là 8 KB.

## Địa chỉ của một dòng

Mỗi bảng có sẵn cột ẩn `ctid`. `SELECT *` không hiện cột này, phải ghi tên nó ra.

```sql
SELECT ctid, id, name FROM customers ORDER BY id;
```

```text
 ctid  | id | name
-------+----+-------
 (0,1) |  1 | An
 (0,2) |  2 | Bình
 (0,3) |  3 | Chi
 (0,4) |  4 | Dũng
 (0,5) |  5 | Giang
 (0,6) |  6 | Hà
(6 rows)
```

`(0,1)` là page số 0, vị trí 1. Số page đếm từ 0. Sáu khách chỉ cần một page. Nếu ở các bài trước bạn đã sửa bảng này, địa chỉ trên máy bạn sẽ khác.

Địa chỉ này có thể đổi. Khi sửa một dòng, PostgreSQL ghi một bản mới vào chỗ khác rồi mới bỏ bản cũ:

```sql
UPDATE customers SET name = name WHERE id = 1;
SELECT ctid, id, name FROM customers ORDER BY id;
```

```text
UPDATE 1
 ctid  | id | name
-------+----+-------
 (0,7) |  1 | An
 (0,2) |  2 | Bình
 (0,3) |  3 | Chi
 (0,4) |  4 | Dũng
 (0,5) |  5 | Giang
 (0,6) |  6 | Hà
(6 rows)
```

Dòng của An chuyển từ `(0,1)` sang `(0,7)`, dù tên không đổi. Vì vậy đừng dùng `ctid` thay cho khóa chính. Lý do phải giữ bản cũ có ở bài [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal).

Đây cũng là lý do kết quả không có `ORDER BY` có thể đổi thứ tự: các dòng nằm ở đâu thì được đọc ở đó.

## Nạp bảng lớn

Sáu khách thì câu nào cũng nhanh. Từ bài này, chủ đề dùng thêm bảng `big_orders` có 2 triệu đơn hàng. Mở terminal, tải file rồi nạp vào database `cua_hang`:

```bash
curl -O https://thuan-dev-note.vercel.app/co-so-du-lieu/du-lieu-lon.sql
psql -d cua_hang -f du-lieu-lon.sql
```

Lệnh thứ hai chạy từ vài giây tới vài chục giây và cần khoảng 160 MB đĩa. Muốn làm lại từ đầu thì chạy lại chính lệnh đó. Trên Windows, tải và nạp file như ở bài [Cài PostgreSQL](/co-so-du-lieu/cai-dat-postgresql).

| Cột | Kiểu | Chứa gì |
|---|---|---|
| `id` | `integer` | Khóa chính, từ 1 đến 2.000.000 |
| `customer_id` | `integer` | Mã khách, từ 1 đến 100.000 |
| `status` | `text` | `paid` khoảng 90%, `cancelled` 8%, `pending` 2% |
| `total` | `integer` | Tổng tiền của đơn |
| `created_at` | `timestamptz` | Lúc tạo đơn, từ 2024-01-01, cách nhau 30 giây |

Bảng này đứng riêng, không có khóa ngoại tới `customers`.

Dữ liệu được sinh ngẫu nhiên. PostgreSQL 15 trở lên sinh dãy số khác bản 14 dùng trong bài, nên `customer_id`, `status`, `total` và số dòng tìm được trên máy bạn có thể khác. Cách giải thích thì như nhau.

## Bảng chiếm bao nhiêu page

Đếm số dòng nằm ở page 0:

```sql
SELECT COUNT(*) FROM big_orders WHERE ctid < '(1,0)';
```

```text
 count
-------
   136
(1 row)
```

Rồi xem cả bảng có bao nhiêu page:

```sql
SELECT pg_relation_size('big_orders') / 8192 AS so_page,
       pg_size_pretty(pg_relation_size('big_orders')) AS dung_luong;
```

```text
 so_page | dung_luong
---------+------------
   14706 | 115 MB
(1 row)
```

Hai con số khớp nhau: 2.000.000 dòng chia cho 136 dòng mỗi page là khoảng 14.706 page.

## Vì sao đọc theo page

Tìm ra một chỗ trên đĩa mất thời gian hơn nhiều so với đọc thêm vài KB ở ngay chỗ đó. Vì vậy hệ điều hành và database đều đọc từng khối.

Hệ quả: muốn lấy **một dòng**, PostgreSQL vẫn phải đọc **cả page** chứa nó. Thử lấy đúng một dòng theo địa chỉ. `EXPLAIN` in ra cách database chạy câu lệnh, ta chỉ cần nhìn dòng `Buffers` đầu tiên:

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF, TIMING OFF)
SELECT * FROM big_orders WHERE ctid = '(100,5)';
```

```text
                   QUERY PLAN
------------------------------------------------
 Tid Scan on big_orders (actual rows=1 loops=1)
   TID Cond: (ctid = '(100,5)'::tid)
   Buffers: shared hit=1
 Planning:
   Buffers: shared hit=71
 Planning Time: 0.681 ms
 Execution Time: 0.076 ms
(7 rows)
```

`Buffers` đếm số page đã dùng tới. Ở đây là 1. (PostgreSQL 18 ghi số dòng là `rows=1.00`, nghĩa vẫn vậy.)

## Shared buffers: phần page nằm trong RAM

**Shared buffers** là vùng RAM mà PostgreSQL dùng để giữ các page vừa đọc. Cần một page, nó tìm ở đây trước.

```flow
q: Câu truy vấn (client) @ 0,0.5
buf*: Shared buffers (cache) @ 1,0.5 | page trong RAM
disk: File của bảng (storage) @ 2,0.5 | page trên đĩa
q -> buf: 1. cần page
buf -> disk: 2. nếu thiếu
caption: Page đã có trong RAM thì không phải đọc file.
```

Trong kết quả của `EXPLAIN`:

- `hit` là số page có sẵn trong shared buffers.
- `read` là số page không có sẵn, phải lấy từ file.

Mặc định vùng này rộng 128 MB. Máy chủ thật thường đặt lớn hơn.

## Đọc tuần tự cả bảng

**Đọc tuần tự** (sequential scan) là đọc mọi page từ đầu tới cuối và kiểm tra từng dòng. Database phải làm vậy khi không có gì chỉ cho nó biết dòng cần tìm nằm ở đâu.

Tìm đơn của khách 42:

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
   Buffers: shared hit=11594 read=3112
 Planning:
   Buffers: shared hit=69
 Planning Time: 1.717 ms
 Execution Time: 201.062 ms
(8 rows)
```

Dòng `SET` tắt việc chia một câu cho nhiều tiến trình cùng chạy, để kết quả dễ đọc. Nó chỉ có tác dụng trong cửa sổ `psql` đang mở.

Đọc kết quả:

- `Seq Scan`: đọc tuần tự.
- `Rows Removed by Filter`: gần 2 triệu dòng bị đọc rồi bỏ đi.
- `hit` cộng `read` bằng 14.706, đúng bằng số page của cả bảng.

Bảng lớn gấp đôi thì số page phải đọc cũng gấp đôi. Thời gian trên máy bạn sẽ khác, nhưng tổng số page gần như giữ nguyên. Muốn câu này nhanh lên, phải cho database một cách đọc ít page hơn. Đó là việc của [index](/co-so-du-lieu/index-b-tree).

Ghi chú: MySQL với InnoDB không dùng heap. Nó xếp các dòng theo khóa chính.

## Ghi nhớ

- Bảng là một dãy page 8 KB. Lấy một dòng cũng phải đọc cả page.
- Các dòng trong heap không xếp theo thứ tự nào.
- Đọc tuần tự là đọc hết mọi page của bảng.
- Câu truy vấn chậm thường vì phải đọc quá nhiều page.

## Tự kiểm tra

<details>
<summary>1. `ctid` bằng `(12,3)` nghĩa là gì?</summary>

Dòng nằm ở page số 12, vị trí 3. Page đếm từ 0, nên đây là page thứ 13 của bảng.
</details>

<details>
<summary>2. Câu truy vấn trả về 19 dòng. Vì sao nó phải đọc 14.706 page?</summary>

Vì heap không xếp theo `customer_id`. Không có index thì database không biết 19 dòng đó ở đâu, phải đọc cả bảng để tìm.
</details>

<details>
<summary>3. Chạy lại cùng một câu, số `hit` tăng và `read` giảm. Vì sao?</summary>

Vì lần chạy trước đã đưa một phần page vào shared buffers. Lần này chúng có sẵn trong RAM.
</details>
