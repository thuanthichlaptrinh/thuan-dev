---
title: "OLTP và OLAP"
seoTitle: "OLTP và OLAP khác nhau thế nào? Kho dữ liệu, ETL, star schema"
description: "OLTP là nhiều thao tác nhỏ hằng ngày, OLAP là ít câu hỏi lớn để phân tích. Bài này so sánh hai kiểu và giới thiệu kho dữ liệu."
hint: "giao dịch, phân tích, kho dữ liệu"
group: "nosql"
order: 41
stage: 6
---

## Khái niệm

**OLTP** và **OLAP** là hai kiểu làm việc với database.

- **OLTP** (online transaction processing) là xử lý giao dịch hằng ngày: rất nhiều thao tác nhỏ, mỗi thao tác đụng vài dòng. Ví dụ: đặt đơn, sửa địa chỉ.
- **OLAP** (online analytical processing) là phân tích: ít câu hỏi hơn, nhưng mỗi câu đọc rất nhiều dòng. Ví dụ: doanh thu từng danh mục trong ba năm.

| | OLTP | OLAP |
|---|---|---|
| Người dùng | Khách, nhân viên | Người làm báo cáo |
| Mỗi câu đụng tới | Vài dòng, nhiều cột | Rất nhiều dòng, vài cột |
| Ghi | Liên tục, từng dòng | Nạp theo đợt |
| Cần nhất | Nhanh và đúng từng giao dịch | Tính nhanh trên dữ liệu lớn |

Câu kiểu OLTP lấy một đơn:

```sql
SELECT id, customer_id, status, ordered_on FROM orders WHERE id = 8;
```

```text
 id | customer_id | status | ordered_on
----+-------------+--------+------------
  8 |           1 | paid   | 2026-03-28
(1 row)
```

Câu kiểu OLAP đọc mọi đơn đã thanh toán, rồi rút thành vài dòng:

```sql
SELECT date_trunc('month', o.ordered_on)::date AS thang,
       SUM(i.quantity * i.unit_price) AS doanh_thu
FROM orders o
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'paid'
GROUP BY thang
ORDER BY thang;
```

```text
   thang    | doanh_thu
------------+-----------
 2026-01-01 |  22750000
 2026-02-01 |  18700000
 2026-03-01 |  39800000
 2026-04-01 |   6000000
(4 rows)
```

Với vài nghìn đơn, chạy cả hai trên cùng một PostgreSQL không có vấn đề gì. Khi có hàng trăm triệu dòng, câu thứ hai bắt ổ đĩa và CPU làm việc nặng một lúc lâu, và khách đặt hàng phải chờ.

## Lưu theo dòng và lưu theo cột

Cách xếp dữ liệu trên ổ đĩa quyết định database giỏi kiểu nào. Lấy ba sản phẩm làm ví dụ:

```text
Theo dòng:  1, Điện thoại Sao, 6000000 | 8, Tai nghe, 500000 | 9, Chuột, 250000

Theo cột:   1, 8, 9 | Điện thoại Sao, Tai nghe, Chuột | 6000000, 500000, 250000
```

- **Lưu theo dòng** (row store): các giá trị của một dòng nằm cạnh nhau. Lấy hoặc ghi cả dòng rất tiện. PostgreSQL và MySQL lưu kiểu này.
- **Lưu theo cột** (column store): các giá trị của một cột nằm cạnh nhau. Tính trung bình giá thì chỉ đọc cột giá, bỏ qua mọi cột khác.

Cột còn nén tốt hơn, vì các giá trị cạnh nhau cùng kiểu và hay giống nhau. Đổi lại, thêm hoặc sửa từng dòng thì chậm, vì một dòng nằm rải ở nhiều chỗ.

ClickHouse, BigQuery, Snowflake và DuckDB lưu theo cột, dùng cho phân tích.

## Kho dữ liệu và ETL

**Kho dữ liệu** (data warehouse) là database riêng cho phân tích, gom dữ liệu từ nhiều nguồn về một chỗ.

**ETL** là việc đưa dữ liệu vào kho, gồm ba bước:

1. **Extract:** lấy dữ liệu từ các nguồn.
2. **Transform:** làm sạch, đổi cho cùng một dạng, tính sẵn vài cột.
3. **Load:** nạp vào kho.

