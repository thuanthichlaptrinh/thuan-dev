---
title: "Thiết kế CSDL cửa hàng online"
seoTitle: "Thiết kế CSDL cửa hàng online từng bước, có bài thực hành"
description: "Đi từ yêu cầu bằng lời tới năm bảng của một cửa hàng online, giải thích lý do tách từng bảng, kèm bài tập mở rộng có lời giải."
hint: "từ yêu cầu tới các bảng"
group: "modeling"
order: 15
stage: 1
---

## Khái niệm

**Thiết kế CSDL** là biến yêu cầu viết bằng lời thành các bảng, các cột, các khóa và các quy tắc.

Bài này đi theo năm bước:

1. Tìm thực thể.
2. Tìm liên kết giữa chúng.
3. Đổi thành bảng và chọn khóa.
4. Kiểm tra bằng chuẩn hóa.
5. Thêm ràng buộc.

Kết quả là năm bảng trong file `cua-hang.sql` bạn đang dùng từ đầu.

## Yêu cầu bằng lời

> Cửa hàng bán **sản phẩm**, mỗi sản phẩm thuộc một **danh mục**, có giá và số lượng còn trong kho. **Khách** có tên, thành phố và có thể có email. Khách đặt **đơn hàng**, mỗi đơn gồm một hoặc nhiều sản phẩm với số lượng riêng. Đơn có ngày đặt và trạng thái: chờ thanh toán, đã thanh toán, đã hủy. Giá sản phẩm có thể đổi, nhưng đơn cũ phải giữ giá lúc mua.

## Bước 1: tìm thực thể

Gạch chân các danh từ, rồi hỏi: thứ này có thông tin riêng cần lưu không?

| Danh từ | Kết luận |
|---|---|
| Sản phẩm, danh mục, khách, đơn hàng | Thực thể |
| Giá, tên, thành phố, email, ngày đặt, trạng thái | Thuộc tính |

Danh mục mới chỉ có tên, nhưng nó tồn tại độc lập: danh mục "Đồng hồ" có trước khi có đồng hồ nào để bán. Vì vậy nó là thực thể.

## Bước 2: tìm liên kết

Hỏi theo cả hai chiều cho từng cặp:

| Cặp | Kiểu | Lý do |
|---|---|---|
| Danh mục, sản phẩm | 1-n | Mỗi sản phẩm thuộc một danh mục |
| Khách, đơn hàng | 1-n | Mỗi đơn của một khách |
| Đơn hàng, sản phẩm | n-n | Đơn có nhiều sản phẩm, sản phẩm nằm trong nhiều đơn |

## Bước 3: đổi thành bảng

Bốn thực thể thành bốn bảng. Liên kết 1-n đặt khóa ngoại ở bên n. Liên kết n-n cần bảng nối `order_items`.

```flow
categories: categories (database) @ 0,1 | danh mục
products: products (database) @ 1,1 | sản phẩm
customers: customers (database) @ 0,0 | khách
orders: orders (database) @ 1,0 | đơn hàng
items*: order_items (database) @ 2,0.5 | dòng của đơn
categories -> products: 1 - n
customers -> orders: 1 - n
orders -> items: 1 - n
products -> items: 1 - n
caption: Bảng order_items ở giữa, nối đơn hàng với sản phẩm.
```

Hai bảng đáng xem nhất là `orders` và `order_items`:

```sql skip
CREATE TABLE orders (
  id          integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  status      text    NOT NULL CHECK (status IN ('pending', 'paid', 'cancelled')),
  ordered_on  date    NOT NULL
);

CREATE TABLE order_items (
  order_id   integer NOT NULL REFERENCES orders (id),
  product_id integer NOT NULL REFERENCES products (id),
  quantity   integer NOT NULL CHECK (quantity > 0),
  unit_price integer NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (order_id, product_id)
);
```

Hai bảng này đã có sẵn nên không cần chạy lại.

## Bước 4: kiểm tra bằng chuẩn hóa

Với từng cột, hỏi: nó có phụ thuộc vào khóa, cả khóa, và chỉ khóa không? Cách hỏi này có ở bài [Chuẩn hóa](/co-so-du-lieu/chuan-hoa).

Nó cũng cho biết vì sao phải tách từng bảng:

