---
title: "Subquery: truy vấn con"
seoTitle: "Subquery trong SQL: IN, EXISTS, truy vấn con tương quan"
description: "Đặt một câu SELECT bên trong câu khác: subquery trả về một giá trị, một danh sách hoặc một bảng, và cách dùng IN, EXISTS."
hint: "SELECT lồng SELECT, IN, EXISTS"
group: "query"
order: 8
stage: 0
---

## Khái niệm

**Subquery**, hay truy vấn con, là một câu `SELECT` nằm trong ngoặc, bên trong một câu SQL khác.

Dùng khi muốn trả lời câu hỏi có hai bước. Ví dụ "sản phẩm nào đắt hơn giá trung bình?": bước một tính giá trung bình, bước hai so sánh từng sản phẩm với số đó.

Có ba dạng, tùy subquery trả về gì:

| Trả về | Đặt ở đâu |
|---|---|
| Một giá trị | Nơi dùng được một con số hoặc một chữ |
| Một danh sách | Sau `IN` |
| Một bảng | Sau `FROM` |

## Trả về một giá trị

```sql
SELECT name, price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price;
```

```text
        name         |  price
---------------------+----------
 Điện thoại Sao Plus |  9000000
 Laptop Biển         | 12000000
 Laptop Gió          | 15000000
 Laptop Gió Pro      | 25000000
(4 rows)
```

Phần trong ngoặc ra một con số, là giá trung bình. Phần ngoài dùng con số đó để lọc.

Subquery dạng này chỉ được trả về nhiều nhất một dòng. Trả về hai dòng thì báo lỗi:

```sql
SELECT name FROM products WHERE price = (SELECT price FROM products WHERE category_id = 2);
```

```text
ERROR:  more than one row returned by a subquery used as an expression
```

## Trả về một danh sách: IN

Khách đã từng mua hàng:

```sql
SELECT name
FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE status = 'paid')
ORDER BY id;
```

```text
 name
-------
 An
 Bình
 Chi
 Dũng
 Giang
(5 rows)
```

## EXISTS: có hay không

`EXISTS` trả lời "có dòng nào không", không quan tâm dòng đó chứa gì. Câu này cho cùng kết quả với câu trên:

```sql
SELECT c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status = 'paid')
ORDER BY c.id;
```

```text
 name
-------
 An
 Bình
 Chi
 Dũng
 Giang
(5 rows)
```

Subquery ở đây dùng `c.id`, là cột của câu bên ngoài. Loại này gọi là **subquery tương quan** (correlated): ý nghĩa của nó là "với mỗi khách, tìm xem có đơn nào không".

## Bẫy của NOT IN

Muốn tìm điều ngược lại thì dùng `NOT EXISTS`, đừng dùng `NOT IN`. Chỉ cần danh sách có một NULL là `NOT IN` không trả về dòng nào:

```sql
SELECT COUNT(*) AS so_dong FROM customers WHERE id NOT IN (1, 2, NULL);
```

```text
 so_dong
---------
       0
(1 row)
```

Lý do: "3 có khác NULL không?" ra kết quả "không biết", nên không dòng nào chắc chắn đúng. `NOT EXISTS` không bị lỗi này:

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

```text
 name
------
 Hà
(1 row)
```

## Trả về một bảng

Kết quả của một câu `SELECT` là một bảng, nên đặt được sau `FROM`. Giá trị trung bình của một đơn hàng cần hai bước: tính tổng từng đơn, rồi lấy trung bình các tổng đó.

```sql
SELECT ROUND(AVG(tong)) AS trung_binh_don
FROM (
  SELECT order_id, SUM(quantity * unit_price) AS tong
  FROM order_items
  GROUP BY order_id
) AS don;
```

```text
 trung_binh_don
----------------
       11825000
(1 row)
```

Bản PostgreSQL trước 16 bắt buộc đặt tên cho subquery sau `FROM`, ở đây là `don`. Cứ đặt tên để chạy được ở mọi bản.

Khi lồng tới hai, ba tầng thì câu rất khó đọc. Lúc đó dùng [CTE](/co-so-du-lieu/cte) để tách từng bước ra và đặt tên.

## Subquery hay JOIN

Nhiều câu viết được cả hai cách. Chọn theo thứ bạn cần lấy:

- Cần **cột của cả hai bảng**: dùng JOIN.
- Chỉ cần biết **có hay không**: dùng `EXISTS` hoặc `IN`. Không lo bị nhân dòng.

Ví dụ câu "khách đã từng mua" viết bằng JOIN thì An hiện ba lần, vì An có ba đơn, và bạn phải thêm `DISTINCT`.

## Ghi nhớ

- Subquery là câu `SELECT` trong ngoặc, trả về một giá trị, một danh sách hoặc một bảng.
- Hỏi "có hay không" thì dùng `EXISTS`. Hỏi "không có" thì dùng `NOT EXISTS`.

## Thực hành

Viết câu hiện tên khách, thành phố, số đơn đã thanh toán và tổng tiền. Chỉ lấy khách có tổng trên 10 triệu, xếp từ cao xuống thấp. Bạn sẽ cần nối ba bảng, `WHERE`, `GROUP BY` và `HAVING`.

<details>
<summary>Lời giải</summary>

```sql
SELECT c.name, c.city, COUNT(DISTINCT o.id) AS so_don, SUM(i.quantity * i.unit_price) AS tong
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'paid'
GROUP BY c.id, c.name, c.city
HAVING SUM(i.quantity * i.unit_price) > 10000000
ORDER BY tong DESC;
```

```text
 name |  city   | so_don |   tong
------+---------+--------+----------
 An   | Hà Nội  |      3 | 42400000
 Bình | Đà Nẵng |      2 | 16650000
 Chi  | Hà Nội  |      1 | 12500000
(3 rows)
```

`status` là điều kiện trên từng đơn nên ở `WHERE`. Tổng tiền chỉ có sau khi gom nên ở `HAVING`.
</details>

## Tự kiểm tra

<details>
<summary>1. Tìm sản phẩm chưa ai mua bao giờ thì viết thế nào?</summary>

`SELECT name FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items i WHERE i.product_id = p.id);`
</details>

<details>
<summary>2. Vì sao trong `EXISTS` hay viết `SELECT 1`?</summary>

Vì `EXISTS` chỉ xem có dòng hay không, chọn cột nào cũng như nhau. Viết `1` để người đọc biết giá trị không quan trọng.
</details>

<details>
<summary>3. Tìm sản phẩm đắt nhất, có thể có nhiều sản phẩm cùng giá. Vì sao `LIMIT 1` chưa đủ?</summary>

Vì `LIMIT 1` chỉ lấy một dòng dù có hai sản phẩm bằng giá nhau. Dùng `WHERE price = (SELECT MAX(price) FROM products)` thì lấy đủ.
</details>
