---
title: "Sao lưu và khôi phục"
seoTitle: "Sao lưu và khôi phục PostgreSQL: pg_dump, pg_restore, PITR"
description: "Dùng pg_dump và pg_restore để sao lưu, khôi phục PostgreSQL, hiểu PITR, RPO, RTO và quy tắc 3-2-1."
hint: "pg_dump, pg_restore, PITR"
group: "administration"
order: 30
stage: 5
---

## Khái niệm

**Sao lưu** (backup) là tạo một bản sao của dữ liệu và cất ở nơi khác, để dùng khi bản chính bị mất hoặc hỏng.

**Khôi phục** (restore) là dựng lại database từ bản sao đó.

Bản sao lưu dùng cho những trường hợp như xóa nhầm bảng, hỏng ổ đĩa, hay máy chủ bị mã hóa dữ liệu để tống tiền.

Có hai loại:

| | Sao lưu logic | Sao lưu vật lý |
|---|---|---|
| Chép cái gì | Lệnh và dữ liệu để dựng lại bảng | Các file của server |
| Phạm vi | Một database, hoặc vài bảng | Cả server |
| Công cụ | `pg_dump` | `pg_basebackup` |
| Hợp với | Database nhỏ và vừa | Database lớn |

Bản logic nạp được vào PostgreSQL phiên bản mới hơn. Bản vật lý chỉ chạy với cùng phiên bản chính, ví dụ 18 với 18.

## pg_dump: chép một database

Các lệnh dưới đây gõ ở terminal, không phải trong `psql`:

```bash
pg_dump -Fc -f cua_hang.dump cua_hang
```

- `-Fc` chọn định dạng custom: file đã nén, và cho phép chọn từng bảng lúc khôi phục.
- `-f` là tên file ghi ra.
- `cua_hang` ở cuối là tên database.

`pg_dump` chép dữ liệu đúng tại một thời điểm, lúc nó bắt đầu. Mọi người vẫn đọc và ghi bình thường trong khi nó chạy.

Không có `-Fc` thì kết quả là một file SQL đọc được bằng mắt. File đó nạp bằng `psql`, không dùng được với `pg_restore`.

## pg_restore: dựng lại

```bash
createdb cua_hang_thu
pg_restore -d cua_hang_thu cua_hang.dump
```

Dòng đầu tạo một database trống. Dòng sau nạp dữ liệu vào đó. Chạy xong mà không in ra gì là thành công.

| Tùy chọn | Làm gì |
|---|---|
| `--list` | Xem trong file có gì, không khôi phục |
| `-t products` | Chỉ lấy một bảng, không kèm khóa và index |
| `--clean --if-exists` | Xóa bảng cũ trước khi tạo lại |
| `--no-owner` | Bỏ qua chủ sở hữu cũ của bảng |
| `--exit-on-error` | Gặp lỗi thì dừng |
| `-j 4` | Chạy bốn việc song song |

Mặc định `pg_restore` gặp lỗi vẫn chạy tiếp, cuối cùng mới báo có bao nhiêu lỗi bị bỏ qua. Vì vậy hãy đọc dòng cuối.

## pg_dumpall: chép cả role

**Role** là tài khoản trong PostgreSQL. Role thuộc về cả server, không thuộc database nào, nên `pg_dump` không chép chúng.

```bash
pg_dumpall --globals-only > roles.sql
```

Thiếu file này, dữ liệu vẫn khôi phục được nhưng tài khoản và mật khẩu phải tạo lại bằng tay. File có chứa mật khẩu đã băm, nên cất cẩn thận.

## Khôi phục tới một thời điểm

`pg_dump` chạy lúc 2 giờ sáng, 3 giờ chiều có người xóa nhầm bảng. Khôi phục bản đó thì mất 13 giờ dữ liệu.

**PITR** (Point-In-Time Recovery) là khôi phục về đúng một thời điểm bạn chọn, ví dụ 14 giờ 59 phút. Nó cần hai thứ:

1. Một bản sao lưu vật lý, tạo bằng `pg_basebackup`.
2. Toàn bộ WAL từ lúc đó về sau, được chép liên tục sang nơi khác. WAL là nhật ký ghi mọi thay đổi, đã học ở bài [MVCC và WAL](/co-so-du-lieu/mvcc-va-wal).

```flow
base: Bản sao lưu 2 giờ (storage) @ 0,0
wal: WAL đã cất (storage) @ 0,1
new*: Server mới (database) @ 1.6,0.5 | dữ liệu lúc 14:59
base -> new: 1. chép về
wal -> new: 2. làm lại tới 14:59
caption: Server mới bắt đầu từ bản 2 giờ, rồi làm lại các thay đổi và dừng trước lúc xóa nhầm.
```

Tự dựng PITR khá nhiều bước. Các dịch vụ database trên cloud thường có sẵn, còn tự vận hành thì hay dùng công cụ như pgBackRest.

