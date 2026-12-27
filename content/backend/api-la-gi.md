---
title: "API là gì"
seoTitle: "API là gì? REST API và JSON giải thích cho người mới"
description: "Khái niệm API, REST và JSON, cách đặt đường dẫn theo REST và vì sao frontend cần API để làm việc với backend."
hint: "API, REST và JSON"
group: "foundation"
order: 2
stage: 0
---

## Khái niệm

**API** là cách để hai chương trình nói chuyện với nhau. Nó quy định: gọi được những việc gì, gửi lên thông tin gì, nhận về cái gì. Tên đầy đủ là Application Programming Interface.

Trong web, API thường là các đường dẫn mà backend mở ra cho frontend gọi, qua [HTTP](/backend/http-la-gi). Mỗi đường dẫn như vậy gọi là một **endpoint**.

Bên gọi chỉ cần biết cách gọi, không cần biết bên trong làm thế nào.

## Vì sao cần API

- **Tách frontend và backend.** Mỗi bên sửa phần của mình, miễn là API không đổi.
- **Dùng chung.** Web, iPhone và Android cùng gọi một API.
- **Kết nối với bên khác.** Bản đồ, thanh toán, thời tiết đều cung cấp API để ứng dụng khác dùng.

## REST là gì

**REST** là một kiểu thiết kế API. API làm theo kiểu này gọi là **RESTful API**. REST không phải phần mềm và không cần cài đặt.

Hai ý chính cho người mới:

1. **Đường dẫn chỉ tên của tài nguyên.** Tài nguyên là thứ mà API quản lý, như người dùng, bài viết, sản phẩm.
2. **Method chỉ hành động.** Xem, tạo, sửa hay xóa.

| Việc cần làm | Method | Đường dẫn |
|---|---|---|
| Lấy danh sách sản phẩm | `GET` | `/products` |
| Lấy sản phẩm số 5 | `GET` | `/products/5` |
| Thêm sản phẩm | `POST` | `/products` |
| Sửa sản phẩm số 5 | `PUT` hoặc `PATCH` | `/products/5` |
| Xóa sản phẩm số 5 | `DELETE` | `/products/5` |

Bốn việc tạo, đọc, sửa, xóa gọi chung là **CRUD** (Create, Read, Update, Delete).

## JSON là gì

**JSON** là một cách viết dữ liệu dạng chữ, người và máy đều đọc được. Phần lớn API web dùng JSON để gửi và nhận dữ liệu.

JSON gồm các cặp *tên: giá trị*:

```json
{
  "id": 5,
  "name": "Bàn phím",
  "inStock": true,
  "colors": ["đen", "trắng"]
}
```

| Kiểu giá trị | Ví dụ |
|---|---|
| Chữ, đặt trong dấu ngoặc kép | `"Bàn phím"` |
| Số | `5` |
| Đúng hoặc sai | `true`, `false` |
| Danh sách | `["đen", "trắng"]` |
| Đối tượng, gồm các cặp bên trong | `{ "id": 5 }` |
| Không có giá trị | `null` |

## Ví dụ

Ứng dụng muốn hiện trang của sản phẩm số 5:

1. Frontend gửi `GET /products/5`.
2. Backend tìm sản phẩm số 5 trong database.
3. Có thì trả mã 200 kèm JSON như trên. Không có thì trả mã 404.
4. Frontend đọc JSON rồi hiện tên, màu và nút mua.

## Ghi nhớ

- API là cách để hai chương trình nói chuyện với nhau.
- REST: đường dẫn là tên của thứ cần dùng, method là hành động.
- JSON là cách viết dữ liệu gửi qua lại.

Bài tiếp theo: [Lập trình cần biết gì](/backend/lap-trinh-can-biet). Khi bắt đầu tự làm API, đọc [Thiết kế API](/system-design/thiet-ke-api).

## Tự kiểm tra

<details>
<summary>1. Muốn lấy thông tin của người dùng số 3 theo kiểu REST thì gọi thế nào?</summary>

`GET /users/3`.
</details>

<details>
<summary>2. Đường dẫn `GET /deleteProduct/5` có theo REST không?</summary>

Không. Hành động xóa nên nằm ở method: `DELETE /products/5`. Dùng `GET` để xóa còn nguy hiểm, vì `GET` chỉ dành cho việc lấy dữ liệu.
</details>

<details>
<summary>3. API có phải lúc nào cũng dùng HTTP không?</summary>

Không. API là khái niệm chung. Thư viện trong ngôn ngữ lập trình cũng có API. Khi làm web, nói "API" thường là nói API qua HTTP.
</details>
