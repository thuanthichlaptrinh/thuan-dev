---
title: "Database là gì"
seoTitle: "Database là gì? Bảng, khóa chính, khóa ngoại, SQL, index, transaction"
description: "Các khái niệm cần biết về database: bảng, dòng, cột, khóa chính, khóa ngoại, các loại quan hệ, SQL, ràng buộc, index và transaction."
hint: "bảng, khóa, quan hệ, SQL"
group: "data"
order: 18
stage: 1
---

## Khái niệm

**Database**, hay cơ sở dữ liệu, là nơi lưu dữ liệu có tổ chức, để tìm và sửa được nhanh chóng. Tắt chương trình thì dữ liệu vẫn còn.

Phần mềm quản lý database gọi là **hệ quản trị cơ sở dữ liệu**, viết tắt là DBMS. PostgreSQL, MySQL và SQL Server là ba tên hay gặp.

## Hai loại chính

| Loại | Lưu dữ liệu dạng | Ví dụ |
|---|---|---|
| **Quan hệ** (SQL) | Các bảng có liên kết với nhau | PostgreSQL, MySQL, SQL Server |
| **Phi quan hệ** (NoSQL) | Tài liệu, cặp khóa và giá trị, đồ thị | MongoDB, Redis |

Người mới nên học loại quan hệ trước. Phần còn lại của bài nói về loại này.

## Bảng, dòng, cột

Dữ liệu nằm trong các **bảng**. Mỗi bảng lưu một loại thứ.

Bảng `users`:

| id | name | email |
|---|---|---|
| 1 | An | `an@example.com` |
| 2 | Bình | `binh@example.com` |

- **Cột** là một loại thông tin, như tên hoặc email. Mỗi cột có một kiểu dữ liệu.
- **Dòng** là một bản ghi. Mỗi dòng ở đây là một người dùng.

## Khóa chính và khóa ngoại

- **Khóa chính** (primary key) là cột dùng để nhận ra từng dòng, không trùng và không bỏ trống. Ở bảng trên là `id`.
- **Khóa ngoại** (foreign key) là cột trỏ tới khóa chính của bảng khác.

Bảng `posts`, cột `user_id` là khóa ngoại trỏ tới `users`:

| id | title | user_id |
|---|---|---|
| 10 | Bài đầu tiên | 1 |
| 11 | Học SQL | 1 |

Nhìn vào `user_id` thì biết cả hai bài viết là của An.

## Các loại quan hệ

| Quan hệ | Nghĩa là | Ví dụ |
|---|---|---|
| **1-1** | Một dòng bên này ứng với nhiều nhất một dòng bên kia | Người dùng và hồ sơ cá nhân |
| **1-n** | Một dòng bên này ứng với nhiều dòng bên kia | Người dùng và bài viết |
| **n-n** | Nhiều dòng ứng với nhiều dòng | Bài viết và nhãn |

Quan hệ n-n cần thêm một bảng ở giữa để ghi lại từng cặp.

## SQL

**SQL** là ngôn ngữ để làm việc với database quan hệ. Bốn lệnh cơ bản:

| Lệnh | Làm gì |
|---|---|
| `SELECT` | Lấy dữ liệu |
| `INSERT` | Thêm dòng |
| `UPDATE` | Sửa dòng |
| `DELETE` | Xóa dòng |

Cách viết các lệnh này có ở bài [SQL cơ bản](/backend/sql-co-ban).

## Ràng buộc

**Ràng buộc** (constraint) là quy tắc mà database tự kiểm tra. Dữ liệu vi phạm thì bị từ chối.

| Ràng buộc | Nghĩa là |
|---|---|
| `NOT NULL` | Không được bỏ trống |
| `UNIQUE` | Không được trùng |
| `CHECK` | Phải thỏa một điều kiện, như giá không âm |
| `FOREIGN KEY` | Dòng được trỏ tới phải có thật |

## Index

**Index** là phần dữ liệu phụ giúp tìm nhanh, giống mục lục của cuốn sách. Không có index, database có thể phải xem từng dòng một.

Đổi lại, index tốn thêm chỗ và làm việc ghi chậm hơn một chút. Vì vậy chỉ thêm cho những cột hay dùng để tìm.

## Transaction và ACID

**Transaction** là nhóm nhiều thao tác thành một: hoặc tất cả cùng thành công, hoặc không có gì thay đổi.

Ví dụ chuyển tiền gồm hai bước: trừ tiền người gửi và cộng tiền người nhận. Không thể chỉ làm một nửa.

Bốn tính chất của transaction, viết tắt là **ACID**:

| Chữ | Tên | Nghĩa là |
|---|---|---|
| **A** | Atomicity | Làm hết hoặc không làm gì |
| **C** | Consistency | Dữ liệu luôn đúng các quy tắc đã đặt |
| **I** | Isolation | Các transaction chạy cùng lúc không làm rối nhau |
| **D** | Durability | Đã báo thành công thì không mất |

## Ghi nhớ

- Dữ liệu nằm trong bảng. Mỗi dòng là một bản ghi, mỗi cột là một loại thông tin.
- Khóa chính nhận ra từng dòng. Khóa ngoại nối các bảng với nhau.
- SQL là ngôn ngữ để hỏi và sửa dữ liệu.

Bài tiếp theo: [SQL cơ bản](/backend/sql-co-ban).

## Tự kiểm tra

<details>
<summary>1. Vì sao không dùng tên người dùng làm khóa chính?</summary>

Vì hai người có thể trùng tên, và tên có thể đổi. Khóa chính phải không trùng và nên giữ nguyên.
</details>

<details>
<summary>2. Một học sinh học nhiều môn, một môn có nhiều học sinh. Đây là quan hệ gì?</summary>

Quan hệ n-n. Cần một bảng ở giữa, mỗi dòng ghi một học sinh và một môn.
</details>

<details>
<summary>3. Index giúp tìm nhanh. Vì sao không thêm index cho mọi cột?</summary>

Vì index tốn chỗ, và mỗi lần thêm hay sửa dòng thì database phải cập nhật cả index.
</details>
