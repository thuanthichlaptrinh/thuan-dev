---
title: "Partition"
seoTitle: "Partition trong PostgreSQL: chia bảng theo range, list, hash"
description: "Chia một bảng lớn thành nhiều phần nhỏ trên cùng một server, để đọc ít hơn và xóa dữ liệu cũ thật nhanh."
hint: "RANGE, LIST, HASH, pruning"
group: "administration"
order: 34
stage: 5
---

## Khái niệm

**Partition** là một phần của bảng lớn, được lưu như một bảng riêng. Việc chia bảng ra như vậy gọi là **partitioning**.

Bạn vẫn đọc và ghi vào bảng lớn bằng một cái tên. Database tự biết mỗi dòng nằm ở phần nào.

- **Bảng cha**: bảng mà bạn gọi tên. Nó không chứa dòng nào.
- **Partition**: nơi chứa dữ liệu thật.
- **Cột chia** (partition key): cột quyết định dòng nào vào phần nào.

```flow
app: Ứng dụng (client) @ 0,0.5
parent*: orders_by_date (service) @ 1,0.5 | bảng cha
q1: Quý 1 (storage) @ 2,0 | tháng 1 đến 3
q2: Quý 2 (storage) @ 2,1 | tháng 4 đến 6
app -> parent
parent -> q1
parent -> q2
caption: Ứng dụng chỉ biết bảng cha. Database chọn partition theo ngày đặt hàng.
```

## Ba cách chia

| Cách | Chia theo | Ví dụ |
|---|---|---|
| `RANGE` | Khoảng giá trị | Mỗi quý một phần |
| `LIST` | Danh sách giá trị | Mỗi vùng một phần |
| `HASH` | Phần dư của mã băm | Chia đều theo mã khách |

**Mã băm** (hash) là con số tính ra từ một giá trị, để các giá trị rải đều vào các phần.

`RANGE` theo thời gian là cách hay gặp nhất, vì dữ liệu cũ thường ít được đọc và tới lúc phải xóa.

## Chia theo RANGE

Tạo bảng cha, rồi tạo từng partition. Bảng đơn hàng này chia theo quý:

```sql
CREATE TABLE orders_by_date (
  id          integer NOT NULL,
  customer_id integer NOT NULL,
  status      text    NOT NULL,
  ordered_on  date    NOT NULL
) PARTITION BY RANGE (ordered_on);

CREATE TABLE orders_2026_q1 PARTITION OF orders_by_date
  FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');
CREATE TABLE orders_2026_q2 PARTITION OF orders_by_date
  FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
```

Khoảng giá trị gồm đầu `FROM` nhưng không gồm đầu `TO`. Ngày 1 tháng 4 thuộc quý 2.

Chép đơn hàng vào bảng cha, rồi xem mỗi dòng nằm ở đâu. `tableoid::regclass` là tên bảng thật sự chứa dòng đó:

```sql
INSERT INTO orders_by_date SELECT id, customer_id, status, ordered_on FROM orders;

SELECT tableoid::regclass AS partition, COUNT(*)
FROM orders_by_date
GROUP BY tableoid
ORDER BY partition;
```

```text
INSERT 0 10
   partition    | count
----------------+-------
 orders_2026_q1 |     8
 orders_2026_q2 |     2
(2 rows)
```

Dòng không thuộc phần nào thì bị từ chối:

```sql
INSERT INTO orders_by_date VALUES (11, 1, 'paid', '2026-07-05');
```

```text
ERROR:  no partition of relation "orders_by_date" found for row
DETAIL:  Partition key of the failing row contains (ordered_on) = (2026-07-05).
```

Vì vậy phải tạo partition mới **trước khi** tới kỳ. Người ta thường đặt lịch cho việc này. Bạn cũng có thể tạo một partition `DEFAULT` để hứng những dòng không khớp phần nào.

## Partition pruning

**Partition pruning** (cắt bớt partition) là việc database bỏ qua những phần chắc chắn không có dữ liệu cần tìm. [`EXPLAIN`](/co-so-du-lieu/doc-explain) cho thấy điều đó:

```sql
EXPLAIN (COSTS OFF)
SELECT * FROM orders_by_date WHERE ordered_on = '2026-04-11';
```

```text
                 QUERY PLAN
---------------------------------------------
 Seq Scan on orders_2026_q2 orders_by_date
   Filter: (ordered_on = '2026-04-11'::date)
(2 rows)
```

Chỉ `orders_2026_q2` được đọc. Nhưng nếu điều kiện không nhắc tới cột chia thì phải đọc mọi phần:

```sql
EXPLAIN (COSTS OFF)
SELECT * FROM orders_by_date WHERE customer_id = 5;
```

```text
                    QUERY PLAN
---------------------------------------------------
 Append
   ->  Seq Scan on orders_2026_q1 orders_by_date_1
         Filter: (customer_id = 5)
   ->  Seq Scan on orders_2026_q2 orders_by_date_2
         Filter: (customer_id = 5)
(5 rows)
```

Vì vậy, hãy chọn cột chia là cột có mặt trong hầu hết các truy vấn.

Partition không thay được [index](/co-so-du-lieu/index-b-tree). Tạo index trên bảng cha thì PostgreSQL tự tạo index đó trên từng partition.

## Xóa dữ liệu cũ