| Bảng | Nếu không tách thì sao |
|---|---|
| `categories` | Đổi tên danh mục phải sửa mọi sản phẩm. Danh mục trống không có chỗ lưu |
| `products` | Tên sản phẩm bị chép ở mỗi đơn. Hàng chưa ai mua không có chỗ lưu |
| `customers` | Thành phố bị chép ở mỗi đơn. Khách chưa mua không có chỗ lưu |
| `orders` | Ngày đặt và trạng thái bị chép ở mỗi sản phẩm trong đơn |
| `order_items` | Một ô phải chứa danh sách sản phẩm |

Còn `unit_price` có trùng với `products.price` không? Không. Một bên là giá khách đã trả, một bên là giá đang bán. Bài [Phi chuẩn hóa](/co-so-du-lieu/phi-chuan-hoa) giải thích kỹ hơn.

## Bước 5: thêm ràng buộc

**Ràng buộc** (constraint) là quy tắc database tự kiểm tra ở mỗi lần ghi.

| Yêu cầu | Ràng buộc |
|---|---|
| Đơn phải thuộc một khách có thật | `NOT NULL` và `REFERENCES` |
| Email có thể trống, không được trùng | `UNIQUE`, không có `NOT NULL` |
| Số lượng phải lớn hơn 0 | `CHECK (quantity > 0)` |
| Mỗi sản phẩm một dòng trong đơn | `PRIMARY KEY (order_id, product_id)` |

Thử ba lệnh sai:

```sql
INSERT INTO orders VALUES (11, 99, 'paid', '2026-04-12');
INSERT INTO order_items VALUES (9, 8, 0, 500000);
INSERT INTO order_items VALUES (9, 1, 1, 6000000);
```

```text
ERROR:  insert or update on table "orders" violates foreign key constraint "orders_customer_id_fkey"
DETAIL:  Key (customer_id)=(99) is not present in table "customers".
ERROR:  new row for relation "order_items" violates check constraint "order_items_quantity_check"
DETAIL:  Failing row contains (9, 8, 0, 500000).
ERROR:  duplicate key value violates unique constraint "order_items_pkey"
DETAIL:  Key (order_id, product_id)=(9, 1) already exists.
```

Lần lượt là: khách 99 không có thật, số lượng bằng 0, và sản phẩm 1 đã có trong đơn 9.

Có quy tắc mà các bảng này chưa chặn được: một đơn không có sản phẩm nào vẫn lưu được. Ứng dụng phải kiểm tra điều đó.

## Thử lại bằng câu hỏi thật

Một thiết kế dùng được khi trả lời được các câu hỏi của cửa hàng. Ví dụ, danh mục nào chưa có sản phẩm:

```sql
SELECT c.id, c.name
FROM categories c
LEFT JOIN products p ON p.category_id = c.id
WHERE p.id IS NULL
ORDER BY c.id;
```

```text
 id |  name
----+---------
  4 | Đồng hồ
(1 row)
```

## Ghi nhớ

- Danh từ có thông tin riêng là thực thể. Danh từ chỉ mô tả thứ khác là thuộc tính.
- Mỗi bảng mô tả một loại thứ. Tách bảng vì không muốn lưu trùng.
- Quy tắc nào database chặn được thì viết thành ràng buộc.

## Thực hành

Cửa hàng cần thêm ba tính năng. Với mỗi cái, hãy tự vẽ sơ đồ, viết `CREATE TABLE`, rồi mới mở lời giải. Có nhiều đáp án đúng, miễn là bạn giải thích được lý do.

### Bài 1: địa chỉ giao hàng

Một khách lưu được nhiều địa chỉ. Mỗi đơn giao tới một nơi. Khách sửa địa chỉ thì đơn cũ vẫn phải ghi đúng nơi đã giao.

<details>
<summary>Gợi ý lời giải</summary>

Khách và địa chỉ là 1-n, nên bảng mới giữ `customer_id`. Đơn hàng **chép lại** địa chỉ lúc đặt, giống `unit_price`.

```sql
CREATE TABLE addresses (
  id          integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  street      text NOT NULL,
  city        text NOT NULL
);

ALTER TABLE orders ADD COLUMN shipping_address text;
```

Nếu đơn chỉ giữ mã địa chỉ, sửa địa chỉ sẽ làm sai các đơn cũ. Cột mới cho phép trống vì các đơn đã có chưa ghi thông tin này. Cột `city` của `customers` vẫn giữ, vì nơi khách sống có thể khác nơi nhận hàng.
</details>

### Bài 2: mã giảm giá

Mỗi mã giảm một số phần trăm và có ngày hết hạn. Mỗi đơn dùng nhiều nhất một mã. Mỗi khách chỉ dùng một mã một lần, kể cả khi đơn đó bị hủy.

