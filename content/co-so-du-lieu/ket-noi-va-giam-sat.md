---
title: "Connection pool và giám sát"
seoTitle: "Connection pool và giám sát PostgreSQL: pg_stat_statements"
description: "Vì sao kết nối tới PostgreSQL tốn kém, connection pool giải quyết thế nào, chọn cỡ pool, và cách tìm câu truy vấn đang làm chậm hệ thống."
hint: "max_connections, pool, truy vấn chậm"
group: "administration"
order: 31
stage: 5
---

## Khái niệm

**Kết nối** (connection) là đường nối giữa một chương trình và database. Phải mở kết nối, đăng nhập xong, thì mới gửi được câu SQL.

**Connection pool** là một nhóm kết nối mở sẵn để dùng đi dùng lại.

**Giám sát** (monitoring) là theo dõi các con số của database, để biết nó khỏe hay có vấn đề.

Bài này nói phần kết nối trước, rồi tới giám sát.

## Mỗi kết nối là một tiến trình

Với mỗi kết nối, PostgreSQL tạo một **tiến trình** riêng trên máy chủ. Tiến trình là một chương trình đang chạy, có phần RAM của nó. Hệ quả:

- **Mở kết nối thì chậm.** Đo trên một máy, database nằm cùng máy: mở kết nối mất khoảng 5 mili giây, còn câu tìm theo khóa chính chỉ mất khoảng 0,1 mili giây.
- **Giữ kết nối thì tốn RAM**, kể cả khi nó không làm gì.

Vì vậy PostgreSQL giới hạn số kết nối:

```sql
SHOW max_connections;
```

```text
 max_connections
-----------------
 100
(1 row)
```

Mặc định là 100, trong đó có 3 chỗ để dành cho tài khoản quản trị. Hết chỗ thì người đến sau bị từ chối:

```text
FATAL:  sorry, too many clients already
```

Đổi `max_connections` phải khởi động lại server. Tăng con số này thường không phải cách sửa đúng, phần sau sẽ rõ.

## Connection pool hoạt động thế nào

```flow
r: Các request (client) @ 0,0.5 | 200 cái
pool*: Pool (service) @ 1,0.5 | 10 kết nối
db: PostgreSQL (database) @ 2,0.5 | 10 tiến trình
r -> pool: mượn
pool -> db: SQL
caption: 200 request thay nhau dùng 10 kết nối. Không đủ kết nối thì chờ tới lượt.
```

1. Lúc khởi động, pool mở sẵn vài kết nối.
2. Mỗi request, tức một yêu cầu gửi tới ứng dụng, mượn một kết nối, chạy SQL, rồi trả lại.
3. Kết nối vẫn mở, người sau dùng tiếp.
4. Mọi kết nối đều bận thì request phải chờ. Chờ quá lâu thì báo lỗi.

Phần lớn thư viện database có sẵn pool, bạn chỉ cần đặt cỡ. Quên trả kết nối sẽ làm pool cạn dần, gọi là rò rỉ kết nối (connection leak).

## Cỡ pool bao nhiêu

Pool lớn hơn không có nghĩa là nhanh hơn. CPU có bao nhiêu nhân thì chỉ chạy được chừng đó việc cùng lúc, phần còn lại phải tranh nhau.

Đo trên một máy 8 nhân, mỗi kết nối gửi câu truy vấn liên tục:

| Số kết nối | Câu mỗi giây | Thời gian mỗi câu |
|---|---|---|
| 1 | 1.500 | 0,7 ms |
| 8 | 11.700 | 0,7 ms |
| 16 | 16.900 | 0,9 ms |
| 32 | 9.000 | 3,5 ms |
| 90 | 7.900 | 11,4 ms |

Máy bạn sẽ cho số khác, nhưng thường có cùng dạng: tăng tới một mức rồi giảm.

Có thể bắt đầu từ **số nhân CPU của máy database nhân 2**, rồi đo và chỉnh. Đây là tổng cho cả hệ thống. Chạy 5 bản ứng dụng, mỗi bản pool 20 là 100 kết nối, đã chạm giới hạn mặc định.

### PgBouncer

**PgBouncer** là một pool chạy thành chương trình riêng, đứng giữa ứng dụng và PostgreSQL. Dùng khi có nhiều bản ứng dụng, mỗi bản tự giữ một pool thì tổng số kết nối quá lớn.

Nó hay được đặt ở chế độ `transaction`: kết nối được trả lại ngay sau mỗi transaction. Khi đó những thứ gắn với một kết nối, như lệnh `SET`, không còn giữ được giữa hai transaction.

## Xem ai đang kết nối: pg_stat_activity

`pg_stat_activity` là view có sẵn, mỗi dòng là một tiến trình của server. Ví dụ dưới đây có một người đã sửa dữ liệu mà chưa `COMMIT`, và một người khác sửa đúng dòng đó:

```sql skip
SELECT pid, state, wait_event_type AS cho, left(query, 40) AS cau_lenh
FROM pg_stat_activity
WHERE datname = 'cua_hang' ORDER BY backend_start;
```

```text
 pid  |        state        |  cho   |                 cau_lenh
------+---------------------+--------+------------------------------------------
 3058 | idle in transaction | Client | UPDATE products SET stock = 19 WHERE id
 3059 | active              | Lock   | UPDATE products SET stock = 18 WHERE id
 3061 | active              |        | SELECT pid, state, wait_event_type AS ch
(3 rows)
```

| `state` | Nghĩa là |
|---|---|
| `active` | Đang chạy một câu lệnh |
| `idle` | Đang mở nhưng không làm gì, bình thường với pool |
| `idle in transaction` | Đã `BEGIN` mà chưa kết thúc, và đang không làm gì |

