---
title: "Các mức cô lập"
seoTitle: "Các mức cô lập transaction: dirty read, phantom read, lost update"
description: "Bốn hiện tượng khi nhiều transaction chạy cùng lúc, và mức cô lập nào của PostgreSQL chặn được hiện tượng nào."
hint: "Read Committed, Repeatable Read"
group: "concurrency"
order: 27
stage: 4
---

## Khái niệm

**Mức cô lập** (isolation level) là thiết lập cho biết một transaction được thấy những thay đổi nào của các transaction chạy cùng lúc với nó.

Mức càng cao thì các transaction càng ít ảnh hưởng nhau. Đổi lại, có transaction sẽ bị hủy và phải chạy lại.

SQL có bốn mức, từ thấp tới cao: Read Uncommitted, Read Committed, Repeatable Read, Serializable.

Để hiểu chúng, trước hết cần biết bốn hiện tượng mà chúng tìm cách chặn. Trong các hình dưới, A và B là hai cửa sổ `psql` nối vào cùng một database.

## Dirty read: đọc dữ liệu chưa commit

**Dirty read** (đọc bẩn) là đọc được thay đổi mà transaction khác chưa commit.

```sequence
a: Cửa sổ A
db: Database
b: Cửa sổ B
a -> db: BEGIN, sửa stock từ 20 thành 5
b -> db: đọc stock
db --> b: 5
a -> db: ROLLBACK
warn b: Đang giữ số 5, một số chưa từng được lưu
caption: B đọc phải một con số sau đó bị bỏ đi.
```

**PostgreSQL không bao giờ cho dirty read.** Làm đúng các bước trên, B đọc được 20.

## Non-repeatable read: đọc lại ra số khác

**Non-repeatable read** (đọc không lặp lại được) là đọc cùng một dòng hai lần trong một transaction mà ra hai kết quả, vì có transaction khác vừa sửa và commit.

```sequence
a: Cửa sổ A
db: Database
b: Cửa sổ B
a -> db: BEGIN, đọc stock sản phẩm 1
db --> a: 20
b -> db: sửa stock thành 5, commit
a -> db: đọc stock lần nữa
db --> a: 5
warn a: Hai lần đọc, hai con số
caption: Dòng đã đọc bị người khác sửa giữa hai lần đọc.
```

Báo cáo gồm nhiều câu `SELECT` hay gặp lỗi này: các con số trong cùng một báo cáo không khớp nhau.

## Phantom read: đọc lại thấy dòng mới

**Phantom read** (đọc thấy dòng ma) là chạy cùng một điều kiện hai lần mà số dòng khác nhau, vì có transaction khác vừa thêm hoặc xóa dòng.

```sequence
a: Cửa sổ A
db: Database
b: Cửa sổ B
a -> db: BEGIN, đếm sản phẩm danh mục 2
db --> a: 3
b -> db: thêm một laptop, commit
a -> db: đếm lại
db --> a: 4
warn a: Có thêm một dòng không có lúc đầu
caption: Các dòng cũ không đổi, nhưng xuất hiện dòng mới.
```

Khác với hiện tượng trước: ở kia một dòng đã đọc bị sửa, ở đây tập hợp các dòng thay đổi.

## Lost update: ghi đè mất của nhau

**Lost update** (mất cập nhật) là hai transaction cùng đọc một giá trị, cùng tính rồi ghi lại, và lần ghi sau đè mất lần ghi trước.

```sequence
a: Cửa sổ A
db: Database
b: Cửa sổ B
a -> db: đọc stock sản phẩm 6
db --> a: 3
b -> db: đọc stock sản phẩm 6
db --> b: 3
a -> db: ghi stock = 2, commit
b -> db: ghi stock = 2, commit
warn db: Bán hai chiếc, kho chỉ trừ một
caption: Cả hai cùng tính từ số 3 nên lần trừ của A bị mất.
```

Đây là hiện tượng hay gây lỗi thật nhất, vì nhiều đoạn code đọc ra, tính trong chương trình rồi ghi lại.

## Mức nào chặn được gì

Bảng này đúng với PostgreSQL:

| Mức | Đọc lại ra số khác | Thấy dòng mới | Mất cập nhật |
|---|---|---|---|
| Read Uncommitted | Có thể | Có thể | Có thể |
| Read Committed | Có thể | Có thể | Có thể |
| Repeatable Read | Không | Không | Không, báo lỗi |
| Serializable | Không | Không | Không, báo lỗi |