```flow
pg: PostgreSQL (database) @ 0,0 | đơn hàng
ads: Quảng cáo (external) @ 0,1 | chi phí
etl*: ETL (worker) @ 1,0.5 | chạy mỗi đêm
wh: Kho dữ liệu (storage) @ 2,0.5 | lưu theo cột
rp: Báo cáo (client) @ 3,0.5
pg -> etl
ads -> etl
etl -> wh
rp -> wh
caption: Báo cáo hỏi kho dữ liệu, không đụng tới database đang bán hàng.
```

Có nơi nạp thẳng dữ liệu thô vào kho rồi mới biến đổi bên trong kho. Cách này gọi là **ELT**.

Cái giá là dữ liệu trong kho trễ hơn bản gốc. Chạy mỗi đêm thì báo cáo thấy số liệu tới hết hôm qua.

## Star schema

**Star schema** (lược đồ hình sao) là cách xếp bảng quen dùng trong kho dữ liệu. Có hai loại bảng:

- **Bảng sự kiện** (fact) ở giữa. Mỗi dòng là một việc đã xảy ra, kèm con số để cộng.
- **Bảng chiều** (dimension) ở xung quanh. Chúng cho biết xem con số đó theo góc nào: sản phẩm, khách, ngày.

Với cửa hàng mẫu, bảng sự kiện có thể tạo từ hai bảng đơn hàng:

```sql
CREATE TABLE fact_sales AS
SELECT o.ordered_on, o.customer_id, i.product_id, i.quantity,
       i.quantity * i.unit_price AS amount
FROM orders o
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'paid';
```

Bảng chiều sản phẩm gộp luôn tên danh mục vào, để đỡ một lần nối:

```sql
CREATE TABLE dim_product AS
SELECT p.id AS product_id, p.name, c.name AS category
FROM products p
JOIN categories c ON c.id = p.category_id;
```

Báo cáo chỉ còn một kiểu câu: nối bảng sự kiện với bảng chiều, rồi gom nhóm.

```sql
SELECT d.category, SUM(f.amount) AS doanh_thu
FROM fact_sales f
JOIN dim_product d USING (product_id)
GROUP BY d.category
ORDER BY doanh_thu DESC;
```

```text
  category  | doanh_thu
------------+-----------
 Laptop     |  52000000
 Điện thoại |  29000000
 Phụ kiện   |   6250000
(3 rows)
```

Đây là [phi chuẩn hóa](/co-so-du-lieu/phi-chuan-hoa) có chủ ý: chấp nhận lặp dữ liệu để đọc nhanh và viết câu dễ hơn.

## Khi nào cần tách

Đi từng bước, dừng lại khi đã đủ:

1. Chạy báo cáo ngay trên PostgreSQL, thêm index.
2. Dùng [materialized view](/co-so-du-lieu/view) để lưu sẵn kết quả.
3. Chạy báo cáo trên một [replica](/co-so-du-lieu/replication).
4. Lập kho dữ liệu riêng, khi dữ liệu rất lớn hoặc phải ghép nhiều nguồn.

## Ghi nhớ

- OLTP: nhiều thao tác nhỏ. OLAP: ít câu hỏi, đọc rất nhiều dòng.
- Lưu theo dòng hợp với giao dịch, lưu theo cột hợp với phân tích.
- Tách phân tích ra riêng để báo cáo không làm chậm việc bán hàng.

## Tự kiểm tra

<details>
<summary>1. "Khách sửa số điện thoại" là OLTP hay OLAP?</summary>

OLTP. Thao tác này sửa một dòng và phải xong ngay.
</details>

<details>
<summary>2. Vì sao lưu theo cột tính tổng nhanh hơn trên bảng lớn?</summary>

Vì chỉ phải đọc cột cần tính. Lưu theo dòng thì phải đọc qua cả những cột không dùng tới.
</details>

<details>
<summary>3. Kho dữ liệu nạp mỗi đêm. Có nên dùng nó để kiểm tra hàng còn trước khi bán không?</summary>

Không. Số liệu trong kho cũ tới một ngày. Phải hỏi database gốc đang bán hàng.
</details>