Tiến trình 3059 có `cho` là `Lock`: nó chờ 3058 kết thúc. `idle in transaction` kéo dài là dấu hiệu xấu, vì nó giữ khóa làm người khác phải chờ. Bài [Lock và deadlock](/co-so-du-lieu/lock-va-deadlock) nói kỹ về việc chờ này.

Khi cần can thiệp, lấy số ở cột `pid`:

- `SELECT pg_cancel_backend(3059);` hủy câu lệnh đang chạy.
- `SELECT pg_terminate_backend(3058);` ngắt hẳn kết nối, transaction đang dở bị hủy.

## Tìm câu truy vấn tốn nhất: pg_stat_statements

**pg_stat_statements** là phần mở rộng (extension) đi kèm PostgreSQL. Nó cộng dồn số lần chạy và thời gian của từng câu lệnh.

Nó phải được nạp lúc server khởi động, nên cần ba bước. Kiểm tra trước xem đã có gì chưa:

```sql skip
SHOW shared_preload_libraries;
```

Nếu trống thì đặt (đã có tên khác thì ghi cả hai, mỗi tên trong một cặp dấu nháy: `= 'ten_cu', 'pg_stat_statements'`):

```sql skip
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
```

**Khởi động lại server.** Chỉ nạp lại cấu hình là không đủ. Mọi kết nối sẽ bị ngắt, nên trên hệ thống thật phải chọn lúc vắng. Sau đó bật trong database:

```sql skip
CREATE EXTENSION pg_stat_statements;
```

Quên bước khởi động lại thì lúc đọc sẽ gặp lỗi `pg_stat_statements must be loaded via shared_preload_libraries`.

Ba câu tốn nhiều thời gian nhất tính tổng cộng:

```sql skip
SELECT calls,
       round(total_exec_time::numeric, 1) AS tong_ms,
       round(mean_exec_time::numeric, 2) AS trung_binh_ms,
       left(query, 40) AS cau_lenh
FROM pg_stat_statements
ORDER BY total_exec_time DESC LIMIT 3;
```

```text
 calls | tong_ms | trung_binh_ms |                 cau_lenh
-------+---------+---------------+------------------------------------------
     3 |   756.4 |        252.14 | SELECT status, COUNT(*) FROM big_orders
     1 |     1.1 |          1.10 | SELECT id, customer_id, total FROM big_o
   100 |     0.9 |          0.01 | SELECT name FROM customers WHERE id = $1
(3 rows)
```

Các câu chỉ khác giá trị được gộp làm một, giá trị thay bằng `$1`. Dòng cuối rất nhanh nhưng chạy 100 lần sau một câu lấy danh sách: đó là dấu hiệu của [lỗi N+1](/co-so-du-lieu/kieu-join-va-n-cong-1).

Tìm ra câu tốn nhất rồi thì xem nó bằng [EXPLAIN ANALYZE](/co-so-du-lieu/doc-explain).

## Ghi lại câu chạy lâu

`log_min_duration_statement` bảo server ghi vào log mọi câu chạy lâu hơn một mức. Mặc định là tắt. Cài đặt này chỉ cần nạp lại cấu hình, không cần khởi động lại:

```sql skip
ALTER SYSTEM SET log_min_duration_statement = '200ms';
SELECT pg_reload_conf();
```

Một dòng trong log, đã bỏ phần thời gian ở đầu:

```text
LOG:  duration: 215.955 ms  statement: select count(*) from big_orders where total > 5000000
```

`pg_stat_statements` cho biết tổng cộng. Log cho biết đúng câu nào, với giá trị nào, vào lúc nào. Vì có giá trị thật nên log có thể chứa dữ liệu của khách hàng, hãy giới hạn người được đọc.

## Những số nên theo dõi

| Số | Đáng lo khi |
|---|---|
| Số kết nối so với `max_connections` | Gần chạm giới hạn |
| Số kết nối `idle in transaction` | Có cái kéo dài hàng phút |
| Thời gian của các câu truy vấn | Tăng dần theo tuần |
| Dung lượng đĩa còn trống | Sắp đầy, vì đầy đĩa thì không ghi được nữa |
| CPU và lượng đọc đĩa | Cao liên tục |

Hãy ghi lại các số này đều đặn và đặt cảnh báo. Có số của ngày bình thường thì mới biết hôm nay có khác thường không.

## Ghi nhớ

- Mỗi kết nối tới PostgreSQL là một tiến trình, mở thì chậm, giữ thì tốn RAM.
- Pool cho nhiều request dùng chung ít kết nối. Pool quá lớn làm hệ thống chậm đi.
- `pg_stat_activity` cho biết hiện tại. `pg_stat_statements` cho biết câu nào tốn nhất tính tổng cộng.

## Tự kiểm tra

<details>
<summary>1. Ứng dụng báo `too many clients already`. Vì sao không nên tăng ngay `max_connections`?</summary>

Vì nguyên nhân thường là pool đặt quá lớn, có quá nhiều bản ứng dụng, hoặc quên trả kết nối. Thêm kết nối chỉ làm CPU bị tranh nhau nhiều hơn.
</details>

<details>
<summary>2. Câu A chạy 2 giây, mỗi ngày một lần. Câu B chạy 20 mili giây, mỗi ngày một triệu lần. Nên sửa câu nào trước?</summary>

Câu B. Tổng cộng nó tốn 20.000 giây mỗi ngày, còn câu A chỉ 2 giây.
</details>

<details>
<summary>3. Vì sao `idle in transaction` nguy hiểm hơn `idle`?</summary>

Kết nối `idle` không giữ khóa của transaction nào. `idle in transaction` vẫn giữ khóa của những dòng đã sửa, nên người khác phải chờ.
</details>
