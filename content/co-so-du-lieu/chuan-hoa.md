---
title: "Chuẩn hóa"
seoTitle: "Chuẩn hóa CSDL: 1NF, 2NF, 3NF, BCNF với bảng trước và sau"
description: "Ba lỗi khi lưu trùng dữ liệu, và cách tách bảng theo 1NF, 2NF, 3NF, BCNF, mỗi mức có bảng trước và sau."
hint: "1NF, 2NF, 3NF, BCNF"
group: "modeling"
order: 13
stage: 1
---

## Khái niệm

**Chuẩn hóa** (normalization) là chia dữ liệu thành nhiều bảng, sao cho mỗi thông tin chỉ lưu ở một chỗ.

Việc này đi theo từng mức, gọi là **dạng chuẩn** (normal form, viết tắt NF):

| Mức | Yêu cầu |
|---|---|
| **1NF** | Mỗi ô một giá trị |
| **2NF** | Không cột ngoài khóa nào chỉ cần một phần của khóa |
| **3NF** | Không cột ngoài khóa nào phụ thuộc vào cột ngoài khóa khác |
| **BCNF** | Cột nào xác định cột khác thì phải là khóa |

Muốn đạt mức sau thì phải đạt mức trước. Bài này dùng các từ phụ thuộc, khóa ứng viên, cột ngoài khóa. Chưa rõ thì đọc lại bài [Phụ thuộc hàm](/co-so-du-lieu/phu-thuoc-ham).

## Ba lỗi khi lưu trùng

Tạo một bảng phẳng, gộp cả đơn, khách và sản phẩm:

```sql
CREATE TABLE order_sheet AS
SELECT i.order_id, i.product_id, c.name AS customer, c.city, p.name AS product
FROM order_items i
JOIN orders o    ON o.id = i.order_id
JOIN customers c ON c.id = o.customer_id
JOIN products p  ON p.id = i.product_id;

ALTER TABLE order_sheet ADD PRIMARY KEY (order_id, product_id);
```

### Lỗi khi thêm

Khách tên Hà chưa mua gì. Muốn ghi Hà vào bảng thì không được, vì chưa có đơn:

```sql
INSERT INTO order_sheet (customer, city) VALUES ('Hà', 'Hà Nội');
```

```text
ERROR:  null value in column "order_id" of relation "order_sheet" violates not-null constraint
DETAIL:  Failing row contains (null, null, Hà, Hà Nội, null).
```

### Lỗi khi sửa

An chuyển nhà. Người viết lệnh chỉ sửa ở đơn 1:

```sql
UPDATE order_sheet SET city = 'Huế' WHERE order_id = 1;
SELECT order_id, customer, city FROM order_sheet WHERE customer = 'An' ORDER BY order_id, product_id;
```

```text
UPDATE 2
 order_id | customer |  city
----------+----------+--------
        1 | An       | Huế
        1 | An       | Huế
        3 | An       | Hà Nội
        8 | An       | Hà Nội
        8 | An       | Hà Nội
(5 rows)
```

An đang ở hai thành phố, và database không báo gì.

### Lỗi khi xóa

Giang chỉ có một đơn. Xóa đơn đó thì mất luôn thông tin của Giang:

```sql
DELETE FROM order_sheet WHERE order_id = 10;
SELECT COUNT(*) AS con_lai FROM order_sheet WHERE customer = 'Giang';
```

```text
DELETE 2
 con_lai
---------
       0
(1 row)
```

Cả ba lỗi có chung một nguyên nhân: một dòng đang mô tả nhiều thứ khác nhau. Xóa bảng thử này trước khi đi tiếp:

```sql
DROP TABLE order_sheet;
```

## 1NF: mỗi ô một giá trị

Trước, một ô chứa cả danh sách:

| order_id | product | quantity |
|---|---|---|
| 1 | Điện thoại Sao, Tai nghe | 1, 2 |
| 2 | Laptop Gió, Chuột | 1, 1 |

Muốn đếm số tai nghe đã bán thì phải cắt chữ trong ô. Tạo các cột `product_1`, `product_2` cũng không ổn, vì đơn có ba sản phẩm thì hết cột.

Sau, mỗi sản phẩm một dòng:

| order_id | product | quantity |
|---|---|---|
| 1 | Điện thoại Sao | 1 |
| 1 | Tai nghe | 2 |
| 2 | Laptop Gió | 1 |
| 2 | Chuột | 1 |

Khóa bây giờ gồm hai cột: đơn và sản phẩm.

## 2NF: cần cả khóa

2NF cấm **phụ thuộc bộ phận**, tức cột ngoài khóa chỉ cần một phần của khóa.

Trước, khóa là `(order_id, product_id)`:

