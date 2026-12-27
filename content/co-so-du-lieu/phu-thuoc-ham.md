---
title: "Phụ thuộc hàm"
seoTitle: "Phụ thuộc hàm là gì? Khóa ứng viên, phụ thuộc bộ phận, bắc cầu"
description: "Phụ thuộc hàm là gì, cách đọc A → B, tìm khóa ứng viên, và nhận ra phụ thuộc bộ phận, phụ thuộc bắc cầu trong một bảng."
hint: "A → B, khóa ứng viên"
group: "modeling"
order: 12
stage: 1
---

## Khái niệm

**Phụ thuộc hàm** (functional dependency) là quy tắc giữa các cột: biết giá trị của cột A thì xác định được đúng một giá trị của cột B.

Viết là `A → B`, đọc là "A xác định B", hoặc "B phụ thuộc vào A".

Ví dụ `customer_id → city`: biết mã khách thì biết đúng một thành phố.

Đây là công cụ để trả lời câu hỏi "cột này nên nằm ở bảng nào". Bài [Chuẩn hóa](/co-so-du-lieu/chuan-hoa) dùng nó để tách bảng.

## Bảng dùng làm ví dụ

Một **bảng phẳng** là bảng gộp mọi thông tin vào một chỗ, giống một trang Excel. Câu này tạo bảng phẳng `order_sheet` từ dữ liệu mẫu:

```sql
CREATE TABLE order_sheet AS
SELECT i.order_id, i.product_id, i.quantity,
       o.customer_id, c.name AS customer, c.city,
       p.name AS product
FROM order_items i
JOIN orders o    ON o.id = i.order_id
JOIN customers c ON c.id = o.customer_id
JOIN products p  ON p.id = i.product_id;
```

Mỗi dòng là một sản phẩm trong một đơn:

```sql
SELECT * FROM order_sheet WHERE order_id IN (1, 2, 3) ORDER BY order_id, product_id;
```

```text
 order_id | product_id | quantity | customer_id | customer |  city   |       product
----------+------------+----------+-------------+----------+---------+---------------------
        1 |          1 |        1 |           1 | An       | Hà Nội  | Điện thoại Sao
        1 |          8 |        2 |           1 | An       | Hà Nội  | Tai nghe
        2 |          5 |        1 |           2 | Bình     | Đà Nẵng | Laptop Gió
        2 |          9 |        1 |           2 | Bình     | Đà Nẵng | Chuột
        3 |          2 |        1 |           1 | An       | Hà Nội  | Điện thoại Sao Plus
(5 rows)
```

## Cách đọc A → B

Mũi tên chỉ có một chiều. `customer_id → city` đúng, nhưng `city → customer_id` sai, vì một thành phố có nhiều khách.

Bên trái có thể là một nhóm cột. Số lượng cần biết cả đơn lẫn sản phẩm:

`(order_id, product_id) → quantity`

Các phụ thuộc trong bảng phẳng:

| Biết | Thì xác định được |
|---|---|
| `customer_id` | `customer`, `city` |
| `order_id` | `customer_id` |
| `product_id` | `product` |
| `(order_id, product_id)` | `quantity` |

## Tìm phụ thuộc ở đâu

Phụ thuộc đến từ **quy tắc của nghiệp vụ**, tức cách cửa hàng hoạt động, không đến từ dữ liệu đang có. Phải hỏi người hiểu nghiệp vụ: một đơn có thể thuộc hai khách không?

Dữ liệu chỉ giúp **bác bỏ**. Để thử `city → customer_id`, đếm xem mỗi thành phố ứng với mấy khách:

```sql
SELECT city, COUNT(DISTINCT customer_id) AS so_khach
FROM order_sheet
GROUP BY city
HAVING COUNT(DISTINCT customer_id) > 1
ORDER BY MIN(customer_id);
```

```text
  city   | so_khach
---------+----------
 Hà Nội  |        2
 Đà Nẵng |        2
(2 rows)
```

Có thành phố ứng với hai khách, nên `city → customer_id` sai. `COUNT(DISTINCT ...)` là đếm số giá trị khác nhau.

Thử tương tự với `customer → city`:

```sql
SELECT customer, COUNT(DISTINCT city) AS so_thanh_pho
FROM order_sheet
GROUP BY customer
HAVING COUNT(DISTINCT city) > 1;
```

```text
 customer | so_thanh_pho
----------+--------------
(0 rows)
```

Không có dòng nào, nhưng điều đó **chưa** chứng minh `customer → city` đúng. Ngày mai có thêm một khách tên An ở Huế thì nó sai. Tên người được phép trùng, nên đây không phải là quy tắc.

