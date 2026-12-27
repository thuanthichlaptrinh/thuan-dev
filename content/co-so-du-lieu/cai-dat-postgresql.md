---
title: "Cài PostgreSQL và dữ liệu mẫu"
seoTitle: "Cài PostgreSQL trên Windows, macOS, Linux và dùng psql"
description: "Cài PostgreSQL, làm quen với psql và nạp cửa hàng mẫu để chạy thử mọi câu SQL trong chủ đề này."
hint: "psql, nạp cửa hàng mẫu"
group: "query"
order: 3
stage: 0
---

## Khái niệm

**PostgreSQL** là một hệ quản trị cơ sở dữ liệu quan hệ, miễn phí và mã nguồn mở. Nó gồm hai phần:

- **Server:** chạy nền, giữ dữ liệu và trả lời câu hỏi. Mặc định nghe ở cổng 5432.
- **Client:** chương trình bạn dùng để gửi câu lệnh tới server. `psql` là client dòng lệnh đi kèm PostgreSQL.

Một server chứa được nhiều database. Mỗi dự án thường có một database riêng.

## Cài đặt

**Windows:** tải bộ cài ở [postgresql.org/download/windows](https://www.postgresql.org/download/windows/). Bộ cài hỏi mật khẩu cho người dùng `postgres`, hãy ghi lại. Cài xong thì mở chương trình **SQL Shell (psql)**.

**macOS:** dùng Homebrew.

```bash
brew install postgresql@18
brew services start postgresql@18
```

Bản có số phiên bản không tự thêm `psql` vào đường dẫn. Cài xong, Homebrew in ra lệnh cần chạy để thêm, ở phần `Caveats`.

**Ubuntu, Debian:**

```bash
sudo apt update
sudo apt install postgresql
sudo -u postgres createuser --superuser "$USER"
```

Dòng cuối tạo một người dùng PostgreSQL trùng tên với bạn, để khỏi phải gõ `sudo -u postgres` mỗi lần. Quyền superuser chỉ nên dùng trên máy cá nhân.

**Chưa muốn cài gì?** Mở [pglite.dev/repl](https://pglite.dev/repl/), một PostgreSQL chạy ngay trong trình duyệt. Chép nội dung [file dữ liệu mẫu](https://thuan-dev-note.vercel.app/co-so-du-lieu/cua-hang.sql) vào đó rồi học luôn. Tải lại trang có thể mất dữ liệu, và một số bài về sau cần PostgreSQL cài trên máy.

## Tạo cửa hàng mẫu

Ba lệnh này tạo database tên `cua_hang`, tải file dữ liệu về và nạp vào:

```bash
createdb cua_hang
curl -O https://thuan-dev-note.vercel.app/co-so-du-lieu/cua-hang.sql
psql -d cua_hang -f cua-hang.sql
```

Trên Windows, tải file bằng trình duyệt. Trong SQL Shell gõ `CREATE DATABASE cua_hang;`, vào database đó bằng `\c cua_hang`, rồi nạp bằng `\i 'C:/Users/ten-ban/Downloads/cua-hang.sql'`. Dùng dấu `/`, không dùng `\`.

File này xóa các bảng cũ rồi tạo lại. Lỡ làm hỏng dữ liệu khi thực hành thì chạy lại lệnh cuối.

## Dùng psql

Vào database vừa tạo:

```bash
psql cua_hang
```

Dấu nhắc đổi thành `cua_hang=#`. Từ đây bạn gõ SQL, kết thúc mỗi câu bằng dấu chấm phẩy rồi nhấn Enter.

```sql
SELECT id, name FROM categories ORDER BY id;
```

```text
 id |    name
----+------------
  1 | Điện thoại
  2 | Laptop
  3 | Phụ kiện
  4 | Đồng hồ
(4 rows)
```

Quên dấu chấm phẩy thì `psql` chờ bạn gõ tiếp, dấu nhắc thành `cua_hang-#`. Gõ `;` rồi Enter là xong.

Ngoài SQL, `psql` có các lệnh riêng bắt đầu bằng dấu `\`:

| Lệnh | Làm gì |
|---|---|
| `\l` | Liệt kê các database |
| `\c cua_hang` | Chuyển sang database khác |
| `\dt` | Liệt kê các bảng |
| `\d products` | Xem cột, kiểu và ràng buộc của một bảng |
| `\x` | Bật tắt chế độ xem mỗi cột một dòng |
| `\q` | Thoát |

```sql
\dt
```

```text
            List of relations
 Schema |    Name     | Type  |  Owner
--------+-------------+-------+----------
 public | categories  | table | postgres
 public | customers   | table | postgres
 public | order_items | table | postgres
 public | orders      | table | postgres
 public | products    | table | postgres
(5 rows)
```

Cột `Owner` hiện tên người dùng PostgreSQL của bạn.

### Cho dễ nhìn hơn

Mặc định `psql` để trống những ô không có giá trị. Gõ lệnh dưới đây để nó hiện chữ `NULL`, giống các kết quả trong bài:

```sql
\pset null NULL
```

Thích dùng giao diện thì có [pgAdmin](https://www.pgadmin.org/) hoặc [DBeaver](https://dbeaver.io/). Câu SQL giống hệt nhau.

## Khi không vào được

| Thông báo | Nguyên nhân thường gặp |
|---|---|
| `connection refused`, `No such file or directory` | Server chưa chạy |
| `role "..." does not exist` | Chưa có người dùng PostgreSQL với tên này. Thêm `-U postgres` |
| `database "..." does not exist` | Chưa tạo database, hoặc gõ sai tên |
| `password authentication failed` | Sai mật khẩu |

## Ghi nhớ

- Server giữ dữ liệu, `psql` là chương trình để nói chuyện với server.
- Câu SQL kết thúc bằng dấu chấm phẩy. Lệnh của `psql` bắt đầu bằng `\`.
- Chạy lại `cua-hang.sql` để đưa dữ liệu về ban đầu.

## Tự kiểm tra

<details>
<summary>1. Gõ xong câu lệnh, nhấn Enter mà không thấy gì. Vì sao?</summary>

Thường là thiếu dấu chấm phẩy. `psql` nghĩ câu chưa hết nên chờ. Gõ `;` rồi Enter.
</details>

<details>
<summary>2. Muốn xem bảng `orders` có những cột nào thì gõ gì?</summary>

`\d orders`. Lệnh này hiện cột, kiểu dữ liệu, khóa và ràng buộc.
</details>

<details>
<summary>3. `\dt` có phải là SQL không?</summary>

Không. Đây là lệnh riêng của `psql`, chương trình khác không hiểu. SQL thì gửi từ chương trình nào cũng được.
</details>
