---
title: "Phân quyền và bảo mật"
seoTitle: "Phân quyền PostgreSQL: role, GRANT, REVOKE và chống SQL injection"
description: "Tạo role và cấp quyền tối thiểu trong PostgreSQL, chống SQL injection bằng truy vấn tham số hóa, và mã hóa dữ liệu."
hint: "role, GRANT, SQL injection"
group: "administration"
order: 32
stage: 5
---

## Khái niệm

**Phân quyền** là quy định ai được làm gì với dữ liệu nào. Trong database, "làm gì" là đọc, thêm, sửa, xóa. "Dữ liệu nào" là từng bảng, có khi từng cột.

Bảo mật database gồm ba phần, mỗi phần chặn một kiểu rủi ro:

| Phần | Chặn điều gì |
|---|---|
| Phân quyền | Tài khoản làm quá việc của nó |
| Truy vấn tham số hóa | Người dùng chèn lệnh SQL qua ô nhập |
| Mã hóa | Kẻ khác đọc trộm trên đường truyền hoặc trên ổ đĩa |

## Role

**Role** là một tài khoản hoặc một nhóm trong PostgreSQL. Role có thuộc tính `LOGIN` thì đăng nhập được.

Hai loại đặc biệt:

- **Superuser** bỏ qua mọi kiểm tra quyền. `postgres` thường là role này.
- **Chủ sở hữu** (owner) là role tạo ra bảng, có mọi quyền trên bảng đó.

Tạo hai role, một cho ứng dụng, một cho người chỉ xem:

```sql
CREATE ROLE cua_hang_app LOGIN PASSWORD 'doi-mat-khau-nay';
CREATE ROLE cua_hang_xem LOGIN PASSWORD 'doi-mat-khau-kia';
```

Role thuộc về **cả server**, không thuộc riêng một database. Vì vậy cuối bài có bước xóa chúng.

## GRANT: cấp quyền

Role mới chưa đọc được bảng nào. `SET ROLE` cho phép superuser đóng vai một role khác để thử, `RESET ROLE` trở lại role ban đầu:

```sql
SET ROLE cua_hang_xem;
SELECT COUNT(*) FROM products;
RESET ROLE;
```

```text
SET
ERROR:  permission denied for table products
RESET
```

`GRANT` cấp quyền. Câu dưới cho đọc hai bảng, rồi thử đọc và thử sửa:

```sql
GRANT SELECT ON categories, products TO cua_hang_xem;

SET ROLE cua_hang_xem;
SELECT COUNT(*) FROM products;
UPDATE products SET price = 1 WHERE id = 1;
RESET ROLE;
```

```text
GRANT
SET
 count
-------
    12
(1 row)

ERROR:  permission denied for table products
RESET
```

Đọc được, sửa thì bị từ chối. Quyền nào chưa cấp thì không có.

Có thể cấp theo cột. Câu này cho xem tên khách nhưng giấu email:

```sql
GRANT SELECT (id, name) ON customers TO cua_hang_xem;

SET ROLE cua_hang_xem;
SELECT id, name FROM customers WHERE id <= 2 ORDER BY id;
SELECT email FROM customers;
RESET ROLE;
```

```text
GRANT
SET
 id | name
----+------
  1 | An
  2 | Bình
(2 rows)

ERROR:  permission denied for table customers
RESET
```

## REVOKE: thu lại quyền

```sql
REVOKE SELECT ON products FROM cua_hang_xem;

SET ROLE cua_hang_xem;
SELECT COUNT(*) FROM products;
RESET ROLE;
```

```text
REVOKE
SET
ERROR:  permission denied for table products
RESET
```

## Quyền tối thiểu cho ứng dụng

**Quyền tối thiểu** (least privilege) là chỉ cấp đúng những quyền cần cho công việc. Khi ứng dụng bị chiếm, kẻ tấn công cũng chỉ có chừng đó quyền.

```flow
migration: Người đổi bảng (client) @ 0,0
app*: Ứng dụng (service) @ 0,1
report: Báo cáo (client) @ 0,2
db: PostgreSQL (database) @ 2,1
migration -> db: role chủ sở hữu
app -> db: đọc, thêm, sửa
report -> db: chỉ đọc
caption: Mỗi việc dùng một role riêng. Ứng dụng không dùng role chủ sở hữu.
```

Cửa hàng không xóa đơn, chỉ đổi trạng thái sang `cancelled`. Vậy ứng dụng không cần `DELETE`:

```sql
GRANT SELECT ON categories, products TO cua_hang_app;
GRANT SELECT, INSERT, UPDATE ON customers, orders, order_items TO cua_hang_app;

SET ROLE cua_hang_app;
UPDATE orders SET status = 'cancelled' WHERE id = 9;
DELETE FROM orders WHERE id = 9;
DROP TABLE orders;
RESET ROLE;
```

```text
GRANT
GRANT
SET
UPDATE 1
ERROR:  permission denied for table orders
ERROR:  must be owner of table orders
RESET
```

Đừng để ứng dụng kết nối bằng `postgres`. Superuser không bị chặn ở bất kỳ câu nào bên trên.

`GRANT` trên bảng chỉ áp dụng cho bảng đang có. Tạo bảng mới thì phải cấp thêm quyền.

Từ PostgreSQL 15, role thường không còn tự tạo được bảng trong `public`, nơi chứa bảng mặc định. Bản 14 trở về trước thì vẫn tạo được.

Khi có nhiều người cùng quyền, dùng role làm nhóm. `GRANT cua_hang_xem TO lan` cho role `lan` mọi quyền của `cua_hang_xem`.

## SQL injection

**SQL injection** là lỗi khi chữ người dùng nhập vào bị chạy như một phần của câu lệnh SQL. Nguyên nhân là ứng dụng ghép chuỗi để tạo câu lệnh.

