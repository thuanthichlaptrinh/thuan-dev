---
title: "SQL cơ bản"
seoTitle: "SQL cơ bản cho người mới: SELECT, WHERE, JOIN, GROUP BY, INSERT, UPDATE"
description: "Các lệnh SQL dùng nhiều nhất, mỗi lệnh một ý nghĩa và một câu mẫu ngắn: SELECT, WHERE, JOIN, GROUP BY, INSERT, UPDATE, DELETE."
hint: "SELECT, WHERE, JOIN, GROUP BY"
group: "data"
order: 19
stage: 1
---

## Khái niệm

**SQL** là ngôn ngữ để làm việc với database quan hệ. Bạn nói **muốn lấy gì**, database tự tìm cách lấy.

Một câu SQL đọc gần giống tiếng Anh và kết thúc bằng dấu chấm phẩy. Từ khóa thường viết hoa cho dễ nhìn, viết thường vẫn chạy.

Chưa rõ bảng, dòng, khóa là gì thì đọc [Database là gì](/backend/database-la-gi) trước. Các câu mẫu dùng hai bảng sau.

`users`:

| id | name | city |
|---|---|---|
| 1 | An | Hà Nội |
| 2 | Bình | Đà Nẵng |
| 3 | Chi | Hà Nội |

`posts`:

| id | title | user_id |
|---|---|---|
| 10 | Bài đầu tiên | 1 |
| 11 | Học SQL | 1 |
| 12 | Du lịch | 2 |

## SELECT: lấy dữ liệu

`SELECT` chọn cột, `FROM` chọn bảng.

```sql
SELECT name, city FROM users;
```

Dấu `*` nghĩa là mọi cột: `SELECT * FROM users`. Tiện khi xem thử, còn trong ứng dụng nên ghi rõ các cột cần lấy.

## WHERE: lọc dòng

`WHERE` chỉ giữ những dòng thỏa điều kiện.

```sql
SELECT name FROM users WHERE city = 'Hà Nội';
```

Kết quả là An và Chi. Nối nhiều điều kiện bằng `AND` hoặc `OR`.

## ORDER BY và LIMIT: sắp xếp, giới hạn

`ORDER BY` sắp xếp, thêm `DESC` để xếp từ lớn tới nhỏ. `LIMIT` lấy một số dòng đầu.

```sql
SELECT title FROM posts ORDER BY id DESC LIMIT 2;
```

Kết quả là hai bài mới nhất: Du lịch và Học SQL.

## JOIN: nối bảng

`JOIN` ghép các dòng của hai bảng có liên quan với nhau. Phần sau `ON` cho biết ghép theo cột nào.

```sql
SELECT users.name, posts.title
FROM users
JOIN posts ON posts.user_id = users.id;
```

| Loại | Giữ lại |
|---|---|
| `INNER JOIN`, viết tắt `JOIN` | Chỉ những dòng ghép được ở cả hai bảng |
| `LEFT JOIN` | Mọi dòng của bảng bên trái |
| `RIGHT JOIN` | Mọi dòng của bảng bên phải |

Câu trên không có Chi, vì Chi chưa viết bài nào. Đổi thành `LEFT JOIN` thì Chi xuất hiện, với tên bài để trống.

## GROUP BY và HAVING: gom nhóm

`GROUP BY` gom các dòng giống nhau thành một nhóm, để đếm hoặc tính tổng từng nhóm.

```sql
SELECT city, COUNT(*) FROM users GROUP BY city;
```

Kết quả: Hà Nội 2, Đà Nẵng 1. Các hàm hay dùng là `COUNT` (đếm), `SUM` (tổng), `AVG` (trung bình), `MIN` và `MAX`.

`HAVING` lọc nhóm, còn `WHERE` lọc dòng trước khi gom.

```sql
SELECT city, COUNT(*) FROM users GROUP BY city HAVING COUNT(*) > 1;
```

Kết quả chỉ còn Hà Nội.

## INSERT, UPDATE, DELETE: thêm, sửa, xóa

```sql
INSERT INTO users (id, name, city) VALUES (4, 'Dũng', 'Huế');
UPDATE users SET city = 'Cần Thơ' WHERE id = 4;
DELETE FROM users WHERE id = 4;
```

**Luôn có `WHERE` khi sửa và xóa.** Thiếu nó, lệnh áp dụng cho mọi dòng trong bảng.

## Thực hành

Làm phần đầu của [PostgreSQL Exercises](https://pgexercises.com/), chạy ngay trên trình duyệt, không cần cài gì.

## Ghi nhớ

- `SELECT` chọn cột, `WHERE` lọc dòng, `JOIN` nối bảng, `GROUP BY` gom nhóm.
- Sửa và xóa luôn phải có `WHERE`.

Bài tiếp theo: [Thiết kế bảng](/backend/thiet-ke-bang). Khi đã viết quen tay, đọc [SQL cần biết](/backend/sql-can-biet) để tránh các lỗi hay gặp.

## Tự kiểm tra

<details>
<summary>1. `WHERE` và `HAVING` khác nhau thế nào?</summary>

`WHERE` lọc từng dòng trước khi gom nhóm. `HAVING` lọc các nhóm sau khi gom.
</details>

<details>
<summary>2. Muốn liệt kê mọi người dùng, kể cả người chưa có bài viết, thì dùng loại JOIN nào?</summary>

`LEFT JOIN`, với bảng `users` ở bên trái.
</details>

<details>
<summary>3. Chạy `DELETE FROM users;` thì chuyện gì xảy ra?</summary>

Mọi dòng trong bảng `users` bị xóa, vì không có `WHERE`.
</details>