- Dirty read không có trong bảng vì không mức nào cho phép.
- **Read Uncommitted** chạy y như Read Committed.
- Chuẩn SQL cho phép phantom read ở mức Repeatable Read. PostgreSQL chặn luôn cả nó.

## Read Committed: mức mặc định

```sql
SHOW default_transaction_isolation;
```

```text
 default_transaction_isolation
-------------------------------
 read committed
(1 row)
```

Ở mức này, **mỗi câu lệnh** thấy những gì đã commit trước khi câu lệnh đó bắt đầu. Hai câu `SELECT` trong một transaction vì thế có thể thấy khác nhau.

Phần lớn ứng dụng chạy tốt ở mức này. Mặc định của MySQL (InnoDB) là Repeatable Read.

## Repeatable Read: một bản chụp cho cả transaction

Ở mức này, transaction chụp lại dữ liệu lúc chạy câu truy vấn đầu tiên, rồi dùng bản chụp (snapshot) đó tới hết. Người khác commit gì cũng không thấy.

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT SUM(stock) FROM products;
SELECT COUNT(*) FROM orders;
COMMIT;
```

```text
BEGIN
 sum
-----
 363
(1 row)

 count
-------
    10
(1 row)

COMMIT
```

Hai con số này chắc chắn thuộc về cùng một thời điểm. Báo cáo gồm nhiều câu truy vấn nên dùng mức này.

Nếu bạn sửa một dòng mà người khác đã sửa sau lúc chụp, PostgreSQL hủy transaction của bạn. Làm lại hình lost update ở mức này, B nhận được:

```sql skip
UPDATE products SET stock = 2 WHERE id = 6;
```

```text
ERROR:  could not serialize access due to concurrent update
```

## Serializable: như chạy lần lượt

Ở mức cao nhất, kết quả luôn giống như khi các transaction chạy lần lượt từng cái. Nó chặn cả những trường hợp hai bên sửa hai dòng khác nhau.

Ví dụ cửa hàng muốn luôn còn ít nhất một laptop Gió hoặc Gió Pro (sản phẩm 5 và 6). A và B cùng thấy tổng tồn kho là 11. A cho sản phẩm 5 về 0, B cho sản phẩm 6 về 0:

- **Repeatable Read**: cả hai commit được, tổng còn 0. Quy tắc bị phá.
- **Serializable**: A commit được, B bị từ chối.

```text
ERROR:  could not serialize access due to read/write dependencies among transactions
DETAIL:  Reason code: Canceled on identification as a pivot, during commit attempt.
HINT:  The transaction might succeed if retried.
```

## Bị hủy thì chạy lại

Hai lỗi trên gọi là lỗi serialization, mã `40001`. Chúng không có nghĩa là câu lệnh viết sai. Ứng dụng phải bắt lỗi này và chạy lại **cả transaction từ đầu**, kể cả các câu đọc, vì số đã đọc không còn đúng.

Transaction có ghi ở mức Repeatable Read, hoặc mọi transaction ở mức Serializable, đều cần phần chạy lại này.

Với lost update, bạn cũng có thể ở lại Read Committed và dùng khóa. Xem bài [Lock và deadlock](/co-so-du-lieu/lock-va-deadlock).

## Ghi nhớ

- PostgreSQL mặc định là Read Committed: mỗi câu lệnh thấy dữ liệu mới nhất đã commit.
- Repeatable Read giữ một bản chụp cho cả transaction, hợp với báo cáo.
- Từ Repeatable Read trở lên, transaction có thể bị hủy và phải chạy lại.

## Tự kiểm tra

<details>
<summary>1. Non-repeatable read khác phantom read ở đâu?</summary>

Non-repeatable read: một dòng đã đọc bị sửa hoặc xóa. Phantom read: chạy lại cùng điều kiện thì các dòng khớp đã thay đổi, ví dụ có thêm dòng mới.
</details>

<details>
<summary>2. Bạn đặt Read Uncommitted trong PostgreSQL để đọc nhanh hơn. Có đọc được dữ liệu chưa commit không?</summary>

Không. PostgreSQL chạy mức này y như Read Committed, nên cũng không nhanh hơn.
</details>

<details>
<summary>3. Gặp lỗi `could not serialize access`, chỉ chạy lại câu `UPDATE` vừa lỗi có được không?</summary>

Không. Transaction đã hỏng nên câu nào cũng bị từ chối. Phải `ROLLBACK` rồi chạy lại từ `BEGIN`, đọc lại số mới rồi mới ghi.
</details>
