---
title: "Mô hình ERD"
seoTitle: "ERD là gì? Thực thể, liên kết 1-1, 1-n, n-n và cách đổi thành bảng"
description: "ERD là gì, cách tìm thực thể và liên kết, đọc ký hiệu chân chim, và đổi sơ đồ thành các bảng trong PostgreSQL."
hint: "thực thể, 1-1, 1-n, n-n"
group: "modeling"
order: 11
stage: 1
---

## Khái niệm

**ERD** (entity relationship diagram, sơ đồ thực thể liên kết) là hình vẽ cho biết hệ thống cần lưu những thứ gì, và các thứ đó liên quan với nhau ra sao.

Người ta vẽ ERD trước khi tạo bảng. Sửa một hình vẽ dễ hơn nhiều so với sửa các bảng đã có dữ liệu.

Một ERD có ba phần:

| Phần | Là gì | Ví dụ |
|---|---|---|
| **Thực thể** (entity) | Một loại thứ cần lưu | Khách, sản phẩm, đơn hàng |
| **Thuộc tính** (attribute) | Một thông tin của thực thể | Tên khách, giá sản phẩm |
| **Liên kết** (relationship) | Hai thực thể liên quan thế nào | Khách đặt đơn hàng |

Đây là ERD của cửa hàng mẫu, chưa ghi thuộc tính:

```flow
customers: Khách (database) @ 0,0
orders*: Đơn hàng (database) @ 1.5,0
products: Sản phẩm (database) @ 3,0
categories: Danh mục (database) @ 1.5,1
customers -> orders: 1 - n
orders <-> products: n - n
categories -> products: 1 - n
caption: Bốn thực thể và ba liên kết. Chữ n nghĩa là nhiều.
```

## Thực thể hay thuộc tính

Hai câu hỏi để phân biệt:

- Nó có thông tin riêng cần lưu không? Khách có tên, thành phố, email, nên khách là thực thể.
- Nó chỉ là một giá trị mô tả thứ khác? Giá chỉ mô tả sản phẩm, nên giá là thuộc tính.

Mỗi thực thể cần một thuộc tính để nhận ra từng cái, gọi là **khóa**. Cửa hàng mẫu dùng `id`.

## Ba kiểu liên kết

Để biết kiểu liên kết, hỏi theo **cả hai chiều**: một A ứng với mấy B, và một B ứng với mấy A?

| Kiểu | Chiều đi | Chiều về |
|---|---|---|
| **1-1** | Một khách có nhiều nhất một thẻ thành viên | Một thẻ thuộc một khách |
| **1-n** | Một khách có nhiều đơn | Một đơn thuộc một khách |
| **n-n** | Một đơn có nhiều sản phẩm | Một sản phẩm nằm trong nhiều đơn |

Chỉ hỏi một chiều thì dễ nhầm. "Một đơn có nhiều sản phẩm" nghe như 1-n, phải hỏi ngược lại mới thấy là n-n.

## Ký hiệu chân chim

