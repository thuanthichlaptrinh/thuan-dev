---
title: "MVCC và WAL"
seoTitle: "MVCC và WAL trong PostgreSQL: xmin, xmax, VACUUM, checkpoint"
description: "Vì sao PostgreSQL cho đọc và ghi cùng lúc, dead tuple và VACUUM là gì, và vì sao mất điện không làm mất dữ liệu đã commit."
hint: "nhiều phiên bản, VACUUM, nhật ký ghi"
group: "concurrency"
order: 29
stage: 4
---

## Khái niệm

**MVCC** (Multi-Version Concurrency Control) là cách database giữ nhiều phiên bản của cùng một dòng, để người đọc và người ghi không phải chờ nhau.

**WAL** (Write-Ahead Log, nhật ký ghi trước) là file nhật ký mà database ghi mọi thay đổi vào trước, rồi mới sửa file dữ liệu.

Hai cơ chế này đứng sau hai chữ trong [ACID](/co-so-du-lieu/transaction-va-acid):

| Cơ chế | Giúp có | Trả lời câu hỏi |
|---|---|---|
| MVCC | Isolation | Vì sao đọc không phải chờ ghi? |
| WAL | Durability | Vì sao mất điện không mất dữ liệu? |

## Một dòng, nhiều phiên bản

Trong PostgreSQL, `UPDATE` không sửa đè lên dòng cũ. Nó làm hai việc:

1. Ghi một phiên bản mới của dòng vào chỗ khác trong bảng.
2. Đánh dấu phiên bản cũ là đã bị thay.

`DELETE` cũng vậy: chỉ đánh dấu, chưa xóa khỏi đĩa.

Mỗi phiên bản có hai cột ẩn để đánh dấu:

| Cột | Ghi số hiệu của transaction |
|---|---|
| `xmin` | Đã tạo ra phiên bản này |
| `xmax` | Đã xóa hoặc thay phiên bản này. Là 0 nếu chưa có |

Mỗi transaction có ghi dữ liệu được cấp một số hiệu tăng dần. Muốn thấy các cột ẩn thì phải gọi tên chúng.

## Xem tận mắt

Cửa sổ A mở transaction, sửa sản phẩm 1 và chưa commit:

```sql skip
BEGIN;
UPDATE products SET stock = 19 WHERE id = 1;
SELECT id, stock, ctid, xmin, xmax FROM products WHERE id = 1;
```

```text
BEGIN
UPDATE 1
 id | stock |  ctid  | xmin | xmax
----+-------+--------+------+------
  1 |    19 | (0,13) |  979 |    0
(1 row)
```

Cùng lúc đó, cửa sổ B đọc cùng dòng:

```sql skip
SELECT id, stock, ctid, xmin, xmax FROM products WHERE id = 1;
```

```text
 id | stock | ctid  | xmin | xmax
----+-------+-------+------+------
  1 |    20 | (0,1) |  975 |  979
(1 row)
```

`ctid` là vị trí của phiên bản trong file. Hai bên đang đọc hai phiên bản ở hai vị trí:

- Phiên bản cũ ở `(0,1)`, do transaction 975 tạo, bị transaction 979 thay.
- Phiên bản mới ở `(0,13)`, do transaction 979 tạo.

Transaction 979 là của A và chưa commit, nên B vẫn dùng phiên bản cũ. Số hiệu ở máy bạn sẽ khác. Xem xong, gõ `ROLLBACK;` ở A.

## Vì sao đọc không chặn ghi

Mỗi câu truy vấn có một bản chụp (snapshot): danh sách transaction nào được coi là đã xong. Với từng phiên bản, database xét:

1. `xmin` đã commit trước bản chụp chưa? Chưa thì bỏ qua.
2. `xmax` đã commit trước bản chụp chưa? Rồi thì bỏ qua.

Thay đổi do chính mình làm thì luôn thấy.

Người đọc luôn có một phiên bản phù hợp để đọc, nên không cần chờ. Người ghi tạo phiên bản mới, nên không làm hỏng thứ người khác đang đọc.

Hai người cùng **ghi** một dòng thì vẫn phải chờ nhau, như ở bài [Lock và deadlock](/co-so-du-lieu/lock-va-deadlock).

## Dead tuple và VACUUM

**Dead tuple** (dòng chết) là phiên bản cũ mà không transaction nào còn cần đọc. Nó vẫn chiếm chỗ trên đĩa.

**VACUUM** là việc dọn các dòng chết, để chỗ đó dùng lại được cho dòng mới.

Thử với bảng 100.000 dòng. Ở đây ta tắt tính năng dọn tự động để tự dọn bằng tay:

```sql
CREATE TABLE thu_vacuum WITH (autovacuum_enabled = false) AS
SELECT n AS id, 0 AS luot FROM generate_series(1, 100000) AS n;
SELECT pg_size_pretty(pg_relation_size('thu_vacuum')) AS luc_dau;
UPDATE thu_vacuum SET luot = 1;
SELECT pg_size_pretty(pg_relation_size('thu_vacuum')) AS sau_update;
```

