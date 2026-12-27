---
title: "Mô hình quan hệ"
seoTitle: "Mô hình quan hệ: bảng, khóa chính, khóa ngoại, ràng buộc"
description: "Cách cơ sở dữ liệu quan hệ tổ chức dữ liệu: bảng, dòng, cột, khóa chính, khóa ngoại và các ràng buộc giữ dữ liệu đúng."
hint: "bảng, khóa chính, khóa ngoại"
group: "query"
order: 2
stage: 0
---

## Khái niệm

**Mô hình quan hệ** là cách tổ chức dữ liệu thành các bảng, và nối các bảng với nhau bằng giá trị chung.

Tên gọi này đến từ toán học, nơi một bảng được gọi là một "quan hệ" (relation). Bạn chỉ cần nhớ: cơ sở dữ liệu quan hệ là cơ sở dữ liệu gồm các bảng.

## Bảng, dòng, cột

Mỗi bảng lưu **một loại thứ**. Bảng `customers` dưới đây lưu khách hàng của một cửa hàng online:

| id | name | city |
|---|---|---|
| 1 | An | Hà Nội |
| 2 | Bình | Đà Nẵng |
| 3 | Chi | Hà Nội |

- **Cột** (column) là một loại thông tin, như tên hay thành phố. Mỗi cột có một **kiểu dữ liệu**, ví dụ số hoặc chữ.
- **Dòng** (row) là một bản ghi. Mỗi dòng ở đây là một khách.
- **Ô** là một giá trị, nằm ở chỗ dòng và cột gặp nhau.

Các dòng trong bảng **không có thứ tự**. Muốn xem theo thứ tự nào thì phải nói rõ lúc hỏi.

## Khóa chính

**Khóa chính** (primary key) là cột dùng để nhận ra từng dòng. Giá trị của nó không trùng và không bỏ trống.

Ở bảng trên, khóa chính là `id`. Không dùng `name`, vì hai khách có thể cùng tên An.

Khóa chính có thể gồm nhiều cột ghép lại. Bảng lưu các món trong đơn hàng dùng cặp mã đơn và mã sản phẩm: một đơn có nhiều món, nhưng mỗi món chỉ có một dòng trong một đơn.

## Khóa ngoại

**Khóa ngoại** (foreign key) là cột chứa khóa chính của một bảng khác. Nhờ nó, hai bảng nối được với nhau.

Bảng `orders` lưu đơn hàng, cột `customer_id` là khóa ngoại trỏ tới `customers`:

| id | customer_id | ordered_on |
|---|---|---|
| 1 | 1 | 2026-01-05 |
| 2 | 2 | 2026-01-18 |
| 3 | 1 | 2026-02-02 |

Đơn 1 và đơn 3 có `customer_id` là 1, nên cả hai là của An.

Vì sao không ghi thẳng tên và thành phố của khách vào từng đơn? Vì khi An chuyển nhà, bạn phải sửa mọi đơn cũ, và chỉ cần sót một dòng là dữ liệu mâu thuẫn. Lưu mỗi thông tin một chỗ thì chỉ sửa một lần.

## Năm bảng của cửa hàng mẫu

Mọi bài trong chủ đề này dùng chung một cửa hàng online nhỏ:

```flow
cat: categories (database) @ 0,0 | danh mục
prod: products (database) @ 1,0 | sản phẩm
item*: order_items (database) @ 2,0.5 | món trong đơn
ord: orders (database) @ 1,1 | đơn hàng
cus: customers (database) @ 0,1 | khách hàng
prod -> cat
item -> prod
item -> ord
ord -> cus
caption: Mỗi mũi tên là một khóa ngoại, đi từ bảng chứa khóa ngoại tới bảng được trỏ tới.
```

| Bảng | Mỗi dòng là | Khóa ngoại |
|---|---|---|
| `categories` | Một danh mục | Không có |
| `products` | Một sản phẩm | `category_id` |
| `customers` | Một khách hàng | Không có |
| `orders` | Một đơn hàng | `customer_id` |
| `order_items` | Một món trong một đơn | `order_id`, `product_id` |

## Ràng buộc

**Ràng buộc** (constraint) là quy tắc mà hệ quản trị tự kiểm tra mỗi khi dữ liệu thay đổi.

| Ràng buộc | Nghĩa là | Ví dụ |
|---|---|---|
| `PRIMARY KEY` | Không trùng, không trống | Mã khách |
| `FOREIGN KEY` | Dòng được trỏ tới phải có thật | Đơn hàng phải của một khách có thật |
| `NOT NULL` | Không được bỏ trống | Tên sản phẩm |
| `UNIQUE` | Không được trùng | Email |
| `CHECK` | Phải thỏa một điều kiện | Giá không âm |

Thêm một đơn hàng cho khách số 99, trong khi không có khách này, thì hệ quản trị từ chối. Quy tắc áp dụng cho mọi chương trình, kể cả khi ứng dụng có lỗi.

## Schema

**Schema** là bản mô tả cấu trúc: có những bảng nào, mỗi bảng có cột gì, kiểu gì, ràng buộc gì. Schema ít thay đổi, còn dữ liệu bên trong thay đổi liên tục.

Trong PostgreSQL, từ này còn một nghĩa khác: thư mục chứa các bảng. Schema mặc định tên là `public`.

## Ghi nhớ

- Mỗi bảng lưu một loại thứ, mỗi dòng là một bản ghi.
- Khóa chính nhận ra từng dòng. Khóa ngoại nối bảng này với bảng kia.
- Ràng buộc là quy tắc do hệ quản trị giữ, không phụ thuộc vào ứng dụng.

## Tự kiểm tra

<details>
<summary>1. Vì sao không nên dùng số điện thoại làm khóa chính của khách hàng?</summary>

Vì khách có thể đổi số, và có khách không cho số. Khóa chính nên là giá trị không đổi và luôn có, như một mã tự sinh.
</details>

<details>
<summary>2. Nhìn vào bảng `orders`, làm sao biết đơn 2 của ai?</summary>

Lấy `customer_id` của đơn 2, là 2. Tìm dòng có `id` bằng 2 trong `customers`, ra Bình.
</details>

<details>
<summary>3. Xóa khách An trong khi An còn hai đơn hàng thì chuyện gì xảy ra?</summary>

Mặc định hệ quản trị từ chối, vì xóa xong thì hai đơn đó trỏ tới một khách không còn. Khóa ngoại bảo vệ cả hai chiều: lúc thêm đơn và lúc xóa khách.
</details>