| order_id | product_id | quantity | product |
|---|---|---|---|
| 1 | 8 | 2 | Tai nghe |
| 6 | 8 | 1 | Tai nghe |
| 10 | 8 | 3 | Tai nghe |

`quantity` cần cả hai cột. `product` chỉ cần `product_id`, nên tên bị lặp.

Sau, tên chuyển sang bảng `products`:

| product_id | product |
|---|---|
| 8 | Tai nghe |

Bảng `order_items` còn lại:

| order_id | product_id | quantity |
|---|---|---|
| 1 | 8 | 2 |
| 6 | 8 | 1 |
| 10 | 8 | 3 |

Bảng đã đạt 1NF mà mọi khóa ứng viên chỉ có một cột thì tự động đạt 2NF.

## 3NF: không đi vòng qua cột khác

3NF cấm **phụ thuộc bắc cầu**, tức cột ngoài khóa phụ thuộc vào một cột ngoài khóa khác.

Trước, khóa là `order_id`:

| order_id | customer_id | city |
|---|---|---|
| 1 | 1 | Hà Nội |
| 3 | 1 | Hà Nội |
| 5 | 4 | Cần Thơ |

`city` phụ thuộc vào `customer_id`, mà `customer_id` không phải khóa của bảng này.

Sau, thành phố chuyển sang bảng `customers`:

| customer_id | city |
|---|---|
| 1 | Hà Nội |
| 4 | Cần Thơ |

Bảng `orders` chỉ giữ mã khách:

| order_id | customer_id |
|---|---|
| 1 | 1 |
| 3 | 1 |
| 5 | 4 |

An chuyển nhà thì chỉ sửa một dòng. Khi cần xem đơn kèm thành phố, ghép lại bằng [JOIN](/co-so-du-lieu/join).

## BCNF: vế trái luôn là khóa

**BCNF** (Boyce-Codd normal form) là bản chặt hơn của 3NF: với mọi phụ thuộc `A → B`, A phải xác định được cả dòng.

Hai mức chỉ khác nhau khi bảng có nhiều khóa ứng viên, và các khóa đó dùng chung cột. Ví dụ cửa hàng có nhân viên tư vấn, với hai quy tắc:

- Mỗi khách, ở mỗi danh mục, có một nhân viên tư vấn.
- Mỗi nhân viên chỉ phụ trách một danh mục.

Trước, khóa là `(customer, category)`. Cặp `(customer, staff)` cũng là khóa ứng viên, vì biết nhân viên thì biết danh mục:

| customer | category | staff |
|---|---|---|
| An | Điện thoại | Lan |
| Bình | Điện thoại | Lan |
| An | Laptop | Minh |

Bảng này đạt 3NF, vì `category` nằm trong khóa nên không bị cấm. Nhưng `staff → category` mà `staff` không phải khóa, nên việc Lan phụ trách điện thoại bị lưu hai lần.

Sau, tách thành bảng nhân viên:

| staff | category |
|---|---|
| Lan | Điện thoại |
| Minh | Laptop |

Và bảng ghi khách nào do ai tư vấn:

| customer | staff |
|---|---|
| An | Lan |
| Bình | Lan |
| An | Minh |

Cái giá: khóa của hai bảng mới không còn chặn được việc An có hai nhân viên tư vấn điện thoại. Vì vậy trường hợp này có người dừng ở 3NF.

## Nên dừng ở mức nào

Với dữ liệu được thêm và sửa hằng ngày, hãy tách tới **3NF**. Phần lớn bảng đạt 3NF cũng đạt luôn BCNF, trong đó có năm bảng của cửa hàng mẫu.

Câu dễ nhớ: mỗi cột phụ thuộc vào khóa, vào cả khóa, và chỉ vào khóa.

## Ghi nhớ

- Lưu trùng gây ra lỗi khi thêm, khi sửa và khi xóa.
- 1NF: mỗi ô một giá trị. 2NF: cần cả khóa. 3NF: không qua cột ngoài khóa.
- BCNF: cột nào xác định cột khác thì phải là khóa.

## Tự kiểm tra

<details>
<summary>1. Cột `phones` chứa "0901, 0902". Vi phạm mức nào, sửa ra sao?</summary>

1NF, vì một ô có hai giá trị. Tạo bảng số điện thoại riêng, mỗi số một dòng, kèm mã khách.
</details>

<details>
<summary>2. Bảng sản phẩm có khóa `id` và các cột `category_id`, `category_name`. Vi phạm mức nào?</summary>

3NF. Tên danh mục phụ thuộc vào `category_id`, một cột ngoài khóa. Chuyển nó sang bảng `categories`.
</details>

<details>
<summary>3. Vì sao tách tên sản phẩm khỏi `order_items` không làm mất thông tin?</summary>

Vì `order_items` vẫn giữ `product_id`. Ghép với bảng `products` qua cột này là lấy lại được tên.
</details>