```text
SELECT 100000
 luc_dau
---------
 3544 kB
(1 row)

UPDATE 100000
 sau_update
------------
 7080 kB
(1 row)
```

Số dòng không đổi mà bảng to gấp đôi, vì mỗi dòng có hai phiên bản. Giờ dọn, rồi sửa thêm lần nữa:

```sql
VACUUM thu_vacuum;
SELECT pg_size_pretty(pg_relation_size('thu_vacuum')) AS sau_vacuum;
UPDATE thu_vacuum SET luot = 2;
SELECT pg_size_pretty(pg_relation_size('thu_vacuum')) AS update_lan_hai;
```

```text
VACUUM
 sau_vacuum
------------
 7080 kB
(1 row)

UPDATE 100000
 update_lan_hai
----------------
 7080 kB
(1 row)
```

- `VACUUM` thường không làm file nhỏ lại. Nó chỉ đánh dấu chỗ trống.
- Lần sửa thứ hai dùng lại chỗ trống đó, nên bảng không to thêm.

Bình thường bạn không phải tự chạy lệnh này. PostgreSQL có **autovacuum**, tiến trình chạy nền tự dọn khi bảng có nhiều dòng chết.

Một điều cần tránh là transaction mở quá lâu. Các phiên bản nó có thể còn cần thì `VACUUM` không được dọn, và bảng cứ to dần.

## WAL: ghi nhật ký trước

Khi bạn sửa một dòng, PostgreSQL sửa bản sao của nó trong RAM. RAM mất điện là mất hết. Nếu ghi ngay các file dữ liệu xuống đĩa thì chậm, vì chúng nằm rải rác nhiều chỗ.

WAL giải quyết như sau:

```sequence
app: Ứng dụng
ram: RAM
wal: WAL trên đĩa
data: File dữ liệu
app -> ram: UPDATE
app -> wal: COMMIT, ghi nhật ký
wal --> app: đã nằm trên đĩa, báo COMMIT
ram -> data: ghi sau
caption: COMMIT chỉ chờ WAL, không chờ file dữ liệu.
```

Nhật ký ghi nối tiếp vào cuối file nên nhanh. File dữ liệu được cập nhật sau đó.

**Checkpoint** là lúc database ghi hết các thay đổi còn trong RAM xuống file dữ liệu, để phần WAL trước đó không còn cần khi khởi động lại.

## Khi server tắt đột ngột

Lúc khởi động lại, PostgreSQL đọc WAL từ checkpoint gần nhất và làm lại các thay đổi trong đó. Bước này gọi là **recovery** (phục hồi).

Đây là kết quả thử trên một server tạm: sửa sản phẩm 1 thành 7 và commit, sửa sản phẩm 2 thành 1 nhưng chưa commit, rồi cho server tắt ngang bằng `pg_ctl stop -m immediate`. Trích log lúc bật lại:

```text
LOG:  database system was not properly shut down; automatic recovery in progress
LOG:  redo starts at 0/2000028
LOG:  redo done at 0/301C8C8
LOG:  database system is ready to accept connections
```

```sql skip
SELECT id, stock FROM products WHERE id IN (1, 2) ORDER BY id;
```

```text
 id | stock
----+-------
  1 |     7
  2 |    12
(2 rows)
```

Thay đổi đã commit còn nguyên. Thay đổi chưa commit bị bỏ, sản phẩm 2 vẫn là 12.

WAL không cứu được khi hỏng ổ đĩa hay lỡ tay xóa bảng. Lúc đó cần [bản sao lưu](/co-so-du-lieu/sao-luu).

## Ghi nhớ

- `UPDATE` tạo phiên bản mới, phiên bản cũ vẫn nằm lại cho tới khi được dọn.
- Đọc không chờ ghi, ghi không chờ đọc. Hai người ghi cùng một dòng mới phải chờ.
- Theo mặc định, `COMMIT` xong nghĩa là nhật ký đã nằm trên đĩa.
- Đừng để transaction mở quá lâu, vì nó cản `VACUUM`.

## Tự kiểm tra

<details>
<summary>1. Một bảng chỉ có 1.000 dòng nhưng file rất to. Vì sao có thể như vậy?</summary>

Vì bảng từng bị sửa hoặc xóa nhiều, để lại nhiều dòng chết. `VACUUM` cho dùng lại chỗ đó, nhưng thường không trả lại cho đĩa.
</details>

<details>
<summary>2. Database vừa báo `COMMIT` thì mất điện, file dữ liệu chưa kịp cập nhật. Dữ liệu có mất không?</summary>

Không. Thay đổi đã nằm trong WAL trên đĩa. Khi bật lại, PostgreSQL đọc WAL và làm lại thay đổi đó.
</details>

<details>
<summary>3. Trong ví dụ ở trên, vì sao cửa sổ B thấy `xmax` là 979 mà vẫn đọc dòng đó?</summary>

Vì transaction 979 chưa commit. Với B, phiên bản cũ vẫn chưa bị thay, nên nó vẫn là phiên bản đúng để đọc.
</details>