**Chân chim** (crow's foot) là cách vẽ liên kết hay gặp nhất. Mỗi đầu đường nối có hai ký hiệu: ký hiệu sát thực thể là số **nhiều nhất**, ký hiệu phía trong là số **ít nhất**.

| Hình vẽ ở đầu đường nối | Gõ bằng chữ | Nghĩa là |
|---|---|---|
| Hai vạch đứng | `\|\|` | Đúng một |
| Vòng tròn, rồi vạch đứng | `o\|` | Không hoặc một |
| Vạch đứng, rồi ba nét xòe ra | `\|{` | Một hoặc nhiều |
| Vòng tròn, rồi ba nét xòe ra | `o{` | Không hoặc nhiều |

Vòng tròn giống số 0. Ba nét xòe ra giống chân chim, nghĩa là nhiều. Khi gõ ở đầu bên trái thì viết ngược lại, ví dụ `}o`.

Ví dụ:

```text
customers ||--------o{ orders
```

Muốn biết một khách có mấy đơn thì nhìn đầu bên `orders`, và ngược lại:

- Đầu `orders` là `o{`: một khách có thể chưa có đơn nào, hoặc có nhiều đơn.
- Đầu `customers` là hai vạch: một đơn thuộc đúng một khách.

## Đổi ERD thành bảng

Mỗi thực thể thành một bảng, mỗi thuộc tính thành một cột, khóa thành khóa chính. Phần còn lại là các liên kết.

### 1-n: đặt khóa ngoại ở bên n

**Khóa ngoại** là cột giữ khóa của một dòng ở bảng khác. Đơn hàng ở bên n, nên bảng `orders` có cột `customer_id`:

```sql
SELECT id, customer_id, ordered_on FROM orders WHERE customer_id = 1 ORDER BY id;
```

```text
 id | customer_id | ordered_on
----+-------------+------------
  1 |           1 | 2026-01-05
  3 |           1 | 2026-02-02
  8 |           1 | 2026-03-28
(3 rows)
```

Ba đơn cùng trỏ tới khách số 1. Nếu làm ngược lại, đặt mã đơn trong bảng `customers`, thì một ô chỉ chứa được một đơn.

Đầu kia là "đúng một" thì khóa ngoại phải là `NOT NULL`. Là "không hoặc một" thì cho phép để trống.

### 1-1: khóa ngoại không được trùng

Làm giống 1-n, rồi thêm quy tắc mỗi khách chỉ xuất hiện một lần. Cách gọn nhất là dùng luôn khóa ngoại làm khóa chính:

```sql
CREATE TABLE member_cards (
  customer_id integer PRIMARY KEY REFERENCES customers (id),
  points      integer NOT NULL DEFAULT 0
);
INSERT INTO member_cards (customer_id) VALUES (1);
INSERT INTO member_cards (customer_id) VALUES (1);
```

```text
CREATE TABLE
INSERT 0 1
ERROR:  duplicate key value violates unique constraint "member_cards_pkey"
DETAIL:  Key (customer_id)=(1) already exists.
```

Lần thêm thứ hai bị từ chối, vì khách số 1 đã có thẻ. Thử xong thì xóa bảng này:

```sql
DROP TABLE member_cards;
```

### n-n: thêm một bảng nối

Đặt khóa ngoại ở bên nào cũng không đủ, vì cả hai bên đều là nhiều. Phải thêm **bảng nối**: mỗi dòng ghi một cặp.

```flow
orders: orders (database) @ 0,0 | đơn hàng
items*: order_items (database) @ 1.5,0 | bảng nối
products: products (database) @ 3,0 | sản phẩm
orders -> items: 1 - n
products -> items: 1 - n
caption: Một liên kết n-n được thay bằng hai liên kết 1-n đi vào bảng nối.
```

Các dòng trong bảng nối của đơn số 1 và số 6:

```sql
SELECT order_id, product_id, quantity, unit_price
FROM order_items
WHERE order_id IN (1, 6)
ORDER BY order_id, product_id;
```

```text
 order_id | product_id | quantity | unit_price
----------+------------+----------+------------
        1 |          1 |        1 |    6500000
        1 |          8 |        2 |     500000
        6 |          8 |        1 |     500000
        6 |         10 |        1 |     900000
(4 rows)
```

Đơn 1 có hai sản phẩm, và sản phẩm 8 nằm trong cả hai đơn. Khóa chính của bảng nối là cặp `(order_id, product_id)`.

Bảng nối cũng là chỗ để thuộc tính của chính liên kết đó. Số lượng không thuộc riêng đơn hay riêng sản phẩm. Nó thuộc về sản phẩm này trong đơn này.

## Ghi nhớ

- ERD gồm thực thể, thuộc tính và liên kết. Vẽ trước, tạo bảng sau.
- Hỏi cả hai chiều để biết liên kết là 1-1, 1-n hay n-n.
- 1-n: khóa ngoại ở bên n. 1-1: khóa ngoại không trùng. n-n: thêm bảng nối.

## Tự kiểm tra

<details>
<summary>1. Một nhân viên thuộc một phòng, một phòng có nhiều nhân viên. Khóa ngoại đặt ở đâu?</summary>

Ở bảng nhân viên, vì nhân viên là bên n. Mỗi nhân viên giữ mã của phòng mình.
</details>

<details>
<summary>2. Đầu đường nối phía `products` vẽ vòng tròn và ba nét xòe, đầu phía `categories` vẽ hai vạch. Đọc thế nào?</summary>

Một danh mục có thể chưa có sản phẩm nào hoặc có nhiều sản phẩm. Một sản phẩm thuộc đúng một danh mục.
</details>

<details>
<summary>3. Sinh viên đăng ký nhiều môn, mỗi môn có nhiều sinh viên. Điểm thi lưu ở đâu?</summary>

Ở bảng nối giữa sinh viên và môn. Điểm thuộc về một sinh viên trong một môn, không thuộc riêng bên nào.
</details>
