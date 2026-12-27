---
title: "Backend là gì"
seoTitle: "Backend là gì? Giải thích dễ hiểu cho người mới"
description: "Khái niệm backend, frontend, database và server, nhiệm vụ của từng phần và cách chúng làm việc cùng nhau. Không cần biết lập trình."
hint: "khái niệm và nhiệm vụ"
group: "foundation"
order: 0
stage: 0
---

## Khái niệm

**Backend** là phần của ứng dụng chạy trên máy chủ, người dùng không nhìn thấy. Nó nhận yêu cầu, xử lý, rồi trả kết quả về.

Backend thường được gọi là "phía máy chủ" (server-side).

## Ba phần của một ứng dụng

| Phần | Là gì | Chạy ở đâu |
|---|---|---|
| **Frontend** | Giao diện: chữ, hình, nút bấm | Trình duyệt hoặc điện thoại của người dùng |
| **Backend** | Chương trình xử lý | Máy chủ |
| **Database** | Nơi lưu dữ liệu lâu dài | Máy chủ |

```flow
web: Frontend (client) @ 0,0 | giao diện
app*: Backend (service) @ 1,0 | xử lý
db: Database (database) @ 2,0 | lưu dữ liệu
web -> app: yêu cầu
app -> db: đọc, ghi
caption: Frontend không nói chuyện thẳng với database. Mọi thứ đi qua backend.
```

**Máy chủ** (server) là một máy tính luôn bật và nối mạng, để các máy khác gọi tới lúc nào cũng được.

## Nhiệm vụ của backend

| Nhiệm vụ | Nghĩa là |
|---|---|
| **Xử lý logic** | Tính toán và áp dụng các quy tắc của ứng dụng |
| **Làm việc với database** | Lưu, tìm, sửa và xóa dữ liệu |
| **Xác thực** | Biết người đang dùng là ai |
| **Phân quyền** | Biết người đó được làm những gì |
| **Trả dữ liệu** | Gửi kết quả về cho frontend hiển thị |
| **Bảo mật và hiệu năng** | Giữ dữ liệu an toàn, trả lời nhanh khi có nhiều người dùng |

## Cách hoạt động

Mỗi lần người dùng bấm vào thứ gì đó cần dữ liệu, bốn bước sau diễn ra:

1. Frontend gửi một **yêu cầu** (request) tới backend.
2. Backend kiểm tra yêu cầu có hợp lệ không, rồi xử lý.
3. Backend đọc hoặc ghi database nếu cần.
4. Backend gửi lại **phản hồi** (response), frontend hiện kết quả ra màn hình.

Kiểu làm việc này gọi là mô hình **client, server**: một bên hỏi (client), một bên trả lời (server).

## Vì sao cần backend

- **Dữ liệu dùng chung.** Nhiều người cùng xem và cùng sửa, nên dữ liệu phải ở một nơi chung.
- **Bảo mật.** Người dùng sửa được những gì nằm trên máy của họ, nhưng không sửa được máy chủ. Vì vậy việc kiểm tra quan trọng phải nằm ở backend.
- **Dữ liệu không mất.** Đổi điện thoại, đăng nhập lại là thấy đủ.

Ứng dụng không có dữ liệu chung, như máy tính bỏ túi, thì không cần backend.

## Backend được làm bằng gì

| Thành phần | Ví dụ |
|---|---|
| Ngôn ngữ lập trình | Java, C#, PHP, JavaScript, Python |
| Framework: bộ khung làm sẵn các phần hay lặp lại | Spring Boot, ASP.NET Core, Laravel, Express.js, Django |
| Database | PostgreSQL, MySQL, SQL Server |

Mỗi thứ chỉ cần chọn một để bắt đầu.

## Ví dụ

Đăng nhập một mạng xã hội:

1. Bạn gõ email và mật khẩu, bấm Đăng nhập. Đây là **frontend**.
2. **Backend** nhận hai thông tin đó, tìm tài khoản trong **database** và kiểm tra mật khẩu.
3. Đúng thì backend trả về "thành công" kèm tên và ảnh của bạn. Sai thì trả về thông báo lỗi.
4. Frontend hiện trang chủ hoặc hiện lỗi.

## Ghi nhớ

- Frontend là phần nhìn thấy, backend là phần xử lý, database là nơi lưu.
- Client hỏi, server trả lời.

Bài tiếp theo: [HTTP là gì](/backend/http-la-gi), cách hai bên hỏi và trả lời nhau.

## Tự kiểm tra

<details>
<summary>1. Màu nút bấm và danh sách bạn bè: thứ nào do frontend lo, thứ nào lấy từ backend?</summary>

Màu nút là giao diện, do frontend lo. Danh sách bạn bè là dữ liệu, backend lấy từ database rồi trả về.
</details>

<details>
<summary>2. Xác thực và phân quyền khác nhau thế nào?</summary>

Xác thực trả lời "bạn là ai". Phân quyền trả lời "bạn được làm gì".
</details>

<details>
<summary>3. Vì sao frontend không nên nói chuyện thẳng với database?</summary>

Vì khi đó máy của người dùng phải giữ mật khẩu database, và không còn nơi nào kiểm tra trước khi dữ liệu bị đọc hoặc sửa.
</details>