<details>
<summary>Gợi ý lời giải</summary>

Mã và đơn là 1-n, nên `orders` giữ khóa ngoại. Cột này cho phép trống vì đơn có thể không dùng mã.

```sql
CREATE TABLE coupons (
  code       text PRIMARY KEY,
  percent    integer NOT NULL CHECK (percent BETWEEN 1 AND 100),
  expires_on date NOT NULL
);

ALTER TABLE orders
  ADD COLUMN coupon_code text REFERENCES coupons (code),
  ADD COLUMN discount    integer NOT NULL DEFAULT 0 CHECK (discount >= 0),
  ADD UNIQUE (customer_id, coupon_code);
```

`discount` là số tiền đã giảm lúc mua, vì phần trăm của mã có thể đổi sau này. `UNIQUE` chặn khách dùng lại một mã. Các đơn không dùng mã có `coupon_code` là `NULL`, và mặc định `UNIQUE` không coi hai `NULL` là trùng nhau.

```sql
INSERT INTO coupons VALUES ('TET', 10, '2026-12-31');
UPDATE orders SET coupon_code = 'TET' WHERE id = 1;
UPDATE orders SET coupon_code = 'TET' WHERE id = 3;
```

```text
INSERT 0 1
UPDATE 1
ERROR:  duplicate key value violates unique constraint "orders_customer_id_coupon_code_key"
DETAIL:  Key (customer_id, coupon_code)=(1, TET) already exists.
```

Đơn 1 và đơn 3 cùng của An, nên lần dùng thứ hai bị chặn.
</details>

### Bài 3: đánh giá sản phẩm

Khách cho sản phẩm từ 1 đến 5 sao, có thể kèm lời nhận xét. Mỗi khách đánh giá mỗi sản phẩm nhiều nhất một lần.

<details>
<summary>Gợi ý lời giải</summary>

Khách và sản phẩm là n-n, nên cần bảng nối. Khóa chính là cặp khách và sản phẩm, nhờ vậy không đánh giá hai lần được. Số sao thuộc về chính liên kết này.

```sql
CREATE TABLE reviews (
  customer_id integer NOT NULL REFERENCES customers (id),
  product_id  integer NOT NULL REFERENCES products (id),
  rating      integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     text,
  PRIMARY KEY (customer_id, product_id)
);

INSERT INTO reviews VALUES (1, 8, 5, 'Nghe rõ'), (2, 8, 4, NULL);
SELECT product_id, ROUND(AVG(rating), 1) AS sao, COUNT(*) AS luot FROM reviews GROUP BY product_id;
```

```text
CREATE TABLE
INSERT 0 2
 product_id | sao | luot
------------+-----+------
          8 | 4.5 |    2
(1 row)
```

Điểm trung bình tính bằng truy vấn, chưa cần cột lưu sẵn. Quy tắc "chỉ người đã mua mới được đánh giá" chưa có ở đây, ứng dụng phải kiểm tra.
</details>

### Làm lại từ đầu

Xóa ba bảng mới, rồi nạp lại file `cua-hang.sql` như ở bài [Cài đặt PostgreSQL](/co-so-du-lieu/cai-dat-postgresql):

```sql
DROP TABLE IF EXISTS reviews, addresses, coupons CASCADE;
```

### Tự chấm bài

- [ ] Mỗi bảng có khóa chính, và nói được một dòng là gì.
- [ ] Mỗi liên kết đã hỏi theo cả hai chiều.
- [ ] Không có ô nào chứa danh sách.
- [ ] Giải thích được nếu không tách bảng đó thì lỗi gì xảy ra.
- [ ] Chỗ nào chép lại giá trị đều có lý do.

## Tự kiểm tra

<details>
<summary>1. Vì sao trạng thái nằm ở `orders` mà không ở `order_items`?</summary>

Vì trạng thái là của cả đơn, chỉ phụ thuộc vào mã đơn. Đặt ở `order_items` thì bị chép lại ở mỗi sản phẩm.
</details>

<details>
<summary>2. Đơn hàng cần lưu thêm ghi chú của khách, mỗi đơn một ghi chú. Có cần bảng mới không?</summary>

Không. Ghi chú là thuộc tính của đơn, thêm một cột vào `orders` là đủ.
</details>

<details>
<summary>3. Một sản phẩm giờ được thuộc nhiều danh mục. Phải đổi gì?</summary>

Liên kết thành n-n. Bỏ cột `category_id` trong `products`, thêm bảng nối giữ cặp mã sản phẩm và mã danh mục.
</details>