Giả sử ứng dụng tìm khách theo email bằng cách ghép:

```text
"SELECT id, name FROM customers WHERE email = '" + email + "'"
```

Kẻ tấn công nhập `x' OR '1'='1`. Dấu nháy đầu tiên đóng chuỗi lại, phần sau thành điều kiện SQL:

```sql
SELECT id, name FROM customers WHERE email = 'x' OR '1'='1' ORDER BY id;
```

```text
 id | name
----+-------
  1 | An
  2 | Bình
  3 | Chi
  4 | Dũng
  5 | Giang
  6 | Hà
(6 rows)
```

`'1'='1'` luôn đúng, nên cả bảng khách bị lộ.

### Cách chặn: truy vấn tham số hóa

**Truy vấn tham số hóa** (parameterized query) gửi câu lệnh và giá trị thành hai phần riêng. Trong câu lệnh chỉ có chỗ trống `$1`. Database hiểu câu lệnh trước, rồi mới nhận giá trị, nên giá trị không thể biến thành lệnh.

`PREPARE` và `EXECUTE` cho thấy điều đó ngay trong psql:

```sql
PREPARE tim_khach (text) AS
SELECT id, name FROM customers WHERE email = $1;

EXECUTE tim_khach ('an@example.com');
EXECUTE tim_khach ('x'' OR ''1''=''1');
```

```text
PREPARE
 id | name
----+------
  1 | An
(1 row)

 id | name
----+------
(0 rows)
```

Lần sau nhập đúng chuỗi tấn công (`''` là cách viết một dấu nháy trong chuỗi SQL). Database đi tìm một email có nội dung y như vậy, và không thấy ai.

Trong ứng dụng, thư viện kết nối làm việc này. Bạn viết chỗ trống như `$1` hoặc `?`, rồi truyền giá trị riêng. Hai điều cần nhớ:

- Đừng tự thay dấu nháy bằng tay. Rất dễ sót trường hợp.
- Tham số chỉ thay được **giá trị**. Tên cột để sắp xếp thì phải chọn từ danh sách cho phép trong code.

## Mã hóa

**Mã hóa** (encryption) là biến dữ liệu thành dạng không đọc được nếu thiếu khóa giải mã. Có hai chỗ cần xét.

**Khi truyền:** dữ liệu đi qua mạng giữa ứng dụng và database. PostgreSQL dùng SSL (tên mới là TLS). Server phải bật `ssl = on`, mặc định là tắt. Phía ứng dụng chọn bằng `sslmode` trong chuỗi kết nối:

| `sslmode` | Mã hóa | Kiểm tra đúng server |
|---|---|---|
| `disable` | Không | Không |
| `prefer` (mặc định của psql) | Nếu server có | Không |
| `require` | Có | Không |
| `verify-full` | Có | Có, cần file chứng chỉ gốc |

Kết nối qua Internet nên dùng `verify-full`, vì `require` vẫn có thể nối nhầm vào server giả.

**Khi lưu:** dữ liệu nằm trên ổ đĩa. PostgreSQL không có sẵn chức năng mã hóa toàn bộ dữ liệu, nên thường mã hóa cả ổ đĩa ở hệ điều hành hoặc ở nhà cung cấp cloud. Nhớ mã hóa cả [bản sao lưu](/co-so-du-lieu/sao-luu). Cách này chặn người lấy được ổ đĩa, không chặn người đã đăng nhập được vào database.

Mật khẩu của người dùng thì không mã hóa, mà **băm** (hash), tức biến thành chuỗi không đảo ngược lại được. Cách làm có ở bài [Đăng nhập và phân quyền](/backend/dang-nhap-va-phan-quyen).

## Dọn dẹp

Role còn quyền trên bảng thì chưa xóa được. `DROP OWNED` thu mọi quyền của role trong database hiện tại, và **xóa luôn** các bảng mà role đó sở hữu. Hai role này không sở hữu bảng nào, nên dữ liệu vẫn còn. Câu đầu trả đơn 9 về trạng thái cũ.

```sql
UPDATE orders SET status = 'pending' WHERE id = 9;
DROP OWNED BY cua_hang_app, cua_hang_xem;
DROP ROLE cua_hang_app, cua_hang_xem;
```

```text
UPDATE 1
DROP OWNED
DROP ROLE
```

## Ghi nhớ

- Role mới không đọc được bảng nào. `GRANT` cấp quyền, `REVOKE` thu lại.
- Ứng dụng dùng role riêng với quyền tối thiểu, không dùng superuser.
- Luôn truyền giá trị bằng tham số, không ghép chuỗi thành câu SQL.
- Mã hóa đường truyền bằng SSL, mã hóa ổ đĩa và bản sao lưu.

## Tự kiểm tra

<details>
<summary>1. Ứng dụng đã dùng truy vấn tham số hóa. Có cần giới hạn quyền của role nữa không?</summary>

Có. Chỉ cần một câu ghép chuỗi bị sót, hoặc mật khẩu database bị lộ, thì quyền hẹp giúp giảm thiệt hại.
</details>

<details>
<summary>2. Người làm báo cáo cần xem đơn hàng nhưng không được sửa. Viết lệnh gì?</summary>

`GRANT SELECT ON orders, order_items TO ten_role;`. Không cấp `INSERT`, `UPDATE`, `DELETE` thì role đó không sửa được.
</details>

<details>
<summary>3. Ổ đĩa đã mã hóa. Dữ liệu đi từ ứng dụng tới database có an toàn không?</summary>

Chưa. Mã hóa ổ đĩa chỉ bảo vệ dữ liệu khi lưu. Đường truyền cần SSL.
</details>