## RPO và RTO

Hai con số cần hỏi trước khi chọn cách sao lưu:

- **RPO** (Recovery Point Objective): chấp nhận mất nhiều nhất bao nhiêu dữ liệu, tính bằng thời gian.
- **RTO** (Recovery Time Objective): chấp nhận ngừng chạy nhiều nhất bao lâu.

| Cách làm | Có thể mất |
|---|---|
| `pg_dump` mỗi đêm | Tới một ngày dữ liệu |
| Bản vật lý kèm WAL chép liên tục | Chỉ phần WAL chưa kịp chép đi |

RTO chỉ biết được khi bạn khôi phục thử và bấm giờ.

## Quy tắc 3-2-1

- **3** bản dữ liệu: bản chính và hai bản sao.
- **2** loại nơi lưu khác nhau.
- **1** bản đặt ở địa điểm khác.

Bản sao nằm cùng ổ đĩa với database thì mất cùng lúc với nó. Bản sao mà tài khoản của ứng dụng xóa được cũng chưa an toàn.

## Phải thử khôi phục

File sao lưu có thể thiếu bảng, bị cắt giữa chừng, hoặc lệnh chạy tự động đã hỏng từ lâu mà không ai biết. Cách duy nhất để chắc chắn là khôi phục nó vào một database thử, theo lịch định kỳ, rồi kiểm tra dữ liệu.

## Thực hành

Ta sẽ xóa hẳn một database rồi lấy lại. Database bị xóa là bản thử `cua_hang_thu`, không phải bản chính.

**Bước 1.** Sao lưu, rồi tạo database thử từ bản sao:

```bash
pg_dump -Fc -f cua_hang.dump cua_hang
createdb cua_hang_thu
pg_restore -d cua_hang_thu cua_hang.dump
```

Nếu đã tạo `cua_hang_thu` ở phần trên thì chạy `dropdb cua_hang_thu` trước.

**Bước 2.** Đếm dòng trong database thử và ghi lại:

```bash
psql -d cua_hang_thu -c "SELECT (SELECT COUNT(*) FROM products) AS products,
  (SELECT COUNT(*) FROM orders) AS orders,
  (SELECT COUNT(*) FROM order_items) AS order_items;"
```

```text
 products | orders | order_items
----------+--------+-------------
       12 |     10 |          17
(1 row)
```

**Bước 3.** Xóa hẳn database thử. Đọc kỹ tên trước khi nhấn Enter, lệnh này không hỏi lại:

```bash
dropdb cua_hang_thu
psql -d cua_hang_thu
```

Lệnh thứ hai báo lỗi có dòng này, tức là đã mất thật:

```text
FATAL:  database "cua_hang_thu" does not exist
```

**Bước 4.** Khôi phục:

```bash
createdb cua_hang_thu
pg_restore -d cua_hang_thu cua_hang.dump
```

**Bước 5.** Chạy lại câu đếm ở bước 2. Kết quả phải giống hệt: 12, 10, 17.

**Bước 6.** Thử nạp lần nữa vào database đã có dữ liệu:

```bash
pg_restore -d cua_hang_thu cua_hang.dump
```

Rất nhiều lỗi hiện ra, vì các bảng đã có sẵn. Dòng cuối cùng:

```text
pg_restore: warning: errors ignored on restore: 21
```

Thêm `--clean --if-exists` thì chạy được, vì nó xóa bảng cũ trước. Xong thì dọn bằng `dropdb cua_hang_thu`.

## Ghi nhớ

- `pg_dump -Fc` để sao lưu một database, `pg_restore` để dựng lại. Role thì cần `pg_dumpall --globals-only`.
- Muốn quay về một thời điểm bất kỳ thì cần bản vật lý và WAL.
- Giữ ít nhất một bản ở nơi khác.
- Bản sao lưu chưa từng khôi phục thử thì chưa đáng tin.

## Tự kiểm tra

<details>
<summary>1. Bạn sao lưu mỗi đêm bằng `pg_dump`. Sếp muốn mất nhiều nhất 5 phút dữ liệu. Có đạt không?</summary>

Không. Cách này có thể mất tới một ngày. Cần bản sao lưu vật lý kèm WAL được chép liên tục sang nơi khác.
</details>

<details>
<summary>2. Vì sao dữ liệu khôi phục đủ mà ứng dụng vẫn không đăng nhập được vào database trên server mới?</summary>

Có thể vì role chưa được tạo. `pg_dump` không chép role, phải chép riêng bằng `pg_dumpall --globals-only`.
</details>

<details>
<summary>3. File sao lưu nằm cùng ổ đĩa với database. Nó giúp được khi nào và không giúp được khi nào?</summary>

Giúp được khi xóa nhầm bảng hay dòng. Không giúp được khi hỏng ổ đĩa hoặc mất cả máy, vì bản sao mất theo.
</details>
