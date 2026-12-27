---
title: "Chuẩn hóa dữ liệu"
seoTitle: "Chuẩn hóa dữ liệu là gì? 1NF, 2NF, 3NF có ví dụ dễ hiểu"
description: "Chuẩn hóa dữ liệu là gì, ba mức 1NF, 2NF, 3NF nghĩa là gì, và khi nào nên cố ý lưu trùng."
hint: "tách bảng, 1NF, 2NF, 3NF"
group: "data"
order: 22
stage: 1
---

## Khái niệm

**Chuẩn hóa dữ liệu** là cách chia dữ liệu thành nhiều bảng để mỗi thông tin chỉ được lưu ở một chỗ. Nơi khác cần thông tin đó thì giữ một mã trỏ tới, không chép lại.

Việc này nhằm tránh dữ liệu tự mâu thuẫn. Số điện thoại của một khách nằm ở một dòng thì chỉ có một giá trị. Nằm ở mười dòng thì sửa sót một dòng là có hai số, và không ai biết số nào đúng.

Chuẩn hóa áp dụng cho **database quan hệ**, loại database lưu dữ liệu thành các bảng có dòng và cột.

## Ba lỗi do lưu trùng

Bảng dưới đây chứa mọi thứ về đơn hàng:

| Đơn | Sản phẩm | Khách | Điện thoại | Hãng | Địa chỉ hãng |
|---|---|---|---|---|---|
| 1 | Bút, Vở | An | 0901 | Sao Mai | Hà Nội |
| 2 | Bút | Bình | 0902 | Sao Mai | Hà Nội |
| 3 | Vở | An | 0901 | Sao Mai | Hà Nội |

Một bảng như vậy có ba loại lỗi:

- **Lỗi khi thêm:** sản phẩm mới chưa ai mua thì chưa có đơn, nên không có chỗ ghi.
- **Lỗi khi sửa:** An đổi số điện thoại thì phải sửa mọi đơn của An.
- **Lỗi khi xóa:** xóa đơn duy nhất của Bình thì mất luôn số điện thoại của Bình.

Cả ba có chung nguyên nhân: một dòng đang mô tả nhiều thứ, gồm đơn, sản phẩm, khách và hãng.

## Khóa và phụ thuộc

Hai từ cần biết trước khi đi tiếp:

- **Khóa** là cột, hoặc nhóm cột, dùng để chỉ ra đúng một dòng. Ví dụ mã khách hàng.
- **Phụ thuộc**: cột B phụ thuộc vào cột A khi biết A thì suy ra được đúng một B. Biết mã khách thì biết số điện thoại, nên số điện thoại phụ thuộc vào mã khách.

Chuẩn hóa là kiểm tra từng cột xem nó có phụ thuộc đúng vào khóa của bảng không.

## Ba mức chuẩn hóa

Các mức được gọi là 1NF, 2NF và 3NF. NF là *normal form*, nghĩa là dạng chuẩn. Muốn đạt mức sau thì phải đạt mức trước.

### 1NF: mỗi ô một giá trị

Ô "Bút, Vở" chứa hai giá trị. Muốn đếm số đơn có bút thì phải cắt chữ trong ô. Cách sửa là mỗi sản phẩm một dòng:

| Đơn | Sản phẩm | Số lượng | Khách | Hãng |
|---|---|---|---|---|
| 1 | Bút | 2 | An | Sao Mai |
| 1 | Vở | 5 | An | Sao Mai |
| 2 | Bút | 1 | Bình | Sao Mai |

Khóa bây giờ là cặp **(đơn, sản phẩm)**, vì chỉ biết mã đơn thì chưa ra đúng một dòng.

### 2NF: mỗi cột cần cả khóa

Khi khóa có nhiều cột, không cột nào được phụ thuộc vào chỉ một phần của khóa:

- Số lượng cần cả đơn lẫn sản phẩm. Đúng chỗ.
- Khách chỉ cần mã đơn. Phải chuyển sang bảng đơn.
- Hãng chỉ cần sản phẩm. Phải chuyển sang bảng sản phẩm.

### 3NF: mỗi cột chỉ phụ thuộc vào khóa

Bảng đơn lúc này có khách và số điện thoại. Số điện thoại phụ thuộc vào khách, không phụ thuộc trực tiếp vào đơn. Tương tự, địa chỉ hãng phụ thuộc vào hãng, không phụ thuộc trực tiếp vào sản phẩm. Tách khách và hãng thành bảng riêng:

```flow
customers: customers (database) @ 0,0 | khách
orders: orders (database) @ 1,0 | đơn
suppliers: suppliers (database) @ 0,1 | hãng
products: products (database) @ 1,1 | sản phẩm
items*: order_items (database) @ 2,0.5 | số lượng
customers -> orders: 1 - n
suppliers -> products: 1 - n
orders -> items: 1 - n
products -> items: 1 - n
caption: Mỗi bảng mô tả một thứ. Số điện thoại của khách chỉ còn nằm trong bảng customers.
```