## Khóa ứng viên

**Khóa ứng viên** (candidate key) là một cột hoặc nhóm cột thỏa hai điều:

1. Xác định được mọi cột còn lại của bảng.
2. Bỏ bớt cột nào đi thì không còn đủ nữa.

Với bảng phẳng, thử từng nhóm:

| Nhóm cột | Có phải khóa ứng viên |
|---|---|
| `order_id` | Không, một đơn có nhiều sản phẩm |
| `product_id` | Không, một sản phẩm nằm trong nhiều đơn |
| `(order_id, product_id)` | Có |
| `(order_id, product_id, city)` | Không, thừa `city` |

Một bảng có thể có nhiều khóa ứng viên. Bảng `categories` có hai: `id` và `name`, vì cả hai đều không trùng và không trống. Bạn chọn một cái làm **khóa chính**, thường là cái ngắn và không đổi.

Cột nằm trong ít nhất một khóa ứng viên gọi là **cột khóa**. Các cột còn lại gọi là **cột ngoài khóa**.

## Phụ thuộc bộ phận

**Phụ thuộc bộ phận** (partial dependency) là khi một cột ngoài khóa chỉ phụ thuộc vào **một phần** của khóa.

Khóa của bảng phẳng là `(order_id, product_id)`, nhưng:

- `product` chỉ cần `product_id`.
- `customer_id` chỉ cần `order_id`.

Hậu quả là lưu lặp. Tên sản phẩm bị chép lại ở mỗi đơn có sản phẩm đó:

```sql
SELECT order_id, product_id, product FROM order_sheet WHERE product_id = 8 ORDER BY order_id;
```

```text
 order_id | product_id | product
----------+------------+----------
        1 |          8 | Tai nghe
        6 |          8 | Tai nghe
       10 |          8 | Tai nghe
(3 rows)
```

Khóa chỉ có một cột thì không thể có phụ thuộc bộ phận.

Bảng phẳng đã dùng xong, xóa đi:

```sql
DROP TABLE order_sheet;
```

## Phụ thuộc bắc cầu

**Phụ thuộc bắc cầu** (transitive dependency) là khi khóa xác định một cột ngoài khóa, rồi cột đó lại xác định một cột ngoài khóa khác.

Giả sử có bảng đơn hàng với khóa `order_id` và hai cột `customer_id`, `city`:

`order_id → customer_id → city`

Biết đơn thì biết khách, biết khách thì biết thành phố. Thành phố nói về **khách**, không nói về đơn, nên nó đang nằm nhầm bảng. An có ba đơn thì "Hà Nội" bị lưu ba lần.

## Phân biệt nhanh

| Loại | Cột bị phụ thuộc vào | Ví dụ |
|---|---|---|
| Đầy đủ | Cả khóa | `(order_id, product_id) → quantity` |
| Bộ phận | Một phần của khóa | `product_id → product` |
| Bắc cầu | Một cột ngoài khóa | `customer_id → city` |

Loại đầy đủ là đúng chỗ. Hai loại còn lại là dấu hiệu cần tách bảng.

## Ghi nhớ

- `A → B`: biết A thì có đúng một B. Mũi tên không đảo chiều được.
- Phụ thuộc là quy tắc của nghiệp vụ. Dữ liệu chỉ bác bỏ được, không chứng minh được.
- Khóa ứng viên xác định mọi cột và không thừa cột nào.
- Phụ thuộc bộ phận và bắc cầu làm dữ liệu bị lưu lặp.

## Tự kiểm tra

<details>
<summary>1. Bảng nhân viên có `employee_id`, `department_id`, `department_name`. Khóa là `employee_id`. Tên phòng thuộc loại phụ thuộc nào?</summary>

Bắc cầu: `employee_id → department_id → department_name`. Tên phòng nên nằm ở bảng phòng ban.
</details>

<details>
<summary>2. Trong dữ liệu hiện tại, mỗi giá chỉ ứng với một sản phẩm. Kết luận `price → product_id` được không?</summary>

Không. Đó là tình cờ. Cửa hàng hoàn toàn có thể bán hai sản phẩm cùng giá, nên đây không phải quy tắc.
</details>

<details>
<summary>3. Bảng điểm có khóa `(student_id, subject_id)` và các cột `score`, `subject_name`. Cột nào nằm nhầm chỗ?</summary>

`subject_name`, vì nó chỉ phụ thuộc vào `subject_id`, một phần của khóa. `score` cần cả hai cột nên đúng chỗ.
</details>
