---
title: "Cơ sở dữ liệu là gì"
seoTitle: "Cơ sở dữ liệu là gì? DBMS, SQL và NoSQL cho người mới"
description: "Cơ sở dữ liệu là gì, khác file Excel ở đâu, hệ quản trị (DBMS) làm những việc gì, có những loại nào và nên học loại nào trước."
hint: "database, DBMS, các loại"
group: "query"
order: 1
stage: 0
---

## Khái niệm

**Cơ sở dữ liệu** (CSDL, tiếng Anh là database) là một tập dữ liệu có tổ chức, được lưu lâu dài để nhiều người và nhiều chương trình cùng dùng.

"Có tổ chức" nghĩa là dữ liệu được sắp theo một cấu trúc định trước, nhờ đó tìm và sửa được nhanh. "Lưu lâu dài" nghĩa là tắt máy thì dữ liệu vẫn còn.

Bạn dùng cơ sở dữ liệu mỗi ngày: danh bạ điện thoại, số dư ngân hàng, lịch sử mua hàng trên một trang bán hàng.

## Hệ quản trị cơ sở dữ liệu

**Hệ quản trị cơ sở dữ liệu** (DBMS, Database Management System) là phần mềm quản lý cơ sở dữ liệu. PostgreSQL, MySQL, SQL Server và Oracle là những hệ quản trị hay gặp.

Bạn không đọc hay sửa trực tiếp file dữ liệu. Bạn gửi yêu cầu cho hệ quản trị, nó làm rồi trả kết quả.

```flow
user: Bạn (client) @ 0,0
app: Ứng dụng web (service) @ 0,1
dbms*: PostgreSQL (service) @ 1,0.5 | hệ quản trị
data: Cơ sở dữ liệu (database) @ 2,0.5 | nằm trên đĩa
user -> dbms: câu lệnh SQL
app -> dbms: câu lệnh SQL
dbms -> data: đọc, ghi
caption: Mọi yêu cầu đều đi qua hệ quản trị, không ai chạm thẳng vào file dữ liệu.
```

Khi nói chuyện hằng ngày, nhiều người gọi chung cả hai là "database". Nghe "database PostgreSQL" thì hiểu là hệ quản trị PostgreSQL.

## Khác gì file Excel

Danh sách vài trăm dòng, một người dùng thì Excel là đủ. Cơ sở dữ liệu cần tới khi có nhiều người, nhiều dữ liệu, hoặc dữ liệu không được phép sai.

| | File Excel | Cơ sở dữ liệu |
|---|---|---|
| Nhiều người cùng sửa | Dễ ghi đè lên nhau | Hệ quản trị xếp thứ tự |
| Dữ liệu sai kiểu | Ô "giá" vẫn nhập được chữ | Bị từ chối |
| Hàng triệu dòng | Rất chậm hoặc không mở được | Vẫn tìm nhanh |
| Mất điện khi đang ghi | Có thể mất phần chưa lưu | Việc đã báo xong thì còn nguyên |

## Hệ quản trị làm những việc gì

- **Lưu và tìm:** nhận câu hỏi như "các đơn hàng tháng 3" và trả về đúng dòng cần.
- **Giữ dữ liệu đúng:** bạn đặt quy tắc một lần, ví dụ giá không được âm. Dữ liệu vi phạm không vào được.
- **Cho nhiều người dùng cùng lúc:** hai người mua món hàng cuối cùng thì chỉ một người mua được, nếu ứng dụng dùng đúng cách.
- **Phân quyền:** ai được xem, ai được sửa.
- **Chống mất dữ liệu:** ghi lại mọi thay đổi để phục hồi sau sự cố.

Mỗi việc này là một phần trong [lộ trình](/co-so-du-lieu/lo-trinh).

## Các loại cơ sở dữ liệu

| Loại | Dữ liệu có dạng | Ví dụ |
|---|---|---|
| **Quan hệ** | Các bảng nối với nhau | PostgreSQL, MySQL, SQL Server |
| **Key-value** | Từng cặp khóa và giá trị | Redis |
| **Document** | Tài liệu giống JSON | MongoDB |
| **Wide-column** | Dòng rất nhiều, chia ra nhiều máy | Cassandra |
| **Graph** | Điểm và đường nối | Neo4j |

Loại đầu tiên dùng ngôn ngữ **SQL**. Bốn loại sau thường gọi chung là **NoSQL**.

**Nên học loại quan hệ trước.** Phần lớn ứng dụng dùng nó, và các khái niệm của nó giúp bạn hiểu những loại còn lại nhanh hơn. Chủ đề này dùng PostgreSQL vì nó miễn phí, bám sát chuẩn SQL và có tài liệu tốt.

## SQL là gì

**SQL** (Structured Query Language) là ngôn ngữ để làm việc với cơ sở dữ liệu quan hệ. Bạn mô tả **muốn lấy gì**, hệ quản trị tự tìm cách lấy.

Ví dụ, câu dưới đây lấy tên các khách ở Hà Nội:

```sql
SELECT name FROM customers WHERE city = 'Hà Nội' ORDER BY id;
```

```text
 name
------
 An
 Chi
 Hà
(3 rows)
```

Chưa cần hiểu từng chữ. Các bài sau đi từng phần một.

## Ghi nhớ

- Cơ sở dữ liệu là dữ liệu có tổ chức. Hệ quản trị là phần mềm quản lý nó.
- Dùng cơ sở dữ liệu khi có nhiều người, nhiều dữ liệu, hoặc dữ liệu không được sai.
- Học loại quan hệ và SQL trước, NoSQL sau.

## Tự kiểm tra

<details>
<summary>1. PostgreSQL là cơ sở dữ liệu hay hệ quản trị cơ sở dữ liệu?</summary>

Là hệ quản trị, tức phần mềm. Một PostgreSQL quản lý được nhiều cơ sở dữ liệu khác nhau.
</details>

<details>
<summary>2. Danh sách 50 thành viên câu lạc bộ, một người quản lý. Có cần cơ sở dữ liệu không?</summary>

Chưa cần. Một file bảng tính là đủ. Khi có nhiều người cùng sửa hoặc có ứng dụng đọc dữ liệu này thì mới nên chuyển.
</details>

<details>
<summary>3. Vì sao ứng dụng không tự đọc ghi thẳng vào file dữ liệu?</summary>

Vì khi đó ứng dụng phải tự lo mọi thứ: hai người ghi cùng lúc, mất điện giữa chừng, tìm nhanh, phân quyền. Hệ quản trị đã làm sẵn những việc này.
</details>
