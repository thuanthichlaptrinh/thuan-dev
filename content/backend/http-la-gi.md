---
title: "HTTP là gì"
seoTitle: "HTTP là gì? Request, response, method và mã trạng thái"
description: "Khái niệm HTTP, request và response gồm những gì, ý nghĩa của các method và mã trạng thái 200, 400, 401, 403, 404, 500."
hint: "request, response, mã trạng thái"
group: "foundation"
order: 1
stage: 0
---

## Khái niệm

**HTTP** là bộ quy tắc để client và server trao đổi với nhau qua mạng. Tên đầy đủ là HyperText Transfer Protocol.

- **Client:** bên gửi yêu cầu, như trình duyệt hoặc ứng dụng điện thoại.
- **Server:** bên nhận yêu cầu và trả lời.
- **Request:** yêu cầu mà client gửi đi.
- **Response:** phản hồi mà server gửi lại.

```sequence
c: Client
s: Server
c -> s: request
s --> c: response
caption: Client luôn gửi trước. Mỗi request có một response.
```

## Request gồm những gì

| Phần | Nghĩa là | Ví dụ |
|---|---|---|
| **URL** | Địa chỉ của thứ cần tới | `/products/5` |
| **Method** | Muốn làm gì với nó | `GET` |
| **Header** | Thông tin kèm theo | Ngôn ngữ, loại dữ liệu, thông tin đăng nhập |
| **Body** | Dữ liệu gửi đi, không phải lúc nào cũng có | Tên và giá của sản phẩm mới |

## Các method

| Method | Ý nghĩa |
|---|---|
| `GET` | Lấy dữ liệu |
| `POST` | Tạo mới |
| `PUT` | Thay toàn bộ |
| `PATCH` | Sửa một phần |
| `DELETE` | Xóa |

## Response gồm những gì

| Phần | Nghĩa là |
|---|---|
| **Mã trạng thái** | Một con số cho biết kết quả |
| **Header** | Thông tin kèm theo, như loại dữ liệu trả về |
| **Body** | Nội dung trả về: trang web, dữ liệu, hình ảnh |

## Mã trạng thái

Chữ số đầu tiên cho biết loại kết quả:

| Nhóm | Ý nghĩa |
|---|---|
| **2xx** | Thành công |
| **3xx** | Chuyển sang địa chỉ khác |
| **4xx** | Lỗi từ phía client |
| **5xx** | Lỗi từ phía server |

Các mã gặp nhiều nhất:

| Mã | Tên | Ý nghĩa |
|---|---|---|
| 200 | OK | Thành công |
| 201 | Created | Đã tạo mới xong |
| 400 | Bad Request | Dữ liệu gửi lên sai |
| 401 | Unauthorized | Chưa đăng nhập |
| 403 | Forbidden | Đã đăng nhập nhưng không có quyền |
| 404 | Not Found | Không tìm thấy |
| 500 | Internal Server Error | Server gặp lỗi khi xử lý |

## HTTP không tự nhớ

Mỗi request độc lập với nhau. Server không tự biết request này và request trước là của cùng một người. Tính chất này gọi là **stateless**.

Vì vậy, sau khi đăng nhập, client phải gửi kèm thứ gì đó để server nhận ra mình, thường là cookie hoặc token. Bạn sẽ học ở phần đăng nhập.

## HTTPS

**HTTPS** là HTTP có mã hóa. Người khác trên đường truyền không đọc được nội dung gửi qua lại. Trang có đăng nhập hay thanh toán luôn phải dùng HTTPS, và ngày nay hầu hết trang web đều dùng.

## Ví dụ

Mở một trang web và xem các request của nó:

1. Mở trang bằng Chrome.
2. Bấm F12, hoặc Cmd + Option + I trên Mac.
3. Chọn thẻ **Network**, rồi tải lại trang.

Mỗi dòng là một request. Cột **Status** là mã trạng thái. Bấm vào một dòng để xem URL, method và header.

## Ghi nhớ

- Client gửi request, server trả response.
- Method cho biết muốn làm gì. Mã trạng thái cho biết kết quả.
- 4xx là lỗi phía client, 5xx là lỗi phía server.

Bài tiếp theo: [API là gì](/backend/api-la-gi). Muốn tìm hiểu sâu hơn về mạng, đọc [Mạng và HTTP](/system-design/mang-va-http) sau khi đã quen.

## Tự kiểm tra

<details>
<summary>1. Muốn xóa một bài viết thì dùng method nào?</summary>

`DELETE`.
</details>

<details>
<summary>2. 401 và 403 khác nhau thế nào?</summary>

401 là server chưa biết bạn là ai, cần đăng nhập. 403 là đã biết bạn là ai nhưng bạn không có quyền.
</details>

<details>
<summary>3. Trang trả về mã 500. Lỗi nằm ở phía nào?</summary>

Phía server. Nhóm 5xx nghĩa là server gặp lỗi khi xử lý.
</details>