Xóa hàng triệu dòng bằng `DELETE` rất lâu. Database phải đánh dấu từng dòng, rồi còn phải dọn chỗ trống sau đó. Xem [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal).

Với partition, ta gỡ nguyên một phần ra khỏi bảng cha:

```sql
ALTER TABLE orders_by_date DETACH PARTITION orders_2026_q1;

SELECT COUNT(*) AS con_lai FROM orders_by_date;
SELECT COUNT(*) AS da_go FROM orders_2026_q1;
```

```text
ALTER TABLE
 con_lai
---------
       2
(1 row)

 da_go
-------
     8
(1 row)
```

Dữ liệu quý 1 không còn trong bảng cha, nhưng vẫn nằm trong bảng `orders_2026_q1`. Bạn có thể sao lưu nó trước, rồi xóa hẳn:

```sql
DROP TABLE orders_2026_q1;
```

`DROP TABLE` bỏ luôn cả file dữ liệu, không đi qua từng dòng, nên xong rất nhanh dù bảng có nhiều dòng.

`DETACH` cần khóa bảng cha trong chốc lát. Từ PostgreSQL 14 có thêm `DETACH PARTITION ... CONCURRENTLY` để không chặn việc đọc và ghi trên bảng cha.

## LIST và HASH

Cú pháp giống `RANGE`, chỉ khác phần `FOR VALUES`:

```sql
CREATE TABLE customers_by_city (id integer, name text, city text)
  PARTITION BY LIST (city);
CREATE TABLE customers_north PARTITION OF customers_by_city
  FOR VALUES IN ('Hà Nội');
CREATE TABLE customers_other PARTITION OF customers_by_city DEFAULT;

CREATE TABLE orders_by_customer (id integer, customer_id integer)
  PARTITION BY HASH (customer_id);
CREATE TABLE orders_h0 PARTITION OF orders_by_customer
  FOR VALUES WITH (MODULUS 2, REMAINDER 0);
CREATE TABLE orders_h1 PARTITION OF orders_by_customer
  FOR VALUES WITH (MODULUS 2, REMAINDER 1);
```

`MODULUS 2` là chia làm hai phần, `REMAINDER` là số dư ứng với từng phần. Muốn đổi số phần của `HASH` thì phải chuyển lại dữ liệu, nên chọn số phần cẩn thận từ đầu.

## Giới hạn

**Khóa chính phải chứa cột chia.** Chỉ để `id` làm khóa chính thì bị từ chối:

```sql
ALTER TABLE orders_by_date ADD PRIMARY KEY (id);
```

```text
ERROR:  unique constraint on partitioned table must include all partitioning columns
DETAIL:  PRIMARY KEY constraint on table "orders_by_date" lacks column "ordered_on" which is part of the partition key.
```

Mỗi partition có index riêng, nên database chỉ kiểm tra được trùng lặp bên trong một phần. Khóa chính phải là `(id, ordered_on)`. Khi đó hai dòng khác ngày có thể trùng `id`. Ràng buộc `UNIQUE` cũng theo quy tắc này.

Hai điều khác cần biết:

- PostgreSQL không có lệnh biến một bảng thường thành bảng chia. Phải tạo bảng mới rồi chuyển dữ liệu sang.
- Quá nhiều partition làm việc lên kế hoạch cho mỗi truy vấn chậm đi và tốn thêm bộ nhớ.

Chỉ nên chia khi bảng thật sự lớn, hoặc khi phải thường xuyên xóa dữ liệu cũ. Bảng vài triệu dòng có index phù hợp thường vẫn chạy tốt.

## Khác sharding chỗ nào

| | Partition | Sharding |
|---|---|---|
| Dữ liệu nằm ở | Cùng một server | Nhiều server |
| Ai lo việc chia | Database | Thường là ứng dụng hoặc công cụ thêm |
| Giải quyết | Bảng quá lớn | Một server không đủ sức |

Partition không thêm CPU, RAM hay ổ đĩa nào. Khi một server đã hết sức, hãy xem [Sharding và CAP](/co-so-du-lieu/sharding-va-cap).

## Ghi nhớ

- Partition chia một bảng thành nhiều phần trên cùng một server.
- Truy vấn có cột chia trong điều kiện thì chỉ đọc phần cần thiết.
- Gỡ một partition nhanh hơn nhiều so với `DELETE` từng dòng.
- Khóa chính phải chứa cột chia.

## Tự kiểm tra

<details>
<summary>1. Bảng log chia theo tháng, chỉ cần giữ 12 tháng gần nhất. Mỗi tháng phải làm gì?</summary>

Tạo sẵn partition cho tháng sắp tới, rồi gỡ và xóa partition của tháng cũ nhất. Không cần `DELETE` dòng nào.
</details>

<details>
<summary>2. Bảng chia theo ngày, nhưng truy vấn nào cũng chỉ lọc theo `customer_id`. Có lợi gì cho việc đọc không?</summary>

Không. Điều kiện không có cột chia nên database phải xem mọi partition. Trường hợp này index trên `customer_id` mới là thứ cần có.
</details>

<details>
<summary>3. Server đã hết CPU. Chia bảng thành partition có thêm sức xử lý không?</summary>

Không, vì mọi phần vẫn nằm trên cùng một server. Partition chỉ giúp khi nó làm truy vấn đọc ít dữ liệu hơn.
</details>