Câu dễ nhớ cho cả ba mức: mỗi cột phụ thuộc vào **khóa**, vào **cả khóa**, và **chỉ vào khóa**.

## Quan hệ giữa các bảng

Các bảng nối với nhau bằng **khóa ngoại**, tức cột giữ mã của một dòng ở bảng khác. Có ba kiểu quan hệ, với n nghĩa là nhiều:

| Kiểu | Ví dụ | Cách nối |
|---|---|---|
| 1 - n | Một khách có nhiều đơn | Đơn giữ mã khách |
| n - n | Đơn có nhiều sản phẩm, sản phẩm nằm trong nhiều đơn | Thêm bảng nối, giữ cả hai mã |
| 1 - 1 | Một người dùng có một hồ sơ | Hồ sơ giữ mã người dùng, mã này không được trùng |

Cách tạo bảng và chọn khóa nằm ở bài [Thiết kế bảng](/backend/thiet-ke-bang).

## Ví dụ

Bảng `order_sheet` chứa cả đơn lẫn khách, chưa chuẩn hóa. An có đơn 1 và đơn 3. Đoạn SQL này đổi số điện thoại nhưng chỉ sửa ở đơn 1:

```sql
UPDATE order_sheet SET phone = '0999' WHERE order_id = 1;
SELECT DISTINCT customer, phone FROM order_sheet WHERE customer = 'An';
```

Kết quả là An có hai số:

```text
 customer | phone 
----------+-------
 An       | 0901
 An       | 0999
```

Sau khi tách, số điện thoại nằm ở một dòng, nên chỉ có một chỗ để sửa:

```sql
UPDATE customers SET phone = '0999' WHERE id = 1;
```

Khi cần xem đơn kèm số điện thoại, ghép hai bảng lại bằng `JOIN`:

```sql
SELECT o.id AS don, c.name AS khach, c.phone
FROM orders o
JOIN customers c ON c.id = o.customer_id
ORDER BY o.id;
```

```text
 don | khach | phone 
-----+-------+-------
   1 | An    | 0999
   2 | Bình  | 0902
   3 | An    | 0999
```

Cả hai đơn của An đều hiện số mới. `JOIN` được giải thích ở bài [SQL cơ bản](/backend/sql-co-ban).

## Khi nào dùng

- **Nên dùng** cho dữ liệu gốc, được thêm và sửa thường xuyên: người dùng, đơn hàng, sản phẩm. Hãy tách tới 3NF ngay từ đầu.
- **Chưa cần** cho bảng báo cáo được tạo lại từ dữ liệu gốc. Không ai sửa tay nên lặp cũng không gây mâu thuẫn.

## Khi đã quen

**Phi chuẩn hóa** là cố ý lưu trùng để đọc nhanh hơn. Ví dụ: lưu sẵn số lượng đã bán trong bảng `products`, thay vì cộng lại từ mọi đơn ở mỗi lượt xem.

| | Chuẩn hóa | Lưu trùng |
|---|---|---|
| Sửa | Một chỗ | Mọi bản sao |
| Đọc | Phải ghép bảng hoặc tính lại | Đọc thẳng |
| Nguy cơ mâu thuẫn | Thấp | Cao khi quên một chỗ |

Con số lưu trùng phải đổi cùng dữ liệu gốc. Đặt cả hai lệnh vào một **transaction**, tức nhóm lệnh cùng thành công hoặc cùng bị hủy:

```sql
BEGIN;
INSERT INTO order_items (order_id, product_id, quantity) VALUES (2, 2, 3);
UPDATE products SET sold_count = sold_count + 3 WHERE id = 2;
COMMIT;
```

Chỉ làm vậy khi đã đo và thấy chậm. Trước đó hãy thử [index](/system-design/database-va-index), cấu trúc giúp database tìm dòng nhanh hơn.

**Giá lúc mua không phải lưu trùng.** Giá khách đã trả và giá đang bán là hai thông tin khác nhau, nên đơn hàng cần giữ giá riêng.

## Tự kiểm tra

<details>
<summary>1. Bảng có khóa (đơn, sản phẩm) và thêm cột tên khách. Vi phạm mức nào?</summary>

2NF. Tên khách chỉ phụ thuộc vào đơn, tức một phần của khóa.
</details>

<details>
<summary>2. Bảng bài viết có mã tác giả và email tác giả. Khóa là mã bài viết. Vi phạm mức nào?</summary>

3NF. Email phụ thuộc vào tác giả, không phụ thuộc trực tiếp vào bài viết. Hãy để email ở bảng người dùng.
</details>

<details>
<summary>3. Số đã bán lưu sẵn là 3, cộng lại từ các đơn thì ra 5. Tin số nào?</summary>

Tin số cộng lại, vì đơn là dữ liệu gốc. Sửa con số cho khớp, rồi tìm chỗ đã quên cập nhật.
</details>
